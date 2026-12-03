#!/usr/bin/env node
// The finished file, measured. Nothing is handed over until every line reads ok (or is explained).
//   node tools/check.mjs out/film.mp4 [--phone]     --phone also writes a small copy (under 29 MB) for a phone
// Tags and size · length · loudness and peak · every paragraph of the voice really in the file, on time · silences over 1.2 s · stretches frozen over 1.5 s · black frames · stray frames (one
// to three that don't belong: a join drawn late, a layer missing) · moments too bright to watch ·
// the same look shown more than three times. A fault you have looked at and can explain goes in checks.json and stops being counted:
//   { "strays": { "12.45": "the spell's own flash" }, "bright": { "31.0": "…" } }   (the kind as printed, the second, the reason)
import { spawn } from 'node:child_process';
import { args, probe, pcm, sh, shErr, p, readJSON, fs, path } from './lib.mjs';
const o = args(['phone']),
  f = path.resolve(o._[0] || p('out/film.mp4')),
  q = probe(f),
  v = q.v;
const span = readJSON(f + '.json', null),
  known = readJSON(p('checks.json'), {}),
  isKnown = (k, n) => Object.keys(known[k] || {}).some((x) => Math.abs(+x - n / q.fps) < 0.06);
let bad = 0;
const say = (ok, k, t) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'LOOK'} ${k.padEnd(10)} ${t}`);
};
say(
  v.color_space === 'bt709' && v.color_transfer === 'bt709' && v.color_primaries === 'bt709',
  'picture',
  `${q.w} × ${q.h}, ${q.fps} fps, ${v.codec_name}, colour ${v.color_space}/${v.color_transfer}/${v.color_primaries}, ${(q.size / 1e6).toFixed(0)} MB`,
);
const W = readJSON(p('voice/words.json'), null);
say(
  true,
  'length',
  `${q.dur.toFixed(2)} s, ${v.nb_frames} frames${W ? ` (${span ? `film ${span.from.toFixed(1)} to ${span.to.toFixed(1)} s; ` : ''}the voice ends at ${W.words.at(-1)[2].toFixed(1)} s)` : ''}`,
);
if (q.a) {
  const e = shErr('ffmpeg', [
      '-nostdin',
      '-hide_banner',
      '-nostats',
      '-i',
      f,
      '-vn',
      '-af',
      'ebur128=peak=true,silencedetect=n=-40dB:d=1.2',
      '-f',
      'null',
      '-',
    ]),
    I = +/I:\s+(-?[\d.]+) LUFS/.exec(e.slice(e.lastIndexOf('Summary')))[1],
    TP = +/Peak:\s+(-?[\d.]+) dBFS/.exec(e.slice(e.lastIndexOf('True peak')))[1],
    sil = [...e.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)]
      .filter((m) => +m[1] < q.dur - 0.15 || +m[2] > 2.5) // the quiet end of a film is meant
      .map((m) => `${(m[1] - m[2]).toFixed(1)} s (${(+m[2]).toFixed(1)})`);
  say(Math.abs(I + 14) <= 0.5 && TP <= -1.4, 'loudness', `${I} LUFS, true peak ${TP} dBTP (want −14, under −1.5)`);
  say(!sil.length, 'silence', sil.length ? 'over 1.2 s at ' + sil.join(', ') : 'none over 1.2 s');
} else say(false, 'sound', 'no audio track');
// the voice track against the file, paragraph by paragraph: the same wave at the same moment
if (q.a && W && (span || Math.abs(q.dur - W.words.at(-1)[2]) < 12)) {
  const sr = 8000,
    a = pcm(p('voice/voice.wav'), 1, sr),
    b = pcm(f, 1, sr),
    gone = [];
  const S0 = span ? span.from : 0,
    segs = W.segments.filter((g) => g.start >= S0 - 0.05 && g.end <= S0 + q.dur + 0.05);
  for (const g of segs) {
    const i = Math.round(g.start * sr),
      off = Math.round(S0 * sr),
      n = Math.round((g.end - g.start) * sr);
    let best = 0;
    for (let d = -240; d <= 240; d += 2) {
      let ab = 0,
        aa = 1e-9,
        bb = 1e-9;
      for (let k = 0; k < n; k += 3) {
        const x = a[i + k] || 0,
          y = b[i - off + k + d] || 0;
        ab += x * y;
        aa += x * x;
        bb += y * y;
      }
      best = Math.max(best, ab / Math.sqrt(aa * bb));
    }
    if (best < 0.6) gone.push(`${g.key} at ${g.start.toFixed(1)} s`);
  }
  say(
    !gone.length,
    'voice',
    gone.length ? 'not heard where it should be: ' + gone.join(', ') : `all ${segs.length} paragraphs in the file, on time`,
  );
}
// one pass over every frame at 96 × 54
const GW = 96,
  GH = 54,
  B = GW * GH,
  ring = [],
  flash = [],
  dark = [],
  bright = [],
  T = (n) => (n / q.fps).toFixed(2);
const looks = [];
let n = 0,
  left = Buffer.alloc(0),
  still = 0;
const frozen = [];
let darkRun = 0,
  brightRun = 0;
const diff = (a, b, x0, y0) => {
  let s = 0;
  for (let y = y0; y < y0 + 18; y++) for (let x = x0; x < x0 + 16; x++) s += Math.abs(a[y * GW + x] - b[y * GW + x]);
  return s / 288;
};
const ff = spawn(
  'nice',
  [
    '-n',
    '15',
    'ffmpeg',
    '-v',
    'error',
    '-nostdin',
    '-threads',
    '4',
    '-i',
    f,
    '-vf',
    `scale=${GW}:${GH}:flags=area,format=gray`,
    '-f',
    'rawvideo',
    '-',
  ],
  { stdio: ['ignore', 'pipe', 'inherit'] },
);
for await (const c of ff.stdout) {
  left = Buffer.concat([left, c]);
  while (left.length >= B) {
    const g = Buffer.from(left.subarray(0, B));
    left = left.subarray(B);
    let m = 0;
    for (const x of g) m += x;
    m /= B;
    const l = ring.at(-1);
    if (m < 4) {
      if (++darkRun === 1) dark.push(n);
    } else darkRun = 0;
    if (m > 170) {
      if (++brightRun === Math.round(q.fps)) bright.push(n);
    } else brightRun = 0;
    if (l) {
      let d = 0;
      for (let i = 0; i < B; i++) d = Math.max(d, Math.abs(g[i] - l[i]));
      if (d <= 1) {
        if (++still === Math.round(1.5 * q.fps)) frozen.push(n - still);
      } else still = 0;
    }
    if (n % Math.round(2 * q.fps) === 0) {
      const v = new Float32Array(144);
      for (let y = 0; y < 54; y++) for (let x = 0; x < 96; x++) v[((y / 6) | 0) * 16 + ((x / 6) | 0)] += g[y * 96 + x] / 36;
      let a = 0;
      for (const x of v) a += x / 144;
      let s = 1e-6;
      for (let i = 0; i < 144; i++) {
        v[i] -= a;
        s += v[i] * v[i];
      }
      s = Math.sqrt(s);
      if (s > 40) looks.push([n, v.map((x) => x / s)]);
    } // one fingerprint every 2 s
    ring.push(g);
    if (ring.length > 6) ring.shift();
    for (let k = 1; k <= 3; k++)
      if (ring.length >= k + 2) {
        const a = ring.at(-k - 2),
          b = ring.at(-k - 1),
          y = ring.at(-2),
          z = ring.at(-1);
        let hit = 0;
        for (let by = 0; by < 3; by++)
          for (let bx = 0; bx < 6; bx++) {
            const i = diff(a, b, bx * 16, by * 18),
              u = diff(y, z, bx * 16, by * 18),
              w = diff(a, z, bx * 16, by * 18);
            if (Math.min(i, u) >= 3 && w <= 0.3 * Math.min(i, u)) hit++;
          }
        if (hit) {
          flash.push([n - k, k]);
          break;
        }
      }
    n++;
  }
}
const at = (L, g = 1) => L.filter((x, i) => !i || x - L[i - 1] > q.fps * g).map(T),
  fl = flash.filter((x, i) => (!i || x[0] - flash[i - 1][0] > 3) && !isKnown('strays', x[0]));
say(
  !frozen.length,
  'frozen',
  frozen.length ? 'over 1.5 s from ' + at(frozen).join(', ') + ' s: give it a slow push' : 'nothing over 1.5 s',
);
say(!dark.length, 'black', dark.length ? 'black frames at ' + at(dark).join(', ') + ' s' : 'none');
say(
  !fl.length,
  'strays',
  fl.length
    ? fl
        .slice(0, 20)
        .map((x) => `${T(x[0])} s (${x[1]} frame${x[1] > 1 ? 's' : ''})`)
        .join(', ')
    : 'no stray frames',
);
const br = bright.filter((x) => !isKnown('bright', x));
say(
  !br.length,
  'bright',
  br.length
    ? 'a glaring frame for over a second at ' + at(br, 3).join(', ') + ' s: put it in a window or tone it down'
    : 'nothing glaring',
);
const like = (a, b) => {
    let c = 0;
    for (let i = 0; i < 144; i++) c += a[i] * b[i];
    return c > 0.96;
  },
  groups = [];
for (const [m, v] of looks) {
  const g = groups.find((x) => like(x.v, v));
  if (!g) groups.push({ v, at: [m], last: m });
  else {
    if (m - g.last > 8 * q.fps) g.at.push(m);
    g.last = m;
  }
}
const many = groups.filter((g) => g.at.length > 3);
say(
  !many.length,
  'repeats',
  many.length
    ? `the same look more than three times: ${many
        .slice(0, 6)
        .map((g) => g.at.map((x) => T(x)).join(' / '))
        .join(' s;  ')} s`
    : 'no look more than three times',
);
if (o.phone) {
  const out = f.replace(/\.mp4$/, '-phone.mp4'),
    kb = Math.max(80, Math.floor((28 * 8000) / q.dur) - 64);
  sh('nice', [
    '-n',
    '15',
    'ffmpeg',
    '-v',
    'error',
    '-nostdin',
    '-y',
    '-i',
    f,
    '-vf',
    'scale=960:-2,fps=30',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-b:v',
    Math.min(kb, 2400) + 'k',
    '-maxrate',
    Math.min(kb, 2400) * 1.5 + 'k',
    '-bufsize',
    '4M',
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-movflags',
    '+faststart',
    out,
  ]);
  console.log(`     phone copy ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}
console.log(bad ? `${bad} thing(s) to look at` : 'all ok');
process.exitCode = bad ? 1 : 0;
