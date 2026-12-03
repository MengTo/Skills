// Shared by the film's tools: paths, Playwright's own Chromium (never the installed Chrome), and the film page, driven
// one frame at a time.
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const FILM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const p = (...a) => path.join(FILM, ...a);
export const readJSON = (f, d) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    if (d !== undefined && e.code === 'ENOENT') return d;
    throw new Error(`${path.basename(f)}: ${e.message}`);
  }
};
export const write = (f, s) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, s);
};
export const isMain = (url) => process.argv[1] && fileURLToPath(url) === path.resolve(process.argv[1]);
/** --name value and --flag from the command line; the rest is o._ */
export function args(flags = []) {
  const o = { _: [] },
    a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) {
      o._.push(a[i]);
      continue;
    }
    const k = a[i].slice(2);
    if (flags.includes(k) || a[i + 1] == null || a[i + 1].startsWith('--')) o[k] = true;
    else o[k] = a[++i];
  }
  return o;
}
export const sh = (cmd, a, o = {}) =>
  execFileSync(cmd, a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, ...o }).toString();
export const shErr = (cmd, a) => String(spawnSync(cmd, a, { stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 28 }).stderr);
export const has = (cmd) => spawnSync('which', [cmd]).status === 0;
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const probe = (f) => {
  const j = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f])),
    v = j.streams.find((s) => s.codec_type === 'video'),
    a = j.streams.find((s) => s.codec_type === 'audio'),
    [n, d] = ((v && (v.avg_frame_rate !== '0/0' ? v.avg_frame_rate : v.r_frame_rate)) || '0/1').split('/').map(Number);
  return { dur: +j.format.duration || 0, size: +j.format.size, w: v && v.width, h: v && v.height, fps: n / d || 0, v, a };
};
/** A sound as 48 kHz Float32 (ch channels, interleaved). */
export const pcm = (f, ch = 1, sr = 48000) => {
  const b = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-nostdin', '-i', f, '-f', 'f32le', '-ac', String(ch), '-ar', String(sr), '-'],
    { maxBuffer: 2 ** 31 - 1 },
  );
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
};

