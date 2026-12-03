// shot.mjs <url> <outdir> <plan.json|inline json> : stills of the character viewer in Playwright's bundled Chromium
// (channel 'chromium', never Chrome). CDN three.js is served from the repo's node_modules (0.172.0).
// plan: [{ "do": "play"|"wire"|"view"|"wait", "arg": ..., "shot": "name" }]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
// Playwright: set PLAYWRIGHT_FROM to any package.json whose folder has playwright installed.
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || (process.cwd() + '/package.json'))('playwright');
const [url, out, planArg] = process.argv.slice(2);
const plan = JSON.parse(planArg.startsWith('[') ? planArg : fs.readFileSync(planArg, 'utf8'));
fs.mkdirSync(out, { recursive: true });
const THREE_DIR = process.env.THREE_DIR; // optional: a local node_modules/three 0.172.0 to serve instead of the CDN
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const log = { url, errors: [], shots: [] };
p.on('pageerror', e => log.errors.push(String(e).slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') log.errors.push(m.text().slice(0, 300)); });
if (THREE_DIR) await p.route('https://cdn.jsdelivr.net/npm/three@0.172.0/**', r => {
  const rel = new URL(r.request().url()).pathname.replace('/npm/three@0.172.0/', '');
  r.fulfill({ path: path.join(THREE_DIR, rel), contentType: 'text/javascript' });
});
const t0 = Date.now();
await p.goto(url, { timeout: 180000 });
for (let i = 0; i < 360; i++) { if (await p.evaluate(() => window.__ready === true).catch(() => false)) break; await new Promise(r => setTimeout(r, 500)); }
log.loadMs = Date.now() - t0;
log.stats = await p.evaluate(() => window.__stats);
const grab = async name => {
  const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.9));
  const f = path.join(out, `${String(log.shots.length + 1).padStart(2, '0')}-${name}.jpg`);
  fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
  log.shots.push({ f, weights: await p.evaluate(() => window.__weights?.()) });
};
for (const s of plan) {
  if (s.do === 'play') await p.evaluate(a => window.__play(a[0], a[1]), [].concat(s.arg));
  if (s.do === 'wire') await p.evaluate(a => window.__wireframe(a), s.arg);
  if (s.do === 'view') await p.evaluate(a => window.__view(...a), s.arg);
  if (s.do === 'wait') await new Promise(r => setTimeout(r, s.arg));
  if (s.shot) { await new Promise(r => setTimeout(r, 120)); await grab(s.shot); }
}
fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify(log, null, 2));
console.log(JSON.stringify({ loadMs: log.loadMs, errors: log.errors, stats: log.stats, shots: log.shots.length }, null, 1));
await b.close();
