#!/usr/bin/env node
// Renders scenes to 3840 × 2160, 60 fps H.264 chunks, one MP4 a scene, frame exact, BT.709 tagged in the stream.
//   node tools/render.mjs --all | --chapter b | --scene id,id | --from 'phrase' --to 'phrase'
//   --draft   keep the preview labels ("draft voice", stand-ins); without it they are left out of the picture
//   --jobs 2 (browsers at once; 4 at most on a shared machine)   --scale 2 (1 = a 1080p draft)   --fps 60   --crf 16
//   --fresh   only the scenes whose chunk is missing or out of date (its chapter file, the kit, its times, a picture it shows)
// Run it under `nice -n 15` on a machine people use. A long film belongs on a rented GPU: pod/README.md.
import { spawn } from 'node:child_process';
import { args, open, pick, p, readJSON, write, fs, path } from './lib.mjs';
import { build } from './build.mjs';
const o = args(['all', 'fresh', 'draft']);
if (!o.all && !o.chapter && !o.scene && o.from == null && !o.fresh) {
  console.log('render.mjs --all | --chapter b | --scene id,id | --from phrase --to phrase   [--jobs 2] [--scale 2] [--fresh]');
  process.exit(1);
}
build(true);
const scale = +(o.scale || 2),
  fps = +(o.fps || 60),
  out = path.resolve(o.out || p('fx/render'));
fs.mkdirSync(out, { recursive: true });
const ENC = (f) => [
  '-y',
  '-v',
  'error',
  '-f',
  'image2pipe',
  '-c:v',
  'mjpeg',
  '-framerate',
  String(fps),
  '-i',
  '-',
  '-vf',
  'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  o.preset || 'veryfast',
  '-crf',
  String(o.crf || 16),
  '-x264-params',
  'colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv',
  '-pix_fmt',
  'yuv420p',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-color_range',
  'tv',
  '-movflags',
  '+faststart',
  f,
]; // without the x264 tags the file plays dark on YouTube
const mtime = (f) => {
    try {
      return fs.statSync(f).mtimeMs;
    } catch {
      return 0;
    }
  },
  shared = Math.max(
    ...[
      'engine/film.js',
      'engine/kit.js',
      'engine/kit.css',
      'engine/film.css',
      'engine/world.js',
      'theme.css',
      'film.config.json',
    ].map((f) => mtime(p(f))),
  );
const keyTime = (k) =>
  k.startsWith('cam:')
    ? mtime(p('fx/cam', k.slice(4), 'cam.json'))
    : Math.max(mtime(p('fx/m', k, 'meta.json')), mtime(p('fx/s', k + '.json')));
// a chunk is stale when its chapter file, the kit, its own times, or a picture it showed changed since it was made
const stale = (s) => {
  const t = mtime(path.join(out, s.id + '.mp4')),
    j = readJSON(path.join(out, s.id + '.json'), {});
  return (
    !t ||
    t < Math.max(shared, mtime(p('chapters', s.file.split(':')[0])), ...(j.used || []).map(keyTime)) ||
    j.f0 !== Math.round(s.from * fps) ||
    j.f1 !== Math.round(s.to * fps)
  );
};

const first = await open({ dpr: scale, final: !o.draft });
let S = await pick(first, o);
if (o.fresh) S = S.filter(stale);
const clock = { estimated: first.film.estimated, end: first.film.end };
const total = S.reduce((n, s) => n + Math.round(s.to * fps) - Math.round(s.from * fps), 0);
console.log(
  `${S.length} scene(s), ${total} frames (${(total / fps).toFixed(1)} s) at ${1920 * scale} × ${1080 * scale}, ${fps} fps, ${o.jobs || 2} job(s)`,
);
const queue = S.slice().sort((a, b) => b.to - b.from - (a.to - a.from)),
  failed = [],
  T0 = Date.now();

async function chunk(P, s) {
  const f0 = Math.round(s.from * fps),
    f1 = Math.round(s.to * fps),
    file = path.join(out, s.id + '.mp4'),
    tmp = file + '.part.mp4',
    t0 = Date.now();
  const ff = spawn('ffmpeg', ENC(tmp), { stdio: ['pipe', 'inherit', 'inherit'] }),
    done = new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r())));
  // warm up: the first frame is drawn, painted and thrown away twice, or a chunk can open on a blank or half-drawn frame
  for (let k = Math.max(0, f0 - 2); k <= f0; k++) {
    await P.frame(k / fps);
    await P.paint(2);
  }
  await P.shot();
  await P.page.evaluate(() => __used(true));
  let prev = 0,
    redo = 0;
  for (let k = f0; k < f1; k++) {
    await P.frame(k / fps);
    await P.paint(1);
    let b = await P.shot('jpeg', 94);
    // a jump in size is a cut or a layer missing from this capture: settle, take two more, keep the median of the three
    if (prev && Math.abs(b.length - prev) > 0.06 * prev) {
      const m = [b];
      for (let j = 0; j < 2; j++) {
        await P.paint(3);
        m.push(await P.shot('jpeg', 94));
      }
      b = m.sort((x, y) => x.length - y.length)[1];
      redo++;
    }
    prev = b.length;
    if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  const gone = await P.page.evaluate(() => __missing());
  if (gone.length) throw new Error('pictures missing: ' + gone.slice(0, 4).join(', '));
  const dpr = await P.page.evaluate(() => devicePixelRatio);
  if (dpr !== scale) throw new Error(`the page was at ${dpr}×, not ${scale}×: its frames are enlarged`);
  const used = await P.page.evaluate(() => __used());
  fs.renameSync(tmp, file);
  write(
    path.join(out, s.id + '.json'),
    JSON.stringify({ id: s.id, used, f0, f1, fps, scale, ...clock, made: new Date().toISOString() }),
  );
  console.log(
    `done ${s.id}: ${f1 - f0} frames, ${Math.round((Date.now() - t0) / (f1 - f0))} ms each${redo ? `, ${redo} re-captured` : ''}`,
  );
}
const worker = async (P) => {
  try {
    for (let s; (s = queue.shift()); )
      try {
        await chunk(P, s);
      } catch (e) {
        failed.push(s.id);
        console.error(`FAILED ${s.id}: ${e.message}`);
      }
  } finally {
    await P.close();
  }
};
const jobs = Math.max(1, Math.min(+(o.jobs || 2), S.length)),
  pages = [first];
while (pages.length < jobs) pages.push(await open({ dpr: scale, final: !o.draft }));
if (S.length) await Promise.all(pages.map(worker));
else await first.close();
console.log(
  `RENDER_DONE ${S.length - failed.length}/${S.length} scenes in ${((Date.now() - T0) / 60000).toFixed(1)} min${failed.length ? '; failed: ' + failed.join(',') : ''}`,
);
process.exitCode = failed.length ? 1 : 0;