/** Playwright: the film folder's own (npm i), $FILM_PLAYWRIGHT (a package.json beside node_modules/playwright), or a global one. */
export function chromium() {
  const roots = [process.env.FILM_PLAYWRIGHT, p('package.json')];
  try {
    roots.push(path.join(sh('npm', ['root', '-g']).trim(), 'x.json'));
  } catch {}
  for (const r of roots.filter(Boolean))
    try {
      return createRequire(r)('playwright').chromium;
    } catch {}
  throw new Error(`Playwright is missing. In ${FILM} run:  npm i  &&  npx playwright install chromium`);
}
/** Playwright's Chromium, launched. If the build this Playwright wants is not installed, the newest one in its cache is used. */
export async function launch(o = {}) {
  const c = chromium(),
    q = { headless: true, channel: 'chromium', args: ARGS, ...o };
  try {
    return await c.launch(q);
  } catch (e) {
    if (!/Executable doesn't exist/.test(e.message)) throw e;
    const base =
      process.env.PLAYWRIGHT_BROWSERS_PATH ||
      path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
    const exe = (fs.existsSync(base) ? fs.readdirSync(base) : [])
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort((a, b) => +b.slice(9) - +a.slice(9))
      .flatMap((d) =>
        [
          'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
          'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
          'chrome-linux/chrome',
          'chrome-linux64/chrome',
        ].map((x) => path.join(base, d, x)),
      )
      .find((f) => fs.existsSync(f));
    if (!exe) throw new Error('Chromium for Playwright is missing. In this folder run:  npx playwright install chromium');
    const { channel, ...rest } = q;
    return c.launch({ ...rest, executablePath: exe });
  }
}
const GL = process.env.FILM_ANGLE || (process.platform === 'darwin' ? 'metal' : 'vulkan');
export const ARGS = [
  '--hide-scrollbars',
  '--mute-audio',
  '--font-render-hinting=none',
  '--force-color-profile=srgb',
  '--disable-lcd-text',
  '--allow-file-access-from-files',
  '--ignore-gpu-blocklist',
  '--enable-gpu',
  '--use-angle=' + GL,
  ...(GL === 'vulkan' ? ['--enable-features=Vulkan', '--no-sandbox'] : []),
  // room for every tile of a 4K frame (a layer missing from random frames is this cap), and big tiles, so a plane in
  // perspective isn't left at a low raster
  '--max-tiles-for-interest-area=4096',
  '--force-gpu-mem-available-mb=16384',
  '--default-tile-width=2048',
  '--default-tile-height=2048',
];
// every compositor stage finishes before a frame is captured: without these, a busy GPU leaves pictures out of random frames
export const STRICT = [
  '--run-all-compositor-stages-before-draw',
  '--disable-checker-imaging',
  '--disable-new-content-rendering-timeout',
];

/** The film page at a device scale, ready for frame(t). The scale is set on the session that captures: emulation belongs to
    one CDP session, and a capture from another one silently draws the page at 1× and enlarges it. */
export async function open(o = {}) {
  const dpr = o.dpr || 1,
    browser = await launch({ args: [...ARGS, ...(o.strict === false ? [] : STRICT)] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr }),
    page = await ctx.newPage(),
    errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('page error:', e.message);
  });
  page.on('console', (m) => {
    const s = m.text();
    if (['error', 'warning'].includes(m.type()) && !/GPU stall|GroupMarker|ERR_FILE_NOT_FOUND|anchor miss/.test(s)) {
      errors.push(s);
      if (o.log !== false) console.log('console:', s);
    }
  });
  await page.addInitScript((final) => {
    window.__driven = true;
    window.__final = final;
  }, !!o.final);
  await page.goto(pathToFileURL(p('film.html')).href, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__film !== undefined', null, { timeout: 30000 }).catch(() => {
    throw new Error('the film page did not start: ' + (errors[0] || 'open film.html?controls and read its console'));
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: dpr, mobile: false });
  await page.evaluate(() => window.__ready());
  const film = await page.evaluate(() => window.__film),
    frame = (t) => page.evaluate((x) => window.__frame(x), t);
  const paint = (n = 2) =>
    page.evaluate(
      (k) =>
        new Promise((r) => {
          const go = (i) => (i <= 0 ? r() : requestAnimationFrame(() => go(i - 1)));
          go(k);
        }),
      n,
    );
  const shot = async (format = 'jpeg', quality = 95) =>
    Buffer.from(
      (await cdp.send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality } : {}), optimizeForSpeed: true }))
        .data,
      'base64',
    );
  // a frame the way a render reaches it: from a moment before, so nothing depends on where you jumped from
  const at = async (t) => {
    const s = film.scenes.findLast((x) => t >= x.from) || film.scenes[0];
    for (let x = Math.max(s.from, t - 0.5); x < t - 1e-6; x += 0.1) await frame(x);
    await frame(t);
    await paint(2);
    return s;
  };
  return { browser, ctx, page, cdp, film, frame, paint, shot, at, errors, close: () => browser.close().catch(() => {}) };
}
/** The scenes asked for: --scene id,id  --chapter b  --from s --to s (seconds or phrases); else all of them. */
export async function pick(P, o) {
  const S = P.film.scenes;
  if (o.scene)
    return o.scene.split(',').map(
      (id) =>
        S.find((s) => s.id === id) ||
        (() => {
          throw new Error('no scene ' + id);
        })(),
    );
  if (o.chapter) return S.filter((s) => s.chapter === o.chapter);
  if (o.from == null && o.to == null) return S;
  const n = async (x, d) => (x == null ? d : /^[\d.]+$/.test(x) ? +x : P.page.evaluate((q) => F.A(q), x)),
    a = await n(o.from, 0),
    b = await n(o.to, P.film.end);
  return S.filter((s) => s.to > a && s.from < b);
}
/** Labelled contact sheet from image files. */
export async function sheet(P, items, file, cols = 4, w = 480) {
  const html = `<meta charset="utf-8"><style>body{margin:0;background:#26272b;font:600 14px/1 Helvetica,Arial,sans-serif}.g{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:6px;padding:6px}.c{position:relative}img{display:block;width:${w}px}b{position:absolute;left:5px;top:5px;padding:4px 6px;border-radius:4px;background:#000b;color:#fff}</style><div class="g">${items.map(([f, l]) => `<div class="c"><img src="${pathToFileURL(f).href}"><b>${l}</b></div>`).join('')}</div>`;
  write(file + '.html', html);
  const g = await P.ctx.newPage();
  await g.setViewportSize({ width: cols * (w + 6) + 6, height: 400 });
  await g.goto(pathToFileURL(file + '.html').href);
  await g.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await g.screenshot({ path: file, type: 'jpeg', quality: 84, fullPage: true });
  await g.close();
  fs.rmSync(file + '.html');
}
export { fs, os, path };
