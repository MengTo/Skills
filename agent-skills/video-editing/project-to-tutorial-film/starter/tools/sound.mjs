#!/usr/bin/env node
// The film's sound apart from the voice: an effects stem from the scenes' own cues, and a music stem. Both sit under the voice.
//   node tools/sound.mjs            out/sfx.wav (and out/music.wav when music.json exists)     --list   what plays where
// Sounds: sounds/<kind>_N.mp3 (recorded keys, clicks and small foley: earshot's bank, MIT). Swap in your own by the same names.
// A game or app keeps its own: film.config.json → "sounds": { "nova": ["nova", -4, 0.3] } adds a kind (file name start in sounds/, dB, seconds
// between two), used as F.sfx('nova', 'a phrase'). F.sound(file, when, { from, dur, gain }) plays a piece of any recording.
// music.json: [{ "from": "phrase or seconds", "file": "music/opening.mp3" }, …]  instrumental, steady, one mood a section.
import { spawn } from 'node:child_process';
import { args, open, p, pcm, readJSON, shErr, write, fs, path } from './lib.mjs';
import { build } from './build.mjs';
const o = args(['list']),
  SR = 48000,
  D = build(true),
  P = await open({ log: false });
let film,
  music = readJSON(p('music.json'), []);
try {
  film = P.film;
  music = await Promise.all(
    music.map(async (m) => ({ ...m, t: typeof m.from === 'number' ? m.from : await P.page.evaluate((x) => F.A(x), m.from) })),
  );
} finally {
  await P.close();
}
const END = film.end,
  N = Math.round(END * SR),
  dB = (x) => 10 ** (x / 20);
// each kind: its files, its level (dB, under a −16 LUFS voice), and how close two may come
const KIND = {
  key: ['key', -8, 0.055],
  space: ['key-space', -8, 0.055],
  send: ['key-return', -6, 1],
  click: ['click', -3, 0.1],
  land: ['land', -5, 0.25],
  open: ['open', -9, 0.4],
  tick: ['hl', -10, 0.4],
  hover: ['hover', -12, 0.4],
  scan: ['scan', -5, 1],
  whoosh: ['whoosh-in', -18, 1.5],
  ...(D.config.sounds || {}),
};
const files = {};
const bank = (n) =>
  (files[n] ||= fs
    .readdirSync(p('sounds'))
    .filter((f) => f.startsWith(n + '_'))
    .sort()
    .map((f) => {
      const x = pcm(p('sounds', f));
      let pk = 0;
      for (const v of x) pk = Math.max(pk, Math.abs(v));
      let on = 0;
      while (on < x.length && Math.abs(x[on]) < pk * 0.08) on++;
      return { x, on };
    }));
// the voice's spans: effects drop 9 dB while words are spoken (50 ms before a word, 175 ms after; short gaps stay down)
const spans = [];
for (const [, a, b] of D.words) {
  const l = spans.at(-1);
  if (l && a - l[1] < 0.225) l[1] = Math.max(l[1], b);
  else spans.push([a, b]);
}
let si = 0;
const duckAt = (t) => {
  while (si < spans.length - 1 && t > spans[si][1] + 0.175) si++;
  const s = spans[si];
  if (!s) return 1;
  const k = t < s[0] ? (s[0] - t) / 0.05 : t > s[1] ? (t - s[1]) / 0.175 : 0;
  return dB(-9) + (1 - dB(-9)) * Math.min(1, k);
};
const last = {},
  kept = [];
for (const c of film.cues.sort((a, b) => a.t - b.t)) {
  if (c.kind === 'file') {
    kept.push(c);
    continue;
  }
  const K = KIND[c.kind];
  if (!K || !bank(K[0]).length) {
    console.log(`no sound for "${c.kind}"`);
    continue;
  }
  if (c.t - (last[c.kind] ?? -9) < K[2] || c.t > END - 0.1) continue;
  last[c.kind] = c.t;
  kept.push(c);
}
const by = {};
kept.forEach((c) => (by[c.kind] = (by[c.kind] || 0) + 1));
console.log(
  `${kept.length} effects: ${Object.entries(by)
    .map(([k, n]) => `${k} ${n}`)
    .join(', ')}`,
);
if (o.list) {
  for (const c of kept) if (!['key', 'space'].includes(c.kind)) console.log(c.t.toFixed(2).padStart(8), c.kind);
  process.exit(0);
}
const sfx = new Float32Array(N);
kept.forEach((c, i) => {
  if (c.kind === 'file') {
    const x = pcm(path.resolve(p(), c.file)),
      a = Math.round((c.from || 0) * SR),
      n = Math.min(x.length - a, Math.round((c.dur || 1e6) * SR)),
      g = dB(c.gain || 0),
      o0 = Math.round(c.t * SR),
      f = Math.min(2400, n / 4);
    for (let j = 0; j < n; j++) {
      const q = o0 + j;
      if (q >= 0 && q < N) sfx[q] += x[a + j] * g * Math.min(1, j / f, (n - j) / f);
    }
    return;
  }
  const [n, lv] = KIND[c.kind],
    b = bank(n),
    s = b[(i * 7 + Math.floor(c.t * 13)) % b.length],
    g = dB(lv + (c.gain || 0)) * 0.5,
    o0 = Math.round(c.t * SR) - s.on;
  for (let j = 0; j < s.x.length; j++) {
    const q = o0 + j;
    if (q >= 0 && q < N) sfx[q] += s.x[j] * g;
  }
});
for (let i = 0; i < N; i += 48) {
  const g = duckAt(i / SR);
  for (let j = i; j < Math.min(N, i + 48); j++) sfx[j] *= g;
}
const wav = (f, ch) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const ff = spawn(
    'ffmpeg',
    ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', String(ch), '-i', '-', '-c:a', 'pcm_s24le', f],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const done = new Promise((r) => ff.on('close', r));
  return {
    put: (x) =>
      new Promise((r) => (ff.stdin.write(Buffer.from(x.buffer, x.byteOffset, x.byteLength)) ? r() : ff.stdin.once('drain', r))),
    end: () => {
      ff.stdin.end();
      return done;
    },
  };
};
{
  const w = wav(p('out/sfx.wav'), 1);
  for (let i = 0; i < N; i += SR) await w.put(sfx.subarray(i, Math.min(N, i + SR)).slice());
  await w.end();
  console.log('out/sfx.wav');
}

