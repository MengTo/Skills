#!/usr/bin/env node
// The voice: takes in, one track and its word times out. The word times are the film's clock.
//   node tools/voice.mjs scratch [--voice Daniel] [--rate 152]   a free draft voice for every paragraph (macOS `say`, or espeak-ng), then joined
//   node tools/voice.mjs join               your takes → voice/voice.wav, words.json (the clock), cam/<KEY>.wav (the camera's lines)
//   node tools/voice.mjs check [KEY …]      each take against its words, with whisper.cpp: wrong, missing and added words, and its pitch
// Takes: voice/takes/<KEY>.wav|mp3|m4a, one a paragraph of script.md (recorded, or your own cloned voice). Two takes? KEY-1, KEY-2: run
// `check` first, and of the takes that passed it the lower-pitched one is used. A paragraph whose words change needs a new take; the others never move.
// Word times: whisper-cli when it is installed (brew install whisper-cpp; model in $WHISPER_MODEL), else measured from the pauses.
import { args, FILM, p, pcm, readJSON, write, sh, has, probe, mmss, fs, os, path } from './lib.mjs';
import { build, parse } from './build.mjs';
import { spawnSync } from 'node:child_process';
const o = args(['fresh']),
  cmd = o._.shift() || 'join',
  SR = 48000,
  cfg = readJSON(p('film.config.json')),
  paras = parse(p(cfg.script || 'script.md')),
  TK = p('voice/takes');
fs.mkdirSync(TK, { recursive: true });
const MODEL = [
    process.env.WHISPER_MODEL,
    ...['ggml-large-v3-turbo-q5_0.bin', 'ggml-large-v3-turbo.bin', 'ggml-small.en.bin', 'ggml-base.en.bin'].flatMap((m) => [
      path.join(os.homedir(), 'Library/Caches/whisper.cpp', m),
      path.join(os.homedir(), '.cache/whisper.cpp', m),
    ]),
  ].find((f) => f && fs.existsSync(f)),
  WH = has('whisper-cli') && MODEL;
const takesOf = (k) =>
  fs
    .readdirSync(TK)
    .filter((f) => new RegExp(`^${k}(-\\d+)?\\.(wav|mp3|m4a|aiff|flac)$`, 'i').test(f))
    .sort()
    .map((f) => path.join(TK, f));
const ONES =
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
      ' ',
    ),
  TENS = ', , twenty thirty forty fifty sixty seventy eighty ninety'.replace(/,/g, 'x').split(' ');
const say = (n) =>
  n < 20
    ? ONES[n]
    : n < 100
      ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
      : n < 1000
        ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + say(n % 100) : '')
        : n < 1e6
          ? say(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + say(n % 1000) : '')
          : String(n);
const norm = (w) =>
  w
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/(\d+)\.(\d+)/g, (_, a, b) => `${say(+a)} point ${[...b].map((c) => ONES[+c]).join(' ')}`)
    .replace(/\d+/g, (d) => ` ${say(+d)} `)
    .replace(/%/g, ' percent')
    .replace(/(?<=[a-z])\.(?=[a-z])/g, ' dot ')
    .replace(/[^a-z ]/g, (c) => ("'’".includes(c) ? '' : ' '))
    .replace(/\b(hundred|thousand) and\b/g, '$1')
    .split(/\s+/)
    .filter((x) => x && !/^(uh|um|hmm)$/.test(x));
function hear(file) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hear-'));
  try {
    sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', file, '-ac', '1', '-ar', '16000', d + '/a.wav']);
    spawnSync('nice', [
      '-n',
      '15',
      'whisper-cli',
      '-m',
      MODEL,
      '-f',
      d + '/a.wav',
      '-l',
      'en',
      '-np',
      '-t',
      '4',
      '-ml',
      '1',
      '-sow',
      '-oj',
      '-of',
      d + '/a',
    ]);
    return JSON.parse(fs.readFileSync(d + '/a.json', 'utf8'))
      .transcription.map((s) => [s.text.trim(), s.offsets.from / 1000, s.offsets.to / 1000])
      .filter((s) => s[0]);
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
}
/** The longest common run of two word lists → pairs [i, j]. */
function match(a, b) {
  const n = a.length,
    m = b.length,
    L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  for (let i = 0, j = 0; i < n && j < m; )
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  return out;
}
const diff = (text, heard) => {
  const a = norm(text),
    b = heard.flatMap((h) => norm(h[0])),
    M = match(a, b),
    ia = new Set(M.map((x) => x[0])),
    ib = new Set(M.map((x) => x[1]));
  return { missing: a.filter((_, i) => !ia.has(i)), added: b.filter((_, i) => !ib.has(i)), n: a.length };
};

