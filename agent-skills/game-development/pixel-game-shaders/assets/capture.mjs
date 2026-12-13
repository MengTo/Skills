// capture.mjs: frame-exact headless stills of a page that exposes window.__step(n).
//
//   node capture.mjs <url> <outDir> '<json sequence>'
//
// The page is opened with ?still appended (your page should start paused when it sees it), then
// __pause(true) is called as a second guard. Actions run in order on one page load:
//   {"step": 6}                       advance 6 fixed steps (1/60 s each) and render once; 0 = re-render only
//   {"js": "__fx.pick(1)"}            run in the page (statements, so "x.a = 1; x.b = 2" works)
//   {"key": "Space"}                  a real key press (Playwright key names: ArrowRight, Enter, KeyQ, Digit2...)
//   {"until": "__fx.state.hit", "max": 600}   step one frame at a time until the expression is truthy
//   {"shot": "ripple-08"}             full still: 1920x1080 viewport at deviceScaleFactor 2 = 3840x2160
//   {"crop": "close", "x": 700, "y": 200, "w": 520, "h": 300}
//                                     close-up: x,y,w,h in 1920x1080 CSS px, saved at the still's scale
//                                     (each canvas px = 2x2 px, exactly as in the 3840x2160 still)
//   {"rerender": "check"}             shot, __step(0), shot again, compare: must be identical, or the
//                                     page accumulates state while drawing (a frame-to-frame leak)
//   {"log": "__fx.state"}             print a JSON value from the page
//   {"wait": 200}                     real milliseconds (only for things that are not on the virtual clock)
//
// Why __step: a screenshot takes ~100 ms of real time, so a live ring or flash has moved on by the
// time it lands. __step advances a virtual clock while rAF is paused, so frame N is always frame N.
//
// Needs playwright-core (npm i -g playwright-core). Set CHROME to a Chrome / Chrome for Testing
// binary; else playwright-core's bundled Chromium is used. Keep the GPU flags: without them headless
// Chrome may fall back to SwiftShader (slow, and its WebGL output can differ).
import { createRequire } from 'module';
import { execSync } from 'child_process';
import fs from 'fs';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright-core');

let [url, out, seqArg] = process.argv.slice(2);
if (!url || !out) { console.log('usage: node capture.mjs <url> <outDir> \'[{"step":1},{"shot":"a"}]\''); process.exit(1); }
const seq = JSON.parse(seqArg || '[{"step":2},{"shot":"still"}]');
fs.mkdirSync(out, { recursive: true });
if (!/[?&]still\b/.test(url)) url += (url.includes('?') ? '&' : '?') + 'still';

const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROME || undefined,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => typeof window.__step === 'function', null, { timeout: 15000 });
await page.evaluate(() => window.__pause && window.__pause(true));

for (const a of seq) {
  if (a.js) await page.evaluate(src => (0, eval)(src), a.js);   // global indirect eval: statements work ('a = 1; b = 2')
  if (a.key) await page.keyboard.press(a.key);
  if ('step' in a) await page.evaluate(n => window.__step(n), a.step);
  if (a.until) {
    const n = await page.evaluate(({ expr, max }) => { for (let i = 0; i < max; i++) { if (eval(expr)) return i; window.__step(1); } return -1; },
      { expr: a.until, max: a.max || 600 });
    console.log(`until ${a.until}: ${n < 0 ? 'NOT reached' : n + ' steps'}`);
  }
  if (a.wait) await page.waitForTimeout(a.wait);
  if (a.log) console.log(a.log, JSON.stringify(await page.evaluate(a.log)));
  if (a.shot) await page.screenshot({ path: `${out}/${a.shot}.png` });
  if (a.crop) await page.screenshot({ path: `${out}/${a.crop}.png`, clip: { x: a.x, y: a.y, width: a.w, height: a.h } });
  if (a.rerender) {
    const one = await page.screenshot(); await page.evaluate(() => window.__step(0)); const two = await page.screenshot();
    console.log(`rerender ${a.rerender}: ${one.equals(two) ? 'identical' : 'DIFFERENT (state leaks between draws)'}`);
  }
}
console.log('renderer:', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2');
  const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; }));
console.log(errors.length ? 'console:\n' + errors.join('\n') : 'console: clean');
await browser.close();
