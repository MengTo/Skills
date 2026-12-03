#!/usr/bin/env node
// Every phrase the scenes are timed on, checked against the voice. 0 misses before any render; run it after every change to
// the script or the voice.   node tools/anchors.mjs
// Also: names that must never be readable or said (film.config.json → "keepOut": ["…"]), searched in the script and in every
// word the scenes hold. It cannot read pictures: look at those yourself.
import { open } from './lib.mjs';
import { build } from './build.mjs';
const D = build(true);
const P = await open({ log: false });
try {
  for (const s of P.film.scenes) await P.frame((s.from + s.to) / 2); // phrases used inside draws
  const r = await P.page.evaluate(() => ({
    misses: __film.misses,
    calls: __film.calls.length,
    parked: __film.parked,
    media: __missing(),
    twice: [...new Map(__film.calls.filter((c) => c.count > 1 && c.nth === 1).map((c) => [c.phrase, c])).values()],
  }));
  for (const m of r.misses) console.log(`MISS      "${m.phrase}"${m.nth > 1 ? ' #' + m.nth : ''}  (${m.file})`);
  for (const id of r.parked) console.log(`LEFT OUT  ${id}: it starts on a phrase the voice doesn't say`);
  for (const k of r.media) console.log(`NO MEDIA  ${k}: add it to media.json and run node tools/media.mjs`);
  if (r.twice.length)
    console.log(
      'said more than once (the first is used; pin another with [phrase, 2]): ' +
        r.twice.map((c) => `"${c.phrase}" ×${c.count}`).join(', '),
    );
  const said = D.segments.map((x) => x.text).join(' '),
    drawn = await P.page.evaluate(() => document.getElementById('stage').textContent),
    names = (D.config.keepOut || []).filter(
      (n) => n && `${said} ${drawn} ${JSON.stringify(D.media)}`.toLowerCase().includes(n.toLowerCase()),
    );
  for (const n of names)
    console.log(
      `NAME      "${n}" is in the ${said.toLowerCase().includes(n.toLowerCase()) ? 'script' : 'scenes or a text file they show'}`,
    );
  const bad = r.misses.length + r.parked.length + r.media.length + names.length;
  console.log(`${r.calls} phrases, ${P.film.scenes.length} scenes, ${bad} problem(s)`);
  process.exitCode = bad ? 1 : 0;
} finally {
  await P.close();
}