/** The take's median pitch in Hz, from its voiced 40 ms pieces. A clone reads higher than the person: of two clean takes the lower one is kept. */
function pitch(file) {
  const x = pcm(file, 1, 8000),
    N = 320,
    f = [];
  for (let i = 0; i + 2 * N < x.length; i += 160) {
    let e = 0;
    for (let j = 0; j < N; j++) e += x[i + j] ** 2;
    if (e / N < 2e-4) continue;
    let best = 0,
      lag = 0;
    for (let L = 32; L <= 114; L++) {
      let a = 0,
        b = 0;
      for (let j = 0; j < N; j++) {
        a += x[i + j] * x[i + j + L];
        b += x[i + j + L] ** 2;
      }
      const r = a / Math.sqrt(e * b + 1e-12);
      if (r > best) {
        best = r;
        lag = L;
      }
    }
    if (best > 0.6) f.push(8000 / lag);
  }
  f.sort((a, b) => a - b);
  return f.length ? f[f.length >> 1] : 999;
}
const PASS = p('voice/checked.json'),
  passed = readJSON(PASS, {});
if (cmd === 'check') {
  if (!WH) {
    console.error('needs whisper.cpp: brew install whisper-cpp, and a model in $WHISPER_MODEL');
    process.exit(1);
  }
  let bad = 0;
  for (const q of paras.filter((x) => !o._.length || o._.includes(x.key))) {
    const T = takesOf(q.key);
    if (!T.length) {
      console.log(`${q.key}: no take`);
      bad++;
      continue;
    }
    for (const f of T) {
      const d = diff(q.text, hear(f)),
        ok = d.missing.join('') === d.added.join(''); // one word heard as two is the same sound
      if (!ok) bad++;
      passed[path.basename(f)] = { ok, size: fs.statSync(f).size, text: q.text, hz: +pitch(f).toFixed(1) };
      console.log(
        `${ok ? 'ok  ' : 'READ'} ${path.basename(f)} ${passed[path.basename(f)].hz} Hz${ok ? '' : `  script only: ${d.missing.join(' ') || '-'}  |  heard only: ${d.added.join(' ') || '-'}`}`,
      );
    }
  }
  write(PASS, JSON.stringify(passed, null, 1));
  console.log(bad ? `${bad} to listen to (names and numbers whisper spells its own way are fine)` : 'every take says its words');
  process.exit(0);
}

if (cmd === 'scratch') {
  const tts = process.platform === 'darwin' ? 'say' : has('espeak-ng') ? 'espeak-ng' : null;
  if (!tts) {
    console.error('no free voice here: install espeak-ng, or record the takes');
    process.exit(1);
  }
  const old = readJSON(path.join(TK, 'scratch.json'), {});
  for (const q of paras) {
    const f = path.join(TK, q.key + (tts === 'say' ? '.aiff' : '.wav')),
      real = takesOf(q.key).filter((x) => x !== f);
    if (real.length || (old[q.key] === q.text && fs.existsSync(f))) continue;
    const r = spawnSync(
      tts,
      tts === 'say'
        ? ['-v', o.voice || 'Samantha', '-r', String(o.rate || 152), '-o', f, q.text]
        : ['-s', String(o.rate || 165), '-w', f, q.text],
    );
    if (r.status) {
      console.error(`${q.key}: ${r.stderr}`);
      process.exit(1);
    }
    old[q.key] = q.text;
  }
  write(path.join(TK, 'scratch.json'), JSON.stringify(old, null, 1));
  console.log(`draft voice for ${paras.length} paragraphs`);
}

// ── join ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const scratch = readJSON(path.join(TK, 'scratch.json'), {}),
  GAP = 0.35,
  SECTION = 0.9,
  HEAD = 0.05,
  TAIL = 0.12,
  parts = [],
  words = [],
  segs = [];
let pos = 0.02,
  anyScratch = false;
const PACE = cfg.voice && cfg.voice.pauses, // film.config.json → "voice": { "pauses": { "question": 0.65, "stop": 0.45, "comma": 0.24 } } for a cloned voice
  cache = readJSON(p('voice/align.json'), {}),
  dB = (x) => 10 * Math.log10(x + 1e-12);
