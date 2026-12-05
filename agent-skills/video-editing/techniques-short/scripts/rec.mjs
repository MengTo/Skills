// node rec.mjs DIR TAKE : records one take from DIR/rec/takes.mjs to DIR/rec/out/TAKE.mp4 (60 fps, H.264, bt709)
//
// Deterministic capture on a virtual clock: every rAF, setTimeout, setInterval, performance.now, Event.timeStamp,
// WAAPI/CSS animation and <video> on the page moves only when a frame is stepped, so a WebGL page records smoothly at
// 60 fps however slow the Mac is. Frames go as JPEG over CDP into ffmpeg. Playwright's bundled Chromium only.
// REC_CRF (14), REC_PRESET (veryfast), REC_THREADS (4) set the encoder. Run it through take.sh (retries, low priority).
//
// takes.mjs exports `page` (a file beside it, or an http URL) and a default object of takes:
//   export const page = 'page.html';
//   export const patch = (html) => html.replace('RealName', 'MadeUpName');      // optional: served copy only
//   export default { hero: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
//       await s.ready('document.readyState === "complete"'); await s.place(1200, 900); await s.settle(1200);
//       await s.clip(async (c) => { await c.wait(1); await c.fade('.nav, .badge', 0, 0.6); await c.move(900, 500, 1.2); await c.wait(2); });
//   }) };
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { playwright, launch, serve } from './lib.mjs';

const [dirArg, takeId] = process.argv.slice(2);
if (!dirArg || !takeId) { console.log('node rec.mjs DIR TAKE'); process.exit(2); }
const DIR = path.resolve(dirArg), REC = path.join(DIR, 'rec'), OUT = path.join(REC, 'out');
const mod = await import(pathToFileURL(path.join(REC, 'takes.mjs')).href);
const FPS = 60;
const E = process.env;

// ---------- in-page virtual clock (runs before any page script) ----------
const CLOCK = () => {
  const rAF = window.requestAnimationFrame.bind(window), cAF = window.cancelAnimationFrame.bind(window);
  const sT = window.setTimeout.bind(window), cT = window.clearTimeout.bind(window);
  const sI = window.setInterval.bind(window), cI = window.clearInterval.bind(window);
  const pn = performance.now.bind(performance);
  const V = window.__v = { on: true, now: pn(), raf: new Map(), tm: new Map(), id: 1e7, errors: [] };
  performance.now = () => (V.on ? V.now : pn());
  const ts = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp');
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return V.on ? V.now : ts.get.call(this); } });
  window.requestAnimationFrame = (f) => { if (!V.on) return rAF(f); const id = ++V.id; V.raf.set(id, f); return id; };
  window.cancelAnimationFrame = (id) => { if (!V.raf.delete(id)) cAF(id); };
  window.setTimeout = (f, ms, ...a) => { if (!V.on) return sT(f, ms, ...a); const id = ++V.id; V.tm.set(id, [V.now + Math.max(0, +ms || 0), f, a, 0]); return id; };
  window.clearTimeout = (id) => { if (!V.tm.delete(id)) cT(id); };
  window.setInterval = (f, ms, ...a) => { if (!V.on) return sI(f, ms, ...a); const id = ++V.id; V.tm.set(id, [V.now + Math.max(4, +ms || 0), f, a, Math.max(4, +ms || 0)]); return id; };
  window.clearInterval = (id) => { if (!V.tm.delete(id)) cI(id); };
  const runTimers = () => {
    for (let guard = 0; guard < 50; guard++) {
      let best = null;
      for (const [id, t] of V.tm) if (t[0] <= V.now && (!best || t[0] < best[1][0])) best = [id, t];
      if (!best) return;
      const [id, [at, f, a, every]] = best;
      if (every) V.tm.set(id, [at + every, f, a, every]); else V.tm.delete(id);
      try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { V.errors.push(String(e && e.stack || e).slice(0, 300)); }
    }
  };
  V.tick = (dt) => {
    V.now += dt * 1000;
    runTimers();
    const cbs = [...V.raf.values()]; V.raf.clear();
    for (const f of cbs) { try { f(V.now); } catch (e) { V.errors.push(String(e && e.stack || e).slice(0, 300)); } }
    for (const an of document.getAnimations()) {
      try {
        if (an.__done || !(an.timeline instanceof DocumentTimeline)) continue;
        if (an.playState === 'paused' && an.__vt === undefined) continue;
        if (an.__vt === undefined) { an.__vt = an.currentTime || 0; an.pause(); }
        else if (an.playState !== 'paused') { an.__vt = an.currentTime || an.__vt; an.pause(); }
        an.__vt += dt * 1000 * (an.playbackRate || 1);
        const end = an.effect && an.effect.getComputedTiming().endTime;
        if (Number.isFinite(end) && an.__vt >= end && an.playbackRate > 0) { an.__done = true; an.finish(); }
        else an.currentTime = Math.max(0, an.__vt);
      } catch (e) {}
    }
    for (const v of document.querySelectorAll('video')) {
      if (!v.readyState || !Number.isFinite(v.duration)) continue;
      if (v.__vt === undefined) { if (v.paused && !v.autoplay) continue; v.__vt = v.currentTime; v.pause(); v.__vplay = true; }
      if (!v.__vplay) continue;
      v.__vt += dt; if (v.loop) v.__vt %= v.duration; else v.__vt = Math.min(v.__vt, v.duration);
      v.currentTime = v.__vt;
    }
  };
  V.settleVideos = () => Promise.all([...document.querySelectorAll('video')].filter((v) => v.__vplay && v.seeking)
    .map((v) => new Promise((r) => { v.addEventListener('seeked', r, { once: true }); sT(r, 1500); })));
  window.addEventListener('error', (e) => V.errors.push(String(e.message).slice(0, 300)));
  window.addEventListener('unhandledrejection', (e) => V.errors.push('rejection: ' + String(e.reason && e.reason.message || e.reason).slice(0, 300)));
};

