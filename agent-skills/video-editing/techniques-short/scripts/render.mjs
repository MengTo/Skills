// node render.mjs DIR CUT [from to] : the text layer as transparent PNGs in DIR/overlay/out/CUT, a frame written only
// when the picture changes (map-FROM.json says which file each frame uses). Split a long cut over 2 to 4 processes
// (0 1600, 1600 3300 ...); compose.py reads every map, newest last.
// node render.mjs DIR CUT stills n,n,n : only those frames, as sN.png, to look at.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { playwright, launch, serve } from './lib.mjs';
const kit = path.dirname(new URL(import.meta.url).pathname), [dir, cut, a, b] = process.argv.slice(2), D = path.resolve(dir);
const srv = await serve({ '/overlay.html': path.join(kit, 'overlay.html'), '/p/': D });
const br = await launch(playwright(D)); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
pg.on('pageerror', (e) => console.log('ERR', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/overlay.html?cut=${cut}`); await pg.evaluate(() => ready);
const total = await pg.evaluate(() => TL.frames), out = path.join(D, 'overlay', 'out', cut); fs.mkdirSync(out, { recursive: true });
const shot = (f) => pg.screenshot({ path: f, type: 'png', omitBackground: true });
if (a === 'stills') { for (const n of b.split(',').map(Number)) { await pg.evaluate((n) => draw(n), n); await shot(path.join(out, `s${n}.png`)); } }
else { const from = +(a || 0), to = Math.min(total, +(b || total)), map = {}; let last = null, file = null;
  for (let n = from; n < to; n++) { const k = createHash('md5').update(await pg.evaluate((n) => draw(n), n)).digest('hex'); if (k !== last) { file = `${String(n).padStart(5, '0')}.png`; await shot(path.join(out, file)); last = k; } map[n] = file; if (n % 300 === 0) console.log(cut, n); }
  fs.writeFileSync(path.join(out, `map-${from}.json`), JSON.stringify(map)); console.log(cut, 'frames', from, 'to', to, 'done'); }
await br.close(); srv.close();
