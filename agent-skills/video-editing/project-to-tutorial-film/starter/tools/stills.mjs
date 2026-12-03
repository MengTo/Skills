#!/usr/bin/env node
// Stills and a contact sheet, each frame reached as a render reaches it.
//   node tools/stills.mjs 12.5 160        at those seconds       node tools/stills.mjs --every 2 --dpr 1 --cols 6   the whole film
//   --chapter b | --scene id,id | --from 'phrase' --to 'phrase'   --dpr 2 (3840 × 2160)   --out dir
import { args, open, pick, sheet, p, write, fs, path } from './lib.mjs';
import { build } from './build.mjs';
build(true);
const o = args(),
  dpr = +(o.dpr || 2),
  out = path.resolve(o.out || p('out/stills'));
fs.mkdirSync(out, { recursive: true });
const P = await open({ dpr });
try {
  const S = await pick(P, o),
    lo = S[0].from,
    hi = S.at(-1).to;
  let T = o._.map(Number);
  if (o.every) for (let t = lo + 0.5; t < hi - 0.05; t += +o.every) T.push(+t.toFixed(3));
  if (!T.length) for (const s of S) T.push(s.from + 0.6 * (s.to - s.from));
  const made = [];
  for (const t of T) {
    const s = await P.at(t),
      f = path.join(out, `t${t.toFixed(2).padStart(7, '0')}-${s.id}.jpg`);
    write(f, await P.shot('jpeg', 92));
    made.push([f, `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')} ${s.id}`]);
  }
  const cols = Math.min(+(o.cols || 4), made.length);
  await sheet(P, made, path.join(out, 'sheet.jpg'), cols, cols > 5 ? 400 : 620);
  console.log(
    `${made.length} stills at ${1920 * dpr} × ${1080 * dpr} → ${out}/sheet.jpg${P.errors.length ? `  (${P.errors.length} error(s) while drawing)` : ''}`,
  );
} finally {
  await P.close();
}