// ---------- drawn pointer: a top-layer popover, so it sits over dialogs too ----------
const CURSOR = () => {
  const el = document.createElement('div');
  el.setAttribute('popover', 'manual'); el.id = '__cursor';
  el.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;z-index:2147483647;inset:auto;display:block;contain:layout';
  el.innerHTML = '<div class="ring" style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(0,0,0,.25);opacity:0;transform:scale(.3)"></div>'
    + '<svg class="arrow" width="26" height="38" viewBox="0 0 17 25" style="position:absolute;left:-2px;top:-1px;overflow:visible;filter:drop-shadow(0 1.5px 2.5px rgba(0,0,0,.45));transform-origin:2px 1px">'
    + '<path d="M1.5 1.2 L1.5 19.4 L6 15.1 L9.1 22.3 L12.4 20.9 L9.3 13.8 L15.4 13.8 Z" fill="#111" stroke="#fff" stroke-width="1.35" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(el);
  el.showPopover();
  const ring = el.querySelector('.ring'), arrow = el.querySelector('.arrow');
  let modals = 0, pressAt = -1e9, wasDown = false;
  window.__cursor = {
    set(x, y, down, now, visible = true) {
      const open = document.querySelectorAll('dialog[open]').length;
      if (open !== modals) { modals = open; try { el.hidePopover(); el.showPopover(); } catch (e) {} }
      el.style.transform = `translate(${x}px,${y}px) scale(${window.__cursorScale || 1})`;
      el.style.opacity = visible ? '1' : '0';
      if (down && !wasDown) pressAt = now; wasDown = down;
      const k = (now - pressAt) / 420;
      if (k >= 0 && k <= 1) { ring.style.opacity = String(0.85 * (1 - k)); ring.style.transform = `scale(${0.35 + 0.75 * (1 - (1 - k) ** 3)})`; }
      else ring.style.opacity = '0';
      arrow.style.transform = down ? 'scale(.88)' : 'scale(1)';
    },
  };
};

function encoder(out) {
  const ff = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v', 'libx264', '-preset', E.REC_PRESET || 'veryfast', '-crf', E.REC_CRF || '14', '-profile:v', 'high', '-threads', E.REC_THREADS || '4',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-an', '-movflags', '+faststart', '-r', String(FPS), out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((r) => ff.on('close', r));
  return { ff, write: (buf) => new Promise((r) => { if (!ff.stdin.write(buf)) ff.stdin.once('drain', r); else r(); }), close: async () => { ff.stdin.end(); return done; } };
}

const ease = {
  linear: (k) => k,
  inOut: (k) => k * k * k * (k * (6 * k - 15) + 10), // minimum-jerk
  cubic: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
};

