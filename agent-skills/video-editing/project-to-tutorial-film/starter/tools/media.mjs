#!/usr/bin/env node
// Cuts every entry of media.json into what the page can show, frame exact:
//   node tools/media.mjs            whatever is missing or changed        node tools/media.mjs KEY … --force   again
//   node tools/media.mjs --list     every entry, its size and whether it is sharp enough
// media.json, by key (paths from the film folder, or absolute):
//   "fight":  { "src": "captures/fight.mp4", "in": 4, "out": 16 }        a clip (add "crop": "w:h:x:y", "width": 1920)
//   "poster": { "still": "captures/poster.png" }                         a picture ("at": 3.2 takes a frame of a video)
//   "skill":  { "text": "../SKILL.md" }                                  a file's words, for K.code
//   "hit":    { "src": "captures/hit.mp4", "drop": [37, 80] }        single bad frames, replaced by the one before
//   "desk":   { "src": "blender/desk.mp4", "quads": "blender/desk.json" }  a shot with a screen in it (four corners a frame)
// Clips keep their own frame rate (30 stays 30). A full-frame clip wants 3840 wide; a window at most 3248.
import { args, FILM, p, readJSON, write, probe, sh, fs, path } from './lib.mjs';
import { build } from './build.mjs';
const o = args(['force', 'list']),
  M = readJSON(p('media.json'), {}),
  keys = (o._.length ? o._ : Object.keys(M)).filter((k) => !k.startsWith('_'));
const src = (f) => path.resolve(FILM, f.replace(/^~\//, process.env.HOME + '/'));
for (const key of keys) {
  const e = M[key];
  if (!e) {
    console.error('no entry ' + key);
    process.exitCode = 1;
    continue;
  }
  if (e.text) continue;
  const from = src(e.still || e.src);
  if (!fs.existsSync(from)) {
    console.error(`${key}: no file ${from}`);
    process.exitCode = 1;
    continue;
  }
  const sig = JSON.stringify([from, fs.statSync(from).mtimeMs | 0, e.in, e.out, e.at, e.crop, e.width, e.fps, e.drop]),
    q = probe(from),
    vf = e.crop ? ['crop=' + e.crop] : [];
  if (e.still) {
    const png = /\.(png|webp)$/i.test(from) && e.at == null && (q.v.pix_fmt || '').includes('a'),
      f = p('fx/s', key + (png ? '.png' : '.jpg')),
      j = p('fx/s', key + '.json'),
      old = readJSON(j, {});
    if (o.list) {
      console.log(`${fs.existsSync(f) ? 'ok     ' : 'MISSING'} ${key.padEnd(18)} still  ${q.w}×${q.h}`);
      continue;
    }
    if (old.sig === sig && fs.existsSync(f) && !o.force) continue;
    fs.mkdirSync(p('fx/s'), { recursive: true });
    if (e.width && e.width < q.w) vf.push(`scale=${e.width}:-2:flags=lanczos`);
    sh('ffmpeg', [
      '-v',
      'error',
      '-nostdin',
      '-y',
      ...(e.at != null ? ['-ss', String(e.at)] : []),
      '-i',
      from,
      '-frames:v',
      '1',
      ...(vf.length ? ['-vf', vf.join(',')] : []),
      ...(png ? [] : ['-q:v', '2']),
      f,
    ]);
    const d = probe(f);
    write(j, JSON.stringify({ sig, w: d.w, h: d.h }));
    console.log(`${key}: ${d.w}×${d.h}`);
    continue;
  }
  const d = p('fx/m', key),
    j = path.join(d, 'meta.json'),
    old = readJSON(j, {}),
    w = Math.min(e.width || 3840, q.w),
    fps = Math.min(60, e.fps || Math.round(q.fps * 1000) / 1000);
  if (o.list) {
    console.log(
      `${old.sig === sig ? 'ok     ' : 'MISSING'} ${key.padEnd(18)} clip   ${w} wide, ${old.n || '?'} frames at ${fps}${w < 3240 ? '  (under 3240: fine in a window at half width, soft full frame)' : ''}`,
    );
    continue;
  }
  if (old.sig === sig && !o.force) continue;
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  const t0 = e.in || 0,
    dur = (e.out ?? q.dur) - t0;
  if (!(dur > 0)) throw new Error(key + ': "out" must be after "in"');
  if (w !== q.w || e.crop) vf.push(`scale=${w}:-2:flags=lanczos`);
  vf.push(`fps=${fps}`);
  sh('nice', [
    '-n',
    '15',
    'ffmpeg',
    '-v',
    'error',
    '-nostdin',
    '-y',
    '-ss',
    String(t0),
    '-t',
    String(dur),
    '-i',
    from,
    '-vf',
    vf.join(','),
    '-q:v',
    String(e.q || 3),
    path.join(d, '%05d.jpg'),
  ]);
  for (const k of (e.drop || []).slice().sort((a, b) => a - b))
    if (k > 1)
      fs.copyFileSync(path.join(d, String(k - 1).padStart(5, '0') + '.jpg'), path.join(d, String(k).padStart(5, '0') + '.jpg'));
  const n = fs.readdirSync(d).length,
    s = probe(path.join(d, '00001.jpg'));
  write(j, JSON.stringify({ sig, n, fps, w: s.w, h: s.h }));
  console.log(`${key}: ${n} frames, ${s.w}×${s.h} at ${fps} fps`);
}
if (!o.list) build();
