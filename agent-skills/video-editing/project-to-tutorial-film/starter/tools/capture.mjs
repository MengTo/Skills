#!/usr/bin/env node
// Records a real page, web app or browser game at 3840 × 2160, 60 fps, frame exact, on a clock this tool steps: nothing stutters,
// nothing is missed, and the same take records the same way again.
//   node tools/capture.mjs takes/hero.mjs [--dpr 2] [--still]        → captures/<name>.mp4 and .png
//   node tools/capture.mjs --url https://… --seconds 8 --name hero [--scroll 900]      a quick take with no script
//   node tools/capture.mjs takes/hero.mjs --look                 → no film, only the pictures the take asks for (t.still('name')): find the shot first
// A take is a file:  export default { url: '../game/index.html', name: 'boss', async run(t) { … } }
//   url     a file, a folder's page or an address (a project that needs a dev server: node tools/serve.mjs)      w, h (1920 × 1080), dpr (2; 3–4 for a close-up: never enlarge later)
//   clip    { x, y, width, height }: only that part of the page, at its own pixels
//   ready   'window.gameReady === true'   recorded from the moment this is true     hide ['.cookie', '.chat']   pointer: true draws one
//   t.wait(s) · t.move(x, y, s) · t.click([x, y]) · t.drag([[x, y], …], s) · t.scroll(y, s) · t.down('KeyW') · t.up('KeyW') · t.press('Space')
//   t.until('js', s) · t.eval(fn, arg) · t.skip(s) (page time passes undrawn, so it is quick) · t.rect('css') · t.still('name')
// A desktop, phone or console game cannot be stepped: record its window for real (4K60, no pointer, no notifications).
import http from 'node:http';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { args, launch, ARGS, FILM, p, fs, path } from './lib.mjs';
const o = args(['still', 'pointer', 'look']),
  file = o._[0],
  T = file
    ? (await import(pathToFileURL(path.resolve(file)).href)).default
    : {
        url: o.url,
        name: o.name || 'take',
        run: async (t) => {
          const s = +(o.seconds || 8);
          if (o.scroll) {
            await t.wait(1);
            await t.scroll(+o.scroll, s - 2);
            await t.wait(1);
          } else await t.wait(s);
        },
      };
if (!T || !T.url) {
  console.log('capture.mjs takes/x.mjs  |  --url … --seconds 8 --name x');
  process.exit(1);
}
const W = T.w || 1920,
  H = T.h || 1080,
  DPR = +(o.dpr || T.dpr || 2),
  FPS = 60,
  out = p('captures');
fs.mkdirSync(out, { recursive: true });