// ---------- a session: one browser, one page, one clip ----------
async function session(opts, script) {
  const { W = 1440, H = 2560, DPR = 2, cursor = true, colorScheme = 'dark', cursorScale = 1 } = opts;
  const name = takeId, log = (...a) => console.log(`[${name}]`, ...a);
  const pageRef = opts.page || mod.page;
  const remote = /^https?:/.test(pageRef);
  let server = null, url = pageRef;
  if (!remote) {
    const file = path.resolve(REC, pageRef), base = '/' + path.basename(file), patch = opts.patch || mod.patch;
    server = await serve({ '/': path.dirname(file) }, { patch: patch ? { [base]: patch } : {} });
    url = `http://127.0.0.1:${server.address().port}${base}`;
  }
  const browser = await launch(playwright(DIR), ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  let enc = null;
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, reducedMotion: 'no-preference', colorScheme });
    await context.addInitScript(CLOCK);
    if (opts.init) await context.addInitScript(opts.init, opts.initArg);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });

    // follow real time while loading and setting up, so the page loads naturally on the virtual clock
    let following = false, loop = null;
    const follow = (on) => {
      if (on && !following) {
        following = true;
        loop = (async () => { let last = Date.now(); while (following) { const now = Date.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
          try { await page.evaluate((dt) => window.__v && __v.tick(dt), dt); } catch (e) {} await new Promise((r) => setTimeout(r, 12)); } })();
      } else if (!on && following) { following = false; return loop; }
      return Promise.resolve();
    };
    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
    follow(true);
    await page.waitForLoadState('load', { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready);
    if (cursor) { await page.evaluate(`(${CURSOR.toString()})()`); await page.evaluate((s) => { window.__cursorScale = s; }, cursorScale); }
    log('loaded in', ((Date.now() - t0) / 1000).toFixed(1) + 's');

    const ptr = { x: W * 0.78, y: H * 0.5, down: false, visible: true }, sent = { x: null, y: null, down: false };
    let scrollY = null, frames = 0, lastBuf = null, writer = null;
    const shot = async () => {
      const v = await page.evaluate(() => ({ x: visualViewport.pageLeft, y: visualViewport.pageTop }));
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true, fromSurface: true, captureBeyondViewport: false, clip: { x: v.x, y: v.y, width: W, height: H, scale: DPR } });
      return Buffer.from(data, 'base64');
    };
    const applyPointer = async () => {
      if (ptr.x !== sent.x || ptr.y !== sent.y) { await page.mouse.move(ptr.x, ptr.y); sent.x = ptr.x; sent.y = ptr.y; }
      if (ptr.down !== sent.down) { if (ptr.down) await page.mouse.down(); else await page.mouse.up(); sent.down = ptr.down; }
    };
    const step = async () => {
      await applyPointer();
      await page.evaluate(async ([x, y, d, vis, sy, cur]) => {
        if (sy !== null) { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo({ top: sy, left: 0, behavior: 'instant' }); }
        __v.tick(1 / 60);
        if (cur) __cursor.set(x, y, d, __v.now, vis);
        await __v.settleVideos();
      }, [ptr.x, ptr.y, ptr.down, ptr.visible, scrollY, cursor]);
      if (writer) { const buf = await shot(); await writer.write(buf); lastBuf = buf; frames++; if (frames % 120 === 0) log('frame', frames); }
    };

    const api = {
      page, W, H, log, ptr, ease,
      follow,
      // keep following real time until a page condition (a JS expression) holds
      async ready(cond, timeoutMs = 100000) {
        await follow(false);
        const tEnd = Date.now() + timeoutMs; let last = Date.now();
        for (;;) {
          const now = Date.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
          const ok = await page.evaluate(([dt, c]) => { __v.tick(dt); try { return !!(0, eval)(c); } catch (e) { return false; } }, [dt, cond]);
          if (ok) { follow(true); return; }
          if (Date.now() > tEnd) throw new Error('not ready: ' + cond);
          await new Promise((r) => setTimeout(r, 12));
        }
      },
      async settle(ms) { follow(true); await new Promise((r) => setTimeout(r, ms)); },
      async advance(sec) { await follow(false); await page.evaluate((n) => { for (let i = 0; i < n; i++) __v.tick(1 / 60); }, Math.round(sec * 60)); },
      async evaluate(fn, arg) { return page.evaluate(fn, arg); },
      async rect(sel, i = 0) { return page.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, [sel, i]); },
      async scrollNow(y) { scrollY = y; await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo({ top: y, behavior: 'instant' }); }, y); },
      async place(x, y) { ptr.x = x; ptr.y = y; await applyPointer(); if (cursor) await page.evaluate(([x, y]) => __cursor.set(x, y, false, __v.now, true), [x, y]); },
      showPointer(v) { ptr.visible = v; },
      // fade page elements on the page clock (WAAPI, fill forwards): the labels and lower sections before a push-in
      async fade(sel, to, sec = 0.6, from = null) {
        return page.evaluate(([s, to, ms, from]) => { for (const e of document.querySelectorAll(s)) { const a = from ?? +getComputedStyle(e).opacity; e.animate([{ opacity: a }, { opacity: to }], { duration: Math.max(1, ms), easing: 'ease-in-out', fill: 'forwards' }); } }, [sel, to, sec * 1000, from]);
      },
      // frames
      async wait(sec) { for (let i = Math.round(sec * FPS); i > 0; i--) await step(); },
      async hold(sec) { if (!lastBuf) await step(); for (let i = Math.round(sec * FPS); i > 0; i--) { await writer.write(lastBuf); frames++; } },
      async go(sec, { to = null, scroll = null, e = 'inOut', arc = 0.06, se = null, during = null } = {}) {
        const n = Math.max(1, Math.round(sec * FPS)), x0 = ptr.x, y0 = ptr.y, sy0 = scrollY ?? (await page.evaluate(() => window.scrollY));
        const dx = to ? to[0] - x0 : 0, dy = to ? to[1] - y0 : 0, dist = Math.hypot(dx, dy), nx = dist ? -dy / dist : 0, ny = dist ? dx / dist : 0;
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          if (to) { const q = ease[e](k), bow = Math.sin(Math.PI * q) * dist * arc; ptr.x = Math.round((x0 + dx * q + nx * bow) * 4) / 4; ptr.y = Math.round((y0 + dy * q + ny * bow) * 4) / 4; }
          if (scroll !== null) scrollY = Math.round(sy0 + (scroll - sy0) * ease[se || e](k));
          if (during) await during(k, i);
          await step();
        }
      },
      async move(x, y, sec = null, o = {}) { const d = Math.hypot(x - ptr.x, y - ptr.y); return api.go(sec ?? Math.min(1.6, 0.45 + d / 1500), { ...o, to: [x, y] }); },
      async scroll(y, sec, o = {}) { return api.go(sec, { ...o, scroll: y }); },
      async path(points, sec, o = {}) { // smooth Catmull-Rom path through points (hovering, drawing over a 3D object)
        const pts = [[ptr.x, ptr.y], ...points], n = Math.round(sec * FPS), seg = pts.length - 1;
        const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
        for (let i = 1; i <= n; i++) {
          const q = ease[o.e || 'sine'](i / n) * seg, s = Math.min(seg - 1, Math.floor(q)), t = q - s, P = (j) => pts[Math.max(0, Math.min(seg, j))];
          ptr.x = Math.round(cr(P(s - 1)[0], P(s)[0], P(s + 1)[0], P(s + 2)[0], t) * 4) / 4;
          ptr.y = Math.round(cr(P(s - 1)[1], P(s)[1], P(s + 1)[1], P(s + 2)[1], t) * 4) / 4;
          await step();
        }
      },
      async down() { ptr.down = true; await step(); },
      async up() { ptr.down = false; await step(); },
      async click(restAfter = 0.25) { ptr.down = true; await api.wait(5 / 60); ptr.down = false; await api.wait(restAfter); },
      async type(sel, text, cps = 14) { await page.focus(sel); for (const ch of text) { await page.keyboard.type(ch); await api.wait(1 / cps); } },
      // the take itself: everything in body is captured, frame by frame
      async clip(body) {
        fs.mkdirSync(OUT, { recursive: true });
        const file = path.join(OUT, `${name}.mp4`), part = path.join(OUT, `${name}.part.mp4`);
        const errBefore = errors.length; frames = 0; lastBuf = null;
        await follow(false);
        if (scrollY === null) scrollY = await page.evaluate(() => window.scrollY);
        await page.evaluate(() => { __v.errors.length = 0; });
        enc = encoder(part); writer = enc; const c0 = Date.now();
        await body(api);
        writer = null; await enc.close(); enc = null; fs.renameSync(part, file);
        const errs = [...errors.slice(errBefore), ...(await page.evaluate(() => __v.errors.slice())).map((e) => 'page: ' + e)];
        fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ take: name, W, H, DPR, frames, seconds: +(frames / FPS).toFixed(3), errors: errs }, null, 1));
        log('done', frames, 'frames in', ((Date.now() - c0) / 1000).toFixed(0) + 's', errs.length ? 'errors: ' + errs.length : '');
      },
    };
    await script(api);
    await follow(false);
  } catch (e) {
    console.log(`[${name}] ERR`, e && e.stack || e); process.exitCode = 1;
    if (enc) try { enc.ff.kill('SIGKILL'); } catch (e2) {}
  } finally {
    await browser.close().catch(() => {});
    if (server) server.close();
  }
}

const take = mod.default[takeId];
if (!take) { console.log('no take', takeId, '— takes:', Object.keys(mod.default).join(' ')); process.exit(2); }
await take({ session });
