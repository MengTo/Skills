#!/usr/bin/env node
// build/data.js: everything the page needs, from the script, the voice, the media and the camera clips. Run it after any
// change to one of them (every other tool runs it first).
//   node tools/build.mjs [--quiet]      --chapters  prints the YouTube chapters from the voice
// script.md:  "## A section"  then one paragraph a line:  **H1** words…   or  **H1 [CAM]** words… (said on camera)
// The clock: voice/words.json (tools/voice.mjs) once it exists; until then an ESTIMATE from the script's own words.
import { FILM, p, readJSON, write, isMain, probe, mmss, fs, path } from './lib.mjs';

export function parse(file) {
  const out = [];
  let section = '';
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const l = raw.trim(),
      h = /^##\s+(.+)$/.exec(l);
    if (h) {
      section = h[1].replace(/\s*\(\d+:\d\d\)\s*$/, '');
      continue;
    }
    const m = /^\*\*([A-Za-z][\w-]*)(\s*\[CAM\])?\*\*\s+(.+)$/.exec(l);
    if (!m) continue;
    if (out.some((x) => x.key === m[1])) throw new Error(`${path.basename(file)}: the key ${m[1]} is used twice`);
    out.push({ key: m[1], section, cam: !!m[2], text: m[3].replace(/\s+/g, ' ').trim() });
  }
  if (!out.length) throw new Error(`${path.basename(file)}: no paragraphs (a paragraph is one line: **H1** the words)`);
  return out;
}
/** A clock from the words alone: pace words a second, each word by its letters, pauses after punctuation. */
export function estimate(paras, e) {
  const size = (w) => Math.max(3, w.replace(/\W/g, '').length),
    pause = (w) => (/[.!?]["”’)]?$/.test(w) ? 0.42 : /[,:;]["”’)]?$/.test(w) ? 0.24 : 0),
    words = [],
    segs = [];
  let t = e.start;
  paras.forEach((q, i) => {
    if (i) t += q.section !== paras[i - 1].section ? e.sectionGap : e.gap;
    const w = q.text.split(' '),
      L = w.reduce((n, x) => n + size(x), 0),
      sp = Math.max(1, w.length / e.pace - w.reduce((n, x) => n + pause(x), 0)),
      a = t;
    w.forEach((x, k) => {
      const d = (sp * size(x)) / L;
      words.push([x, +t.toFixed(3), +(t + d).toFixed(3)]);
      t += d + (k < w.length - 1 ? pause(x) : 0);
    });
    segs.push({ ...q, start: +a.toFixed(3), end: +t.toFixed(3) });
  });
  return { words, segs };
}
const EXT = /^\d{5}\.(jpg|png|webp)$/,
  frames = (d) =>
    fs.existsSync(d)
      ? fs
          .readdirSync(d)
          .filter((f) => EXT.test(f))
          .sort()
      : [];