for (const [qi, q] of paras.entries()) {
  const T = takesOf(q.key);
  if (!T.length) {
    console.error(`${q.key} has no take: record voice/takes/${q.key}.wav, or run node tools/voice.mjs scratch`);
    process.exit(1);
  }
  const real = T.filter((f) => !(f.endsWith('.aiff') || (scratch[q.key] && f.endsWith(q.key + '.wav')))),
    good = (f) => {
      const c = passed[path.basename(f)];
      return c && c.ok && c.text === q.text && c.size === fs.statSync(f).size;
    },
    f = real.filter(good).sort((a, b) => passed[path.basename(a)].hz - passed[path.basename(b)].hz)[0] || real[0] || T[0];
  if (!real.length) anyScratch = true;
  const x = pcm(f),
    H = 480,
    e = [];
  for (let i = 0; i + H <= x.length; i += H) {
    let s = 0;
    for (let j = 0; j < H; j++) s += x[i + j] ** 2;
    e.push(dB(s / H));
  }
  const thr = [...e].sort((a, b) => a - b)[Math.floor(e.length * 0.95)] - 35,
    act = e.map((v) => v > thr),
    a0 = act.indexOf(true),
    b0 = act.lastIndexOf(true) + 1;
  const tok = q.text.split(' '),
    sig = `${path.basename(f)}|${fs.statSync(f).size}|${q.text}|${!!WH}`;
  let W = cache[q.key] && cache[q.key].sig === sig ? cache[q.key].w : null;
  if (!W) {
    // the words' times inside this take
    W = tok.map(() => null);
    if (WH) {
      const h = hear(f),
        ha = [],
        hb = [];
      h.forEach((s, i) =>
        norm(s[0]).forEach((w) => {
          ha.push(w);
          hb.push(i);
        }),
      );
      const ta = [],
        tb = [];
      tok.forEach((w, i) =>
        norm(w).forEach((v) => {
          ta.push(v);
          tb.push(i);
        }),
      );
      for (const [i, j] of match(ta, ha)) {
        const s = h[hb[j]],
          k = tb[i];
        W[k] = W[k] ? [W[k][0], s[2]] : [s[1], s[2]];
      }
    }
    // the rest by letters, over the speaking time between their neighbours (or over the whole take), pauses left out
    const sp = (a, b) => {
      const r = [];
      for (let i = Math.floor(a * 100); i < Math.ceil(b * 100); i++) if (act[i]) r.push(i / 100);
      return r;
    };
    for (let i = 0; i < tok.length; i++) {
      if (W[i]) continue;
      let j = i;
      while (j < tok.length && !W[j]) j++;
      const a = i ? W[i - 1][1] : a0 / 100,
        b = j < tok.length ? Math.max(a + 0.05 * (j - i), W[j][0]) : b0 / 100,
        on = sp(a, b),
        len = tok.slice(i, j).map((w) => Math.max(3, w.replace(/\W/g, '').length)),
        tot = len.reduce((s, v) => s + v, 0);
      let c = 0;
      const at = (k) => (on.length > 3 ? on[Math.min(on.length - 1, Math.floor(k * on.length))] : a + (b - a) * k);
      for (let k = i; k < j; k++) {
        W[k] = [at(c / tot), at((c + len[k - i]) / tot)];
        c += len[k - i];
      }
      i = j - 1;
    }
    // a word after a pause starts where its sound starts: transcripts run up to 0.25 s late, and text on screen must land on the sound
    W.forEach((w, i) => {
      const c = Math.round(w[0] * 100);
      for (let d = 0; d <= 25; d++)
        for (const k of [c - d, c + d])
          if (k > 3 && act[k] && !act[k - 1] && !act[k - 2] && !act[k - 3] && (!i || k / 100 > W[i - 1][0] + 0.05)) {
            w[0] = k / 100;
            return;
          }
    });
    W[0][0] = a0 / 100;
    for (let i = 1; i < W.length; i++) {
      if (W[i][0] <= W[i - 1][0]) W[i][0] = W[i - 1][0] + 0.02;
      W[i - 1][1] = Math.min(W[i - 1][1], W[i][0]);
    }
    W.forEach((w) => {
      w[1] = Math.max(w[1], w[0] + 0.04);
    });
    cache[q.key] = { sig, w: W.map((w) => w.map((v) => +v.toFixed(3))) };
  }
  const s0 = Math.max(0, Math.round((a0 / 100 - HEAD) * SR)),
    s1 = Math.min(x.length, Math.round((b0 / 100 + TAIL) * SR)),
    n = 480;
  let y = x.slice(s0, s1);
  for (let i = 0; i < n; i++) {
    y[i] *= i / n;
    y[y.length - 1 - i] *= i / n;
  }
  if (qi) pos += q.section !== paras[qi - 1].section ? SECTION : GAP;
  const off = pos - s0 / SR;
  // a cloned voice rushes its pauses. The words stay as they are; only the quiet between them grows, filled with the take's own room tone
  const add = [];
  if (PACE && real.length)
    for (let i = 0; i + 1 < tok.length; i++) {
      const want = /[?]$/.test(tok[i])
        ? PACE.question
        : /[.!…]$/.test(tok[i])
          ? PACE.stop
          : /[,;:]$/.test(tok[i])
            ? PACE.comma
            : 0;
      if (!want) continue;
      let best = [0, 0],
        run = -1;
      for (let k = Math.floor((W[i][1] - 0.2) * 100), z = Math.ceil((W[i + 1][0] + 0.12) * 100); k <= z; k++) {
        if (k < z && act[k] === false) run = run < 0 ? k : run;
        else {
          if (run >= 0 && k - run > best[1] - best[0]) best = [run, k];
          run = -1;
        }
      }
      const have = (best[1] - best[0]) / 100;
      if (have >= 0.06 && have < want - 0.02)
        add.push({ i, at: Math.round(((best[0] + best[1]) / 2) * (SR / 100)) - s0, n: Math.round((want - have) * SR), q: best });
    }
  if (add.length) {
    const z = new Float32Array(y.length + add.reduce((n, g) => n + g.n, 0));
    let r = 0,
      w = 0;
    for (const g of add) {
      z.set(y.subarray(r, g.at), w);
      w += g.at - r;
      const len = Math.max(480, Math.round(((g.q[1] - g.q[0]) / 100) * SR * 0.5)),
        from = Math.max(0, g.at - (len >> 1));
      for (let k = 0; k < g.n; k++) {
        const u = k % (2 * len),
          v = u < len ? u : 2 * len - 1 - u; // the pause's own quiet, there and back, so no edge clicks
        z[w + k] = y[Math.min(y.length - 1, from + v)] * Math.min(1, k / 96, (g.n - k) / 96);
      }
      w += g.n;
      r = g.at;
    }
    z.set(y.subarray(r), w);
    y = z;
  }
  let late = 0;
  tok.forEach((w, i) => {
    words.push([w, +(W[i][0] + off + late).toFixed(3), +(W[i][1] + off + late).toFixed(3)]);
    const g = add.find((x) => x.i === i);
    if (g) late += g.n / SR;
  });
  segs.push({
    ...q,
    start: +(pos + HEAD).toFixed(3),
    end: +(pos + y.length / SR - TAIL + 0.05).toFixed(3),
    take: path.basename(f),
  });
  parts.push([pos, y]);
  pos += y.length / SR;
}
const N = Math.round((pos + 0.6) * SR),
  mix = new Float32Array(N);