// the page's clock, replaced before any of its scripts run
const CLOCK = () => {
  const R = {
      raf: requestAnimationFrame.bind(window),
      to: setTimeout.bind(window),
      now: performance.now.bind(performance),
      date: Date.now,
    },
    V = (window.__v = { now: R.now(), raf: new Map(), tm: new Map(), id: 1e7, err: [] }),
    d0 = R.date() - V.now;
  performance.now = () => V.now;
  Date.now = () => Math.round(d0 + V.now);
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get: () => V.now });
  window.requestAnimationFrame = (f) => {
    V.raf.set(++V.id, f);
    return V.id;
  };
  window.cancelAnimationFrame = (i) => V.raf.delete(i);
  window.setTimeout = (f, ms, ...a) => {
    V.tm.set(++V.id, [V.now + Math.max(0, +ms || 0), f, a, 0]);
    return V.id;
  };
  window.setInterval = (f, ms, ...a) => {
    const e = Math.max(4, +ms || 0);
    V.tm.set(++V.id, [V.now + e, f, a, e]);
    return V.id;
  };
  window.clearTimeout = window.clearInterval = (i) => V.tm.delete(i);
  let seed = 7;
  Math.random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }; // the same take twice is the same film
  // while time is skipped the page runs but the graphics card draws nothing: minutes of a heavy 3D page become seconds
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext])
    if (C)
      for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
        const f = C.prototype[k];
        if (f)
          C.prototype[k] = function (...a) {
            return V.blind ? undefined : f.apply(this, a);
          };
      }
  const call = (f, a) => {
    try {
      typeof f === 'function' ? f(...a) : (0, eval)(f);
    } catch (e) {
      V.err.push(String((e && e.message) || e).slice(0, 200));
    }
  };
  V.tick = (dt) => {
    V.now += dt * 1000;
    for (let g = 0; g < 400; g++) {
      let b = null;
      for (const [i, t] of V.tm) if (t[0] <= V.now && (!b || t[0] < b[1][0])) b = [i, t];
      if (!b) break;
      const [i, [w, f, a, e]] = b;
      if (e) V.tm.set(i, [Math.max(w + e, V.now - e), f, a, e]);
      else V.tm.delete(i);
      call(f, a);
    }
    const L = [...V.raf.values()];
    V.raf.clear();
    L.forEach((f) => call(f, [V.now]));
    for (const n of document.getAnimations())
      try {
        if (n.__x) continue;
        if (n.playState === 'paused' && n.__t === undefined) continue;
        if (n.__t === undefined || n.playState !== 'paused') {
          n.__t = n.currentTime || n.__t || 0;
          n.pause();
        }
        n.__t += dt * 1000 * (n.playbackRate || 1);
        const e = n.effect && n.effect.getComputedTiming().endTime;
        if (Number.isFinite(e) && n.__t >= e) {
          n.__x = 1;
          n.finish();
        } else n.currentTime = Math.max(0, n.__t);
      } catch {}
    for (const v of document.querySelectorAll('video')) {
      if (!v.readyState || !Number.isFinite(v.duration)) continue;
      if (v.__t === undefined) {
        if (v.paused && !v.autoplay) continue;
        v.__t = v.currentTime;
        v.pause();
      }
      v.__t += dt;
      v.currentTime = v.__t = v.loop ? v.__t % v.duration : Math.min(v.__t, v.duration - 0.001);
    }
  };
  V.settle = () =>
    Promise.all(
      [...document.querySelectorAll('video')]
        .filter((v) => v.seeking)
        .map(
          (v) =>
            new Promise((r) => {
              v.addEventListener('seeked', r, { once: true });
              R.to(r, 1500);
            }),
        ),
    );
};
const CUR = () => {
  const e = document.createElement('div');
  e.id = '__cur';
  e.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';
  e.innerHTML =
    '<svg width="28" height="40" viewBox="0 0 34 48" style="position:absolute;left:-2px;top:-1px;filter:drop-shadow(0 2px 4px #0007)"><path d="M3 2V37l8.500-8 6 14 5.300-2.200-5.900-13.800H28z" fill="#111" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/></svg>';
  document.documentElement.append(e);
};

// a local page is served over http, with ranges, so modules and videos load
let url = T.url,
  server;