export function build(quiet = false) {
  const cfg = readJSON(p('film.config.json')),
    paras = parse(p(cfg.script || 'script.md'));
  const vw = readJSON(p('voice/words.json'), null),
    E = estimate(paras, cfg.estimate);
  let words = E.words,
    segs = E.segs,
    estimated = true,
    voice = null;
  if (vw) {
    // the voice's words win; a script edited since then is said out loud, not silently mixed
    const text = (s) => s.map((x) => x.key + ' ' + x.text).join('\n');
    if (text(vw.segments) !== text(paras))
      console.log(
        'NOTE: script.md changed since the voice was joined: run node tools/voice.mjs join (changed or new: ' +
          paras
            .filter((q) => !vw.segments.some((s) => s.key === q.key && s.text === q.text))
            .map((q) => q.key)
            .join(' ') +
          ')',
      );
    words = vw.words;
    segs = vw.segments;
    estimated = vw.kind === 'scratch';
    voice = vw.kind;
  }
  const media = {},
    M = readJSON(p('media.json'), {});
  for (const [key, e] of Object.entries(M)) {
    if (key.startsWith('_')) continue;
    if (e.text) {
      const f = path.resolve(FILM, e.text);
      if (fs.existsSync(f)) media[key] = { text: fs.readFileSync(f, 'utf8') };
      continue;
    }
    const still = ['jpg', 'png', 'webp'].map((x) => `fx/s/${key}.${x}`).find((f) => fs.existsSync(p(f)));
    if (still) {
      const q = readJSON(p(`fx/s/${key}.json`), {});
      media[key] = { still, w: q.w, h: q.h, ...(e.quad ? { quad: e.quad } : {}) };
      continue;
    }
    const d = p('fx/m', key),
      meta = readJSON(path.join(d, 'meta.json'), null);
    if (meta)
      media[key] = {
        dir: `fx/m/${key}/`,
        n: meta.n,
        fps: meta.fps,
        w: meta.w,
        h: meta.h,
        ext: 'jpg',
        ...(e.quad ? { quad: e.quad } : {}),
        ...(e.quads ? { quads: readJSON(path.resolve(FILM, e.quads)) } : {}),
      };
  }
  // the person on camera: fx/cam/<KEY>/00001.jpg … + cam.json { fps, start?, face? }; a key without one shows a stand-in
  const cams = {};
  for (const key of fs.existsSync(p('fx/cam')) ? fs.readdirSync(p('fx/cam')) : []) {
    const d = p('fx/cam', key),
      c = readJSON(path.join(d, 'cam.json'), null),
      f = frames(d),
      s = segs.find((x) => x.key === key);
    if (!c || !f.length || (c.n && c.n !== f.length)) continue;
    const q = probe(path.join(d, f[0]));
    cams[key] = {
      dir: `fx/cam/${key}/`,
      n: f.length,
      fps: c.fps || 25,
      w: q.w,
      h: q.h,
      ext: f[0].split('.').pop(),
      start: c.start ?? (s ? Math.max(0, s.start - 0.05) : 0), // the line handed to the camera starts 50 ms before its first word
      face: c.face || null,
    };
  }
  // camera spans: every [CAM] paragraph, plus film.config.json → camera.spans [{ key, from: 'phrase', to: 'phrase' }]
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, ''),
    WN = words.map((w) => norm(w[0])),
    find = (ph) => {
      const q = ph.split(/\s+/).map(norm).filter(Boolean);
      for (let i = 0; i + q.length <= WN.length; i++)
        if (q.every((x, j) => WN[i + j] === x)) return [words[i][1], words[i + q.length - 1][2]];
      throw new Error('camera.spans: the voice does not say "' + ph + '"');
    };
  const cut = (s) => {
    const c = cams[s.key],
      e = c && c.n > 1 ? c.start + c.n / c.fps : Infinity;
    return { ...s, to: Math.min(s.to, e) };
  }; // a clip never holds its last frame
  const extra = ((cfg.camera || {}).spans || []).map((s) => ({ key: s.key, from: find(s.from)[0], to: find(s.to)[1] }));
  // a clip for a few phrases inside a paragraph (its key names no paragraph) starts with its span
  for (const x of extra)
    if (cams[x.key] && !segs.some((s) => s.key === x.key) && !cams[x.key].start) cams[x.key].start = Math.max(0, x.from - 0.05);
  const camSpans = [
    ...segs.filter((s) => s.cam && !extra.some((x) => x.key === s.key)).map((s) => ({ key: s.key, from: s.start, to: s.end })),
    ...extra,
  ]
    .map(cut)
    .sort((a, b) => a.from - b.from);
  const files = fs.existsSync(p('chapters'))
    ? fs
        .readdirSync(p('chapters'))
        .filter((f) => f.endsWith('.js'))
        .sort()
    : [];
  const data = {
    config: cfg,
    words,
    segments: segs,
    media,
    cams,
    camSpans,
    estimated,
    voice,
    voiceFile: vw ? 'voice/voice.wav' : null,
    chapterFiles: files,
  };
  write(
    p('build/data.js'),
    '/* made by tools/build.mjs: do not edit */\nwindow.FILM_DATA = ' + JSON.stringify(data).replace(/\},\{/g, '},\n{') + ';\n',
  );
  if (!quiet) {
    const end = words.at(-1)[2],
      cam = camSpans.reduce((n, s) => n + s.to - s.from, 0),
      miss = Object.keys(M).filter((k) => !k.startsWith('_') && !media[k]);
    console.log(
      `${paras.length} paragraphs, ${words.length} words, ${mmss(end)} on the ${voice ? voice + ' voice' : 'ESTIMATED clock'}; ${Object.keys(media).length} media${miss.length ? ` (not cut yet: ${miss.join(' ')}; run node tools/media.mjs)` : ''}; camera ${((100 * cam) / end).toFixed(0)} % of the film, ${camSpans.filter((s) => !cams[s.key]).length} stand-in(s); ${files.length} chapter file(s)`,
    );
  }
  return data;
}
if (isMain(import.meta.url)) {
  const d = build(process.argv.includes('--quiet') || process.argv.includes('--chapters'));
  if (process.argv.includes('--chapters')) {
    let s = null;
    for (const q of d.segments)
      if (q.section !== s) {
        console.log(`${s === null ? '0:00' : mmss(q.start)} ${q.section}`);
        s = q.section;
      }
  }
}