for (const [t, y] of parts) mix.set(y, Math.round(t * SR));
write(p('voice/align.json'), JSON.stringify(cache));
const raw = p('voice/.raw.f32');
fs.writeFileSync(raw, Buffer.from(mix.buffer));
sh('ffmpeg', [
  '-v',
  'error',
  '-nostdin',
  '-y',
  '-f',
  'f32le',
  '-ar',
  String(SR),
  '-ac',
  '1',
  '-i',
  raw,
  '-af',
  'loudnorm=I=-16:TP=-1.5:LRA=11:linear=true,aresample=48000',
  '-c:a',
  'pcm_s24le',
  p('voice/voice.wav'),
]);
fs.rmSync(raw);
write(p('voice/words.json'), JSON.stringify({ kind: anyScratch ? 'scratch' : 'real', words, segments: segs }));
fs.mkdirSync(p('voice/cam'), { recursive: true });
for (const s of segs.filter((x) => x.cam))
  sh('ffmpeg', [
    '-v',
    'error',
    '-nostdin',
    '-y',
    '-ss',
    String(Math.max(0, s.start - 0.05)),
    '-to',
    String(s.end),
    '-i',
    p('voice/voice.wav'),
    p('voice/cam', s.key + '.wav'),
  ]);
console.log(
  `voice/voice.wav: ${mmss(probe(p('voice/voice.wav')).dur)}, ${words.length} words (${(words.length / (pos / 60)).toFixed(0)} a minute), times ${WH ? 'from whisper' : 'measured from the pauses'}${anyScratch ? ', DRAFT VOICE' : ''}`,
);
build();