if (!/^https?:/.test(url)) {
  const full = path.resolve(file ? path.dirname(path.resolve(file)) : FILM, url);
  if (!fs.existsSync(full)) {
    console.error('no page at ' + full);
    process.exit(1);
  }
  const root = T.root ? path.resolve(path.dirname(path.resolve(file)), T.root) : path.dirname(full),
    MT = {
      html: 'text/html; charset=utf-8',
      js: 'text/javascript',
      mjs: 'text/javascript',
      css: 'text/css',
      json: 'application/json',
      svg: 'image/svg+xml',
      png: 'image/png',
      jpg: 'image/jpeg',
      webp: 'image/webp',
      mp4: 'video/mp4',
      mp3: 'audio/mpeg',
      wasm: 'application/wasm',
      glb: 'model/gltf-binary',
      woff2: 'font/woff2',
    };
  server = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f)) {
      r.writeHead(404);
      return r.end();
    }
    const n = fs.statSync(f).size,
      t = MT[f.split('.').pop()] || 'application/octet-stream',
      m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if (m) {
      const a = +m[1] || 0,
        b = m[2] ? +m[2] : n - 1;
      r.writeHead(206, {
        'content-type': t,
        'content-range': `bytes ${a}-${b}/${n}`,
        'content-length': b - a + 1,
        'accept-ranges': 'bytes',
      });
      return fs.createReadStream(f, { start: a, end: b }).pipe(r);
    }
    r.writeHead(200, { 'content-type': t, 'content-length': n, 'accept-ranges': 'bytes' });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/${path.relative(root, full).split(path.sep).map(encodeURIComponent).join('/')}`;
}
const browser = await launch({ args: [...ARGS, '--autoplay-policy=no-user-gesture-required'] }),
  ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, colorScheme: T.scheme || 'dark' }),
  errors = [];
let frames = 0,
  ff,
  last,
  ended;
try {
  await ctx.addInitScript(CLOCK);
  const page = await ctx.newPage(),
    cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now(),
    run = async (cond, sec) => {
      const z = Date.now() + sec * 1000;
      while (Date.now() < z) {
        const ok = await page
          .evaluate((c) => {
            if (!window.__v) return false;
            __v.tick(1 / 60);
            try {
              return c ? !!(0, eval)(c) : document.readyState === 'complete';
            } catch {
              return false;
            }
          }, cond || null)
          .catch(() => false);
        if (ok) return true;
        await new Promise((r) => setTimeout(r, 12));
      }
      return false;
    };
  await run(null, 60);
  await page.evaluate(() => document.fonts.ready.then(() => 0));
  if (T.ready && !(await run(T.ready, T.timeout || 90)))
    throw new Error(
      `never true in ${T.timeout || 90} s: ${T.ready}\n  ${[...new Set([...errors, ...(await page.evaluate(() => __v.err.slice(0, 5)))])].slice(0, 5).join('\n  ') || 'the page reports no errors'}`,
    );
  if (T.hide || T.css)
    await page.addStyleTag({ content: (T.hide || []).map((s) => s + '{visibility:hidden!important}').join('') + (T.css || '') });
  const ptr = o.pointer || T.pointer;
  if (ptr) await page.evaluate(CUR);
  const gl = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2'),
      e = c && c.getExtension('WEBGL_debug_renderer_info');
    return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none';
  });
  console.log(`${T.name}: loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s; WebGL ${gl}`);
  if (/swiftshader|llvmpipe/i.test(gl)) console.log('  drawn in software: slow, and 3D may look different');
  const mp4 = path.join(out, T.name + '.mp4'),
    part = mp4 + '.part.mp4';
  let told = Date.now();
  if (!o.look)
    ff = spawn(
      'nice',
      [
        '-n',
        '10',
        'ffmpeg',
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '60',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-vf',
        'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '14',
        '-x264-params',
        'colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv',
        '-an',
        '-movflags',
        '+faststart',
        part,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
  ended = ff && new Promise((r) => ff.on('close', r));
  let x = W * 0.7,
    y = H * 0.8,
    sy = null;
  const EASE = (k) => k * k * k * (k * (6 * k - 15) + 10),
    shot = async (format) =>
      Buffer.from(
        (
          await cdp.send('Page.captureScreenshot', {
            format,
            ...(format === 'jpeg' ? { quality: 95 } : {}),
            optimizeForSpeed: format === 'jpeg',
            ...(T.clip ? { clip: { ...T.clip, scale: 1 } } : {}),
          })
        ).data,
        'base64',
      );
  const step0 = () =>
    page.evaluate(
      () =>
        new Promise((r) => {
          __v.tick(1 / 60);
          r();
        }),
    );
  const step = async () => {
    await page.mouse.move(x, y);
    await page.evaluate(
      async ([s, a, b, c]) => {
        if (s !== null) scrollTo({ top: s, behavior: 'instant' });
        __v.tick(1 / 60);
        const e = c && document.getElementById('__cur');
        if (e) e.style.transform = `translate(${a}px,${b}px)`;
        await __v.settle();
      },
      [sy, x, y, ptr],
    );
    if (!ff) return;
    last = await shot('jpeg');
    frames++;
    if (Date.now() - told > 15000) {
      told = Date.now();
      console.log(`  ${frames} frames, ${Math.round((Date.now() - t0) / frames)} ms each`);
    }
    if (!ff.stdin.write(last)) await new Promise((r) => ff.stdin.once('drain', r));
  };
  const over = async (s, f) => {
    const n = Math.max(1, Math.round(s * FPS));
    for (let i = 1; i <= n; i++) {
      await f(i / n);
      await step();
    }
  };
  const t = {
    page,
    wait: (s) => over(s, () => {}),
    eval: (f, a) => page.evaluate(f, a),
    skip: (s) =>
      page.evaluate(
        (n) => {
          for (let i = 0; i < n; i++) {
            __v.blind = i < n - 3;
            __v.tick(1 / 60);
          }
          __v.blind = false;
        },
        Math.round(s * 60),
      ),
    until: run,
    rect: (s) =>
      page.evaluate((q) => {
        const r = document.querySelector(q).getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 };
      }, s),
    move: (a, b, s) => {
      const x0 = x,
        y0 = y,
        d = Math.hypot(a - x, b - y);
      return over(s ?? Math.min(1.6, 0.45 + d / 1500), (k) => {
        const q = EASE(k),
          bow = Math.sin(Math.PI * q) * d * 0.05;
        x = x0 + (a - x0) * q - (d ? ((b - y0) / d) * bow : 0);
        y = y0 + (b - y0) * q + (d ? ((a - x0) / d) * bow : 0);
      });
    },
    scroll: async (to, s = 2) => {
      const a = await page.evaluate(() => scrollY);
      await over(s, (k) => {
        sy = a + (to - a) * EASE(k);
      });
    },
    click: async (q) => {
      if (q) await t.move(...q);
      await page.mouse.down();
      await t.wait(0.09);
      await page.mouse.up();
      await t.wait(0.2);
    },
    drag: async (pts, s = 1.5) => {
      await t.move(...pts[0]);
      await page.mouse.down();
      for (const q of pts.slice(1)) await t.move(q[0], q[1], s / (pts.length - 1));
      await page.mouse.up();
    },
    down: (k) => page.keyboard.down(k),
    up: (k) => page.keyboard.up(k),
    press: async (k, s = 0.1) => {
      await page.keyboard.down(k);
      await t.wait(s);
      await page.keyboard.up(k);
    },
    still: async (n) => {
      await step0();
      const f = path.join(out, (n || T.name) + '.png');
      fs.writeFileSync(f, await shot('png'));
      console.log('  ' + path.relative(process.cwd(), f));
    },
  };
  await T.run(t);
  if (!o.look && (o.still || !fs.existsSync(path.join(out, T.name + '.png')))) await t.still();
  errors.push(...(await page.evaluate(() => __v.err.slice(0, 5))));
  if (!ff) {
    console.log('looked' + (errors.length ? '; page errors: ' + [...new Set(errors)].slice(0, 4).join(' | ') : ''));
    await browser.close();
    process.exit();
  }
  ff.stdin.end();
  await ended;
  fs.renameSync(part, mp4);
  console.log(
    `captures/${T.name}.mp4: ${frames} frames (${(frames / 60).toFixed(1)} s) at ${Math.round((T.clip ? T.clip.width : W) * DPR)} × ${Math.round((T.clip ? T.clip.height : H) * DPR)}, ${Math.round((Date.now() - t0) / Math.max(1, frames))} ms a frame${errors.length ? `\n  page errors: ${[...new Set(errors)].slice(0, 4).join(' | ')}` : ''}`,
  );
} catch (e) {
  console.error(`${e.message}${errors.length ? '\n  page errors: ' + [...new Set(errors)].slice(0, 5).join(' | ') : ''}`);
  process.exitCode = 1;
  if (ff) {
    ff.kill('SIGKILL');
    fs.rmSync(path.join(out, T.name + '.mp4.part.mp4'), { force: true });
  }
} finally {
  await browser.close().catch(() => {});
  if (server) server.close();
}
process.exit();