// ── music: one take a section, changed on the quietest moment near the planned word, 18 LU under the voice and 4 dB lower while
//    someone speaks. A take shorter than its section goes on from its own 45 s mark, cross-faded while there is talk over it.
if (music.length && D.voiceFile) {
  const lufs = (f) => {
    const e = shErr('ffmpeg', ['-nostdin', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-']);
    return +/I:\s+(-?[\d.]+) LUFS/.exec(e.slice(e.lastIndexOf('Summary')))[1];
  };
  const voice = pcm(p(D.voiceFile)),
    vI = lufs(p(D.voiceFile)),
    H = 480,
    env = new Float32Array(Math.floor(voice.length / H));
  for (let i = 0; i < env.length; i++) {
    let s = 0;
    for (let j = 0; j < H; j++) s += voice[i * H + j] ** 2;
    env[i] = s / H;
  }
  const quiet = (t) => {
    let best = t,
      m = Infinity;
    for (let i = Math.round((t - 6) * 100); i < (t + 6) * 100; i += 5) {
      let s = 0;
      for (let j = 0; j < 120; j++) s += env[i + j] ?? 0;
      if (i > 0 && s < m) {
        m = s;
        best = (i + 60) / 100;
      }
    }
    return best;
  };
  const sorted = Float32Array.from(env)
      .filter((v) => v > 1e-7)
      .sort(),
    thr = sorted[sorted.length >> 1] / 100;
  let d = 0;
  const duck = Float32Array.from(env, (v) => {
    const on = v > thr ? 1 : 0;
    d += (on - d) * (on > d ? 0.118 : 0.0165);
    return dB(-4 * d);
  });
  const B = music.map((m, i) => (i ? quiet(m.t) : 0)).concat(END),
    X = 1.5,
    pieces = [];
  music.forEach((m, i) => {
    const f = path.resolve(p(), m.file),
      len = +shErr('ffmpeg', ['-hide_banner', '-i', f])
        .match(/Duration: (\d+):(\d+):([\d.]+)/)
        .slice(1)
        .reduce((a, x) => a * 60 + +x, 0),
      g = dB(vI - 18 - lufs(f));
    let a = B[i] - (i ? X / 2 : 0),
      src = 0;
    const z = B[i + 1] + (i < music.length - 1 ? X / 2 : 0);
    while (a < z - 0.01) {
      const room = len - src - (a + len - src < z ? 12 : 0),
        b = Math.min(z, a + room);
      pieces.push({ f, g, a, b, src, fi: a === B[i] - (i ? X / 2 : 0) ? X : 3, fo: b >= z ? (i < music.length - 1 ? X : 3) : 3 });
      if (b >= z) break;
      a = b - 3;
      src = Math.min(45, len / 3);
    }
  });
  const w = wav(p('out/music.wav'), 2),
    cache = new Map();
  for (let i = 0; i < N; i += SR) {
    const n = Math.min(SR, N - i),
      x = new Float32Array(n * 2),
      t0 = i / SR;
    for (const q of pieces) {
      if (q.b <= t0 || q.a >= t0 + n / SR) continue;
      if (!cache.has(q.f)) {
        if (cache.size > 1) cache.delete(cache.keys().next().value);
        cache.set(q.f, pcm(q.f, 2));
      }
      const y = cache.get(q.f);
      for (let j = 0; j < n; j++) {
        const t = t0 + j / SR;
        if (t < q.a || t >= q.b) continue;
        const k = Math.floor((t - q.a + q.src) * SR) * 2,
          e =
            Math.sin((Math.min(1, (t - q.a) / q.fi) * Math.PI) / 2) *
            Math.sin((Math.min(1, (q.b - t) / q.fo) * Math.PI) / 2) *
            q.g *
            (duck[Math.floor(t * 100)] ?? 1);
        x[j * 2] += (y[k] || 0) * e;
        x[j * 2 + 1] += (y[k + 1] || 0) * e;
      }
    }
    await w.put(x);
  }
  await w.end();
  console.log(
    `out/music.wav: ${music.length} section(s) changing at ${
      B.slice(1, -1)
        .map((x) => x.toFixed(1))
        .join(', ') || '-'
    } s`,
  );
}
process.exit(0);
