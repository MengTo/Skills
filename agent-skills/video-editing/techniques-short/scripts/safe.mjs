// node safe.mjs DIR : every frame (every 3rd) of every cut's text layer: all text inside the 3:4 middle (y 240 to 1680,
// x 56 to 1024, so it survives a 3:4 feed crop) and words lighting in spoken order. Prints the extremes and any fault.
import path from 'node:path'; import fs from 'node:fs';
import { playwright, launch, serve } from './lib.mjs';
const kit = path.dirname(new URL(import.meta.url).pathname), D = path.resolve(process.argv[2]);
const C = JSON.parse(fs.readFileSync(path.join(D, 'short.json'), 'utf8'));
const srv = await serve({ '/overlay.html': path.join(kit, 'overlay.html'), '/p/': D });
const br = await launch(playwright(D)); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } }); let bad = 0;
for (const cut of Object.keys(C.ends)) {
  await pg.goto(`http://127.0.0.1:${srv.address().port}/overlay.html?cut=${cut}`); await pg.evaluate(() => ready);
  const o = await pg.evaluate(() => { let lo = 9999, hi = 0, l = 9999, r = 0; const bad = [], order = [];
    for (let n = 0; n < TL.frames; n += 3) { draw(n);
      for (const e of document.querySelectorAll('.w,.chip,.note,#cl')) { let op = 1; for (let p = e; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none') op = 0; op *= +c.opacity; }
        if (op < .05) continue; const b = e.getBoundingClientRect(); if (!b.width) continue;
        lo = Math.min(lo, b.top); hi = Math.max(hi, b.bottom); l = Math.min(l, b.left); r = Math.max(r, b.right);
        if (b.top < 240 || b.bottom > 1680 || b.right > 1024 || b.left < 56) bad.push([n, e.textContent.slice(0, 24), Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]); }
      for (const p of document.querySelectorAll('.pg')) { if (p.style.display === 'none') continue; const w = [...p.querySelectorAll('.w')].map((e) => +getComputedStyle(e).opacity); for (let i = 1; i < w.length; i++) if (w[i] > w[i - 1] + .02) order.push([n, p.textContent.slice(0, 30)]); } }
    return { top: Math.round(lo), bottom: Math.round(hi), left: Math.round(l), right: Math.round(r), outside: bad.length, ex: bad.slice(0, 5), outOfOrder: order.length, ex2: order.slice(0, 3) }; });
  bad += o.outside + o.outOfOrder; console.log(cut, JSON.stringify(o));
}
console.log(bad ? 'FAIL' : 'PASS'); await br.close(); srv.close(); process.exitCode = bad ? 1 : 0;
