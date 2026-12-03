#!/usr/bin/env node
// A project's history as a dated, sourced record: what a tutorial about it may say and show.
//   node history.mjs <project folder> [more folders …] --out facts
// Reads: the git log · every prompt typed to Claude Code (~/.claude/projects) and Codex (its session files, packed or not, and its own
// thread database, read-only) in that folder ·
// pictures, video, sound and 3D files with their sizes · the code · notes, skills and agent files. It changes nothing in the project.
// Writes: facts/00-facts.md (read this first), prompts.md + prompts.json (every prompt, numbered, word for word), assets.json,
// assets-N.jpg (contact sheets), commits.tsv.
//   --prompts a.jsonl,b.md    more prompt records (a thread export, a notes file with one prompt a line)      --since 2026-11-01   --until …
//   --names "one,two"         names that must never be readable or said: every place they are found goes into the facts
//   --threads id,id           more Codex threads that belong to it (section 8 suggests them)
//   --match word              keep only prompts from threads that also worked elsewhere if they mention this word
// Keys, tokens, e-mail addresses and home-folder paths are blanked in what it writes. Read prompts.md before anything goes on screen.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const a = process.argv.slice(2),
  opt = (k, d) => {
    const i = a.indexOf('--' + k);
    return i >= 0 ? a[i + 1] : d;
  },
  dirs = a
    .filter((x, i) => !x.startsWith('--') && !(i && a[i - 1].startsWith('--')))
    .map((d) => path.resolve(d.replace(/^~/, os.homedir())));
if (!dirs.length) {
  console.log('history.mjs <project folder> [--out facts] [--prompts file,file] [--since 2026-11-01]');
  process.exit(1);
}
const out = path.resolve(opt('out', 'facts')),
  since = opt('since', '0000'),
  until = opt('until', '9999'),
  match = opt('match'),
  root = dirs[0],
  run = (c, g, o = {}) => {
    try {
      return execFileSync(c, g, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], ...o }).toString();
    } catch {
      return '';
    }
  };
fs.mkdirSync(out, { recursive: true });
const say = (t) => process.stderr.write(t + '\n'),
  today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const home = os.homedir(),
  clean = (s) =>
    s
      .split(home)
      .join('~')
      .replace(/\b(sk|pk|rk|ghp|gho|github_pat|xox[bap]|AKIA|AIza|eyJ)[-_A-Za-z0-9.]{14,}/g, '[key]')
      .replace(/\b(api[_-]?key|secret|token|password)\b(\s*[:=]\s*)\S{6,}/gi, '$1$2[hidden]')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g, '[e-mail]');
const loc = (t) => {
  const d = new Date(t);
  return Number.isNaN(+d) ? '' : new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19);
}; // everything in this machine's own time
const day = (t) => (t || '').slice(0, 10),
  inRange = (t) => day(t) >= since && day(t) <= until,
  rel = (f) => {
    const d = dirs.find((x) => f.startsWith(x + path.sep));
    return d ? (dirs.length > 1 ? path.basename(d) + '/' : '') + path.relative(d, f) : f.replace(home, '~');
  };

// ── prompts ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = [],
  read = [],
  maybe = [];
// a thread belongs when it ran in the folder, in a folder of the same name (the project was moved), or on the same repository
const namesOf = dirs.map((d) => path.basename(d)).filter((n) => n.length > 4),
  origins = dirs
    .map((d) =>
      run('git', ['-C', d, 'remote', 'get-url', 'origin'])
        .trim()
        .replace(/\.git$/, '')
        .replace(/^git@github\.com:/, 'https://github.com/'),
    )
    .filter(Boolean);
const mine = (cwd) =>
  (!!cwd && dirs.some((d) => cwd === d || cwd.startsWith(d + '/'))) || namesOf.some((n) => String(cwd).split('/').includes(n));
const strip = (s) =>
  s
    .replace(
      /<(system-reminder|task-notification|local-command-[a-z]+|command-[a-z]+|environment_context|user_instructions|INSTRUCTIONS|cross-session-message|side-sessions-event|ci-monitor-event|in-app-browser-context|send_user_message_question_reply|attached_files|image|recommended_plugins|skill)\b[^>]*>[\s\S]*?<\/\1>/g,
      '',
    )
    .replace(/^\[(Request interrupted|Image|SYSTEM NOTIFICATION)[^\]]*\]$/gm, '')
    .replace(/^# Files mentioned by the user:?[\s\S]*?(?=^## My request|$(?![\s\S]))/m, '')
    .replace(/^## My request[^\n]*\n/m, '')
    .replace(/\[(\$[\w:-]+)\]\([^)]*\)/g, '$1')
    .replace(/&#x20;|&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
const junk = (s) =>
  !s ||
  /^(# AGENTS\.md|# Context from|Caveat:|This session is being continued|<[a-z_-]+>|The following is the Codex|API Error|Base directory for this skill)/i.test(
    s,
  );
const add = (t0, text, src, tool) => {
  const t = t0 ? loc(t0) : '',
    s = strip(text);
  if (!junk(s) && inRange(t)) P.push({ at: t, text: clean(s), src, tool });
};
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n');
for (const d of dirs) {
  // Claude Code: one folder per working directory, and one per worktree under it
  const base = path.join(home, '.claude/projects'),
    slug = d.replace(/[^A-Za-z0-9]/g, '-');
  if (fs.existsSync(base))
    for (const n of fs
      .readdirSync(base)
      .filter(
        (x) =>
          x === slug ||
          x.startsWith(slug + '-') ||
          namesOf.some((n) => ('-' + x + '-').includes('-' + n.replace(/[^A-Za-z0-9]/g, '-') + '-')),
      ))
      for (const f of fs.readdirSync(path.join(base, n)).filter((x) => x.endsWith('.jsonl'))) {
        const file = path.join(base, n, f);
        let k = 0;
        lines(file).forEach((l, i) => {
          if (!l.includes('"type":"user"')) return;
          let j;
          try {
            j = JSON.parse(l);
          } catch {
            return;
          }
          if (j.type !== 'user' || j.isSidechain || j.isMeta || j.isCompactSummary) return;
          const c = j.message && j.message.content,
            x =
              typeof c === 'string'
                ? c
                : Array.isArray(c)
                  ? c
                      .filter((q) => q.type === 'text')
                      .map((q) => q.text)
                      .join('\n')
                  : '';
          if (Array.isArray(c) && c.some((q) => q.type === 'tool_result')) return;
          const m = P.length;
          add(j.timestamp, x, `Claude Code thread ${f.slice(0, 8)}, line ${i + 1}`, 'Claude Code');
          k += P.length - m;
        });
        if (k) read.push(`Claude Code thread ${f.slice(0, 8)}: ${k} prompts`);
      }
}
say('reading Codex threads…');
{
  // Codex, 1: its thread database (read-only), which keeps what the session files no longer do
  const C = path.join(home, '.codex'),
    db = (re) =>
      fs.existsSync(C)
        ? fs
            .readdirSync(C)
            .filter((f) => re.test(f))
            .sort((x, y) => parseInt(/\d+/.exec(y)) - parseInt(/\d+/.exec(x)))[0]
        : null,
    st = db(/^state_\d+\.sqlite$/),
    th = db(/^thread_history_\d+\.sqlite$/),
    done = new Set();
  if (st && th)
    try {
      const { DatabaseSync } = await import('node:sqlite'),
        S = new DatabaseSync(path.join(C, st), { readOnly: true }),
        T = new DatabaseSync(path.join(C, th), { readOnly: true });
      const all = S.prepare('select id, cwd, source, title, created_at, git_origin_url as o from threads order by created_at')
          .all()
          .filter((x) => !/subagent/i.test(x.source || '')),
        want = (opt('threads') || '').split(',').filter(Boolean),
        same = (o) =>
          o &&
          origins.includes(
            String(o)
              .replace(/\.git$/, '')
              .replace(/^git@github\.com:/, 'https://github.com/'),
          ),
        rows = all.filter((x) => mine(x.cwd) || same(x.o) || want.some((w) => x.id.startsWith(w)));
      // the first hours are often in the folder above: threads just before the first one found, in a parent of where it ran
      if (rows.length) {
        const a = Number(rows[0].created_at),
          up = new Set(rows.map((x) => path.dirname(x.cwd)));
        for (const x of all)
          if (
            !rows.includes(x) &&
            up.has(x.cwd) &&
            x.cwd !== home &&
            Number(x.created_at) > a - 10 * 86400 &&
            Number(x.created_at) < a + 86400
          )
            maybe.push({
              n: Number(
                T.prepare("select count(*) as n from thread_items where thread_id = ? and item_type = 'userMessage'").get(x.id).n,
              ),
              t: `${x.id.slice(0, 13)} · ${new Date(Number(x.created_at) * 1000).toISOString().slice(0, 16).replace('T', ' ')} · ${clean(
                String(x.title || ''),
              )
                .replace(/\s+/g, ' ')
                .slice(0, 90)}`,
            });
        maybe.sort((p, q) => q.n - p.n);
      }
      for (const x of rows) {
        let k = 0;
        T.prepare(
          "select item_json, created_at_ms from thread_items where thread_id = ? and item_type = 'userMessage' order by rollout_ordinal",
        )
          .all(x.id)
          .forEach((q, i) => {
            const m = P.length;
            try {
              add(
                new Date(Number(q.created_at_ms)).toISOString(),
                (JSON.parse(q.item_json).content || [])
                  .filter((c) => c.type === 'text')
                  .map((c) => c.text)
                  .join('\n'),
                `Codex thread ${x.id.slice(0, 8)}, message ${i + 1}`,
                'Codex',
              );
            } catch {}
            k += P.length - m;
          });
        if (k) {
          done.add(x.id);
          read.push(`Codex thread ${x.id.slice(0, 8)}: ${k} prompts`);
        }
      }
    } catch (e) {
      say('  its database could not be read (' + e.message.split('\n')[0] + '): node 22 or newer reads it');
    }
  // Codex, 2: session files, plain or packed (.zst), kept or archived
  const zlib = await import('node:zlib'),
    files = [];
  const go = (d) => {
    if (fs.existsSync(d))
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) go(f);
        else if (/\.jsonl(\.zst)?$/.test(e.name) && ![...done].some((id) => e.name.includes(id))) files.push(f);
      }
  };
  go(path.join(C, 'sessions'));
  go(path.join(C, 'archived_sessions'));
  for (const f of files) {
    let text = null;
    const full = () =>
      (text ??= f.endsWith('.zst')
        ? zlib.zstdDecompressSync
          ? zlib.zstdDecompressSync(fs.readFileSync(f)).toString()
          : run('zstd', ['-dcq', f])
        : fs.readFileSync(f, 'utf8'));
    let head;
    if (f.endsWith('.zst'))
      try {
        head = full().slice(0, 4000);
      } catch {
        continue;
      }
    else {
      const fd = fs.openSync(f),
        b = Buffer.alloc(4000);
      fs.readSync(fd, b, 0, 4000, 0);
      fs.closeSync(fd);
      head = b.toString();
    }
    const cwd = (/"cwd":"([^"]+)"/.exec(head) || [])[1] || '';
    if (!mine(cwd)) continue;
    const name = path
      .basename(f)
      .replace(/\.jsonl(\.zst)?$/, '')
      .slice(-8);
    let k = 0;
    full()
      .split('\n')
      .forEach((l, i) => {
        if (!l.includes('"role":"user"')) return;
        let j;
        try {
          j = JSON.parse(l);
        } catch {
          return;
        }
        const q = j.payload || {};
        if (q.type !== 'message' || q.role !== 'user') return;
        const m = P.length;
        add(j.timestamp, (q.content || []).map((c) => c.text || '').join('\n'), `Codex thread ${name}, line ${i + 1}`, 'Codex');
        k += P.length - m;
      });
    if (k) read.push(`Codex thread ${name}: ${k} prompts`);
  }
}
for (const f of (opt('prompts') || '').split(',').filter(Boolean)) {
  const s = fs.readFileSync(f, 'utf8'),
    m = P.length;
  if (f.endsWith('.jsonl'))
    s.split('\n').forEach((l, i) => {
      try {
        const j = JSON.parse(l);
        add(
          j.timestamp || j.at || j.date || '',
          j.text || j.prompt || j.message || '',
          `${path.basename(f)}, line ${i + 1}`,
          'record',
        );
      } catch {}
    });
  else
    s.split(/\n(?=\s*(?:\d+[.)]|[-*>]|#{2,4})\s)/).forEach((x, i) =>
      add((/\d{4}-\d\d-\d\d/.exec(x) || [''])[0], x.trim(), `${path.basename(f)}, entry ${i + 1}`, 'record'),
    );
  read.push(`${path.basename(f)}: ${P.length - m} prompts`);
}
const seen = new Set(),
  prompts = P.sort((x, y) => (x.at < y.at ? -1 : 1))
    .filter((x) => {
      const k = x.text.slice(0, 400);
      if (seen.has(k) || (match && !new RegExp(match, 'i').test(x.text) && x.tool !== 'record')) return false;
      seen.add(k);
      return true;
    })
    .map((x, i) => ({ n: i + 1, ...x, words: x.text.split(/\s+/).length }));

// ── git ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
say('reading the git log…');
const commits = [];
for (const d of dirs) {
  const top = run('git', ['-C', d, 'rev-parse', '--show-toplevel']).trim();
  if (!top) continue;
  const log = run('git', [
    '-C',
    d,
    'log',
    '--no-merges',
    '--date=iso-strict',
    '--format=%x01%h%x09%ad%x09%s',
    '--shortstat',
    '--',
    '.',
  ]);
  for (const c of log.split('\x01').filter(Boolean)) {
    const [h, t, s] = c.split('\n')[0].split('\t'),
      m = /(\d+) files? changed(?:, (\d+) insert\w+\(\+\))?(?:, (\d+) delet)?/.exec(c);
    if (h && inRange(loc(t)))
      commits.push({
        h,
        t: loc(t),
        s: clean(s || ''),
        files: m ? +m[1] : 0,
        add: m ? +(m[2] || 0) : 0,
        del: m ? +(m[3] || 0) : 0,
      });
  }
}
commits.sort((x, y) => (x.t < y.t ? -1 : 1));

// ── files ────────────────────────────────────────────────────────────────────────────────────────────────────────────
say('looking at the files…');
const SKIP =
    /^(node_modules|\.git|dist|build|out|\.next|\.venv|venv|__pycache__|DerivedData|Intermediate|Saved|Binaries|Library|Temp|\.claude|coverage|\.cache)$/,
  KIND = {
    image: /\.(png|jpe?g|webp|avif|gif|svg|psd|exr|hdr)$/i,
    video: /\.(mp4|mov|webm|mkv)$/i,
    sound: /\.(mp3|wav|ogg|m4a|flac)$/i,
    '3d': /\.(glb|gltf|fbx|obj|blend|usdz?|uasset|ply|splat|vrm)$/i,
    code: /\.(js|mjs|cjs|jsx|ts|tsx|html|css|scss|py|swift|glsl|wgsl|vert|frag|cpp|h|cs|rs|go|lua|gd|sql|sh|vue|svelte)$/i,
    notes: /\.(md|mdx|txt)$/i,
  },
  files = [];
const walk = (d, deep = 0) => {
  if (deep > 9 || files.length > 60000) return;
  let L;
  try {
    L = fs.readdirSync(d, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of L) {
    const f = path.join(d, e.name);
    if (f === out || (e.name.startsWith('.') && e.name !== '.claude')) continue;
    if (e.isDirectory()) {
      if (!SKIP.test(e.name)) walk(f, deep + 1);
      continue;
    }
    if (!e.isFile()) continue;
    const k = Object.keys(KIND).find((x) => KIND[x].test(e.name));
    if (!k) continue;
    const s = fs.statSync(f);
    files.push({ f, k, size: s.size, t: new Date(Math.min(s.birthtimeMs || s.mtimeMs, s.mtimeMs)).toISOString() });
  }
};
dirs.forEach((d) => walk(d));
say(`${files.length} files; measuring pictures, video and sound…`);
const assets = files.filter((x) => ['image', 'video', 'sound', '3d'].includes(x.k)).sort((x, y) => y.size - x.size);
for (const x of assets.filter((q) => q.k !== '3d' && !/\.(svg|exr|hdr|psd|avif)$/i.test(q.f)).slice(0, 700)) {
  const [w, h, d] = run('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    x.k === 'sound' ? 'a:0' : 'v:0',
    '-show_entries',
    'stream=width,height:format=duration',
    '-of',
    'default=nw=1:nk=1',
    x.f,
  ])
    .trim()
    .split('\n');
  if (x.k === 'sound') x.dur = +w || undefined;
  else {
    x.w = +w || undefined;
    x.h = +h || undefined;
    if (x.k === 'video') x.dur = +d || undefined;
  }
}
const code = files.filter((x) => x.k === 'code'),
  lang = {};
for (const x of code) {
  const e = path.extname(x.f).slice(1).toLowerCase(),
    n = x.size < 8e6 ? fs.readFileSync(x.f, 'latin1').split('\n').length : 0;
  x.lines = n;
  (lang[e] ||= [0, 0])[0]++;
  lang[e][1] += n;
}
const notes = files.filter((x) => x.k === 'notes'),
  key = notes
    .filter((x) =>
      /(^|\/)(readme|agents|claude|skill|changelog|plan|design|handoff|notes|todo|prompts?|credits|license)[^/]*\.(md|txt)$/i.test(
        x.f,
      ),
    )
    .sort((x, y) => x.f.length - y.f.length)
    .slice(0, 60);
// what the code is made with, read from its own manifests and imports (a fact with a source, not a guess)
const deps = [];
for (const x of files.filter((q) => /package\.json$/.test(q.f))) void x;
for (const d of dirs) {
  const j = path.join(d, 'package.json');
  if (fs.existsSync(j))
    try {
      const q = JSON.parse(fs.readFileSync(j, 'utf8'));
      const n = Object.entries({ ...q.dependencies });
      if (n.length) deps.push('package.json: ' + n.map((x) => x.join(' ')).join(', '));
    } catch {}
}
const hits = {};
for (const x of code.filter((q) => q.size < 3e6).slice(0, 800)) {
  const s = fs.readFileSync(x.f, 'latin1');
  for (const [n, r] of [
    ['three.js', /three(\.module|\.min)?\.js|from ['"]three['"]/],
    ['WebGL shaders', /gl_Position|gl_FragColor|ShaderMaterial/],
    ['WebGPU', /navigator\.gpu/],
    ['GSAP', /gsap/],
    ['canvas 2D', /getContext\(['"]2d/],
    ['Web Audio', /AudioContext/],
    ['physics', /rapier|cannon-es|ammo\.js|matter-js/i],
    ['React', /from ['"]react['"]/],
    ['SwiftUI', /import SwiftUI/],
    ['Unreal', /UCLASS\(/],
    ['Unity', /using UnityEngine/],
  ])
    if (r.test(s)) (hits[n] ||= []).push(rel(x.f));
}

// ── contact sheets, the newest pictures first ────────────────────────────────────────────────────────────────────────────
say('making contact sheets…');
const sheets = [];
const pics = assets
  .filter((x) => x.w >= 400 && x.w / x.h < 4 && x.h / x.w < 3)
  .sort((x, y) => (x.t < y.t ? 1 : -1))
  .slice(0, 120);
for (let i = 0; i < pics.length; i += 30) {
  const g = pics.slice(i, i + 30),
    f = path.join(out, `assets-${i / 30 + 1}.jpg`),
    ins = g.flatMap((x) => [...(x.k === 'video' ? ['-ss', String(Math.min(2, (x.dur || 0) / 3))] : []), '-i', x.f]),
    fl =
      g
        .map(
          (_, j) =>
            `[${j}:v]trim=end_frame=1,setsar=1,scale=400:225:force_original_aspect_ratio=decrease,pad=408:233:(ow-iw)/2:(oh-ih)/2:color=0x202226,format=rgb24[v${j}]`,
        )
        .join(';') +
      ';' +
      g.map((_, j) => `[v${j}]`).join('') +
      (g.length > 1
        ? `xstack=inputs=${g.length}:fill=0x202226:layout=${g.map((_, j) => `${(j % 6) * 408}_${Math.floor(j / 6) * 233}`).join('|')}`
        : 'null') +
      '[o]';
  const r = spawnSync('nice', [
    '-n',
    '15',
    'ffmpeg',
    '-v',
    'error',
    '-nostdin',
    '-y',
    ...ins,
    '-filter_complex',
    fl,
    '-map',
    '[o]',
    '-frames:v',
    '1',
    '-q:v',
    '4',
    f,
  ]);
  if (r.status === 0) {
    sheets.push(path.basename(f));
    g.forEach((x, j) => (x.sheet = `${path.basename(f)} row ${Math.floor(j / 6) + 1}, ${(j % 6) + 1}`));
  }
}

// ── the record ───────────────────────────────────────────────────────────────────────────────────────────────────────
const W = (f, s) => fs.writeFileSync(path.join(out, f), s),
  short = (s, n = 160) => {
    const x = s.replace(/\s+/g, ' ');
    return x.length > n ? x.slice(0, n - 1) + '…' : x;
  },
  kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1e3) + ' KB'),
  dates = [...prompts.map((x) => x.at), ...commits.map((x) => x.t)].filter(Boolean).sort(),
  days = new Set(dates.map(day));
const by = (L, f) => L.reduce((m, x) => ((m[f(x)] ||= []).push(x), m), {}),
  cd = by(commits, (c) => day(c.t)),
  pd = by(prompts, (x) => day(x.at) || 'no date');
W('prompts.json', JSON.stringify(prompts, null, 1));
W(
  'prompts.md',
  `# Every prompt, in order (${prompts.length})\n\nWord for word, keys and e-mail addresses blanked. On screen a prompt is shown exactly as here; "…" marks a cut.\n\n` +
    prompts
      .map(
        (x) =>
          `**${x.n}** · ${x.at ? x.at.slice(0, 16).replace('T', ' ') : 'no date'} · ${x.tool} (${x.src})\n\n> ${x.text.replace(/\n/g, '\n> ')}\n`,
      )
      .join('\n'),
);
W(
  'assets.json',
  JSON.stringify(
    assets.map((x) => ({
      file: rel(x.f),
      kind: x.k,
      w: x.w,
      h: x.h,
      seconds: x.dur && +x.dur.toFixed(1),
      bytes: x.size,
      date: day(x.t),
      sheet: x.sheet,
    })),
    null,
    1,
  ),
);
W('commits.tsv', commits.map((c) => [c.h, c.t, c.files, '+' + c.add, '-' + c.del, c.s].join('\t')).join('\n'));
const names = (opt('names') || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean),
  found = names.map((n) => {
    const re = new RegExp(`(?<![\\p{L}\\d])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'iu'),
      where = [];
    for (const x of [...code, ...notes]) if (x.size < 4e6 && re.test(fs.readFileSync(x.f, 'utf8'))) where.push(rel(x.f));
    const pr = prompts.filter((p) => re.test(p.text)).map((p) => p.n);
    return `- **${n}**: ${
      where.length || pr.length
        ? `${where
            .slice(0, 8)
            .map((w) => '`' + w + '`')
            .join(
              ', ',
            )}${where.length > 8 ? ` and ${where.length - 8} more files` : ''}${pr.length ? `${where.length ? '; ' : ''}prompts ${pr.slice(0, 20).join(', ')}` : ''}`
        : 'not in the code, notes or prompts'
    }. Pictures: look.`;
  });
const miss = [];
if (!commits.length)
  miss.push(
    '**No git history.** Dates come from prompts and file times. Ask for exports, backups or old versions; say "over a few days", not a number nobody can check.',
  );
if (!prompts.length)
  miss.push(
    '**No prompts found.** Ask for the thread (export it, or name the folder it ran in) and pass it with --prompts. Until then nothing in the film is called a prompt: show the notes, commits and files instead.',
  );
if (!assets.some((x) => x.k === 'video'))
  miss.push(
    '**No video.** Record the thing itself before writing scenes (tools/capture.mjs, or a real recording): 40 to 60 takes for 30 minutes.',
  );
if (!key.length) miss.push('**No notes or readme.** Ask what it is, who it is for and what it should never be compared to.');
if (commits[0] && commits[0].files > 150 && commits[0].add > 8000)
  miss.push(
    `**The history may start somewhere else.** The first commit (${commits[0].h}, ${day(commits[0].t)}) adds ${commits[0].files} files at once. Look for the folder or repository it came from (a parent folder, an older repo, where the first threads ran): the real first version is often the best shot in the film.`,
  );
const bare = [...days].filter((d) => commits.some((c) => day(c.t) === d) && !prompts.some((p) => day(p.at) === d)).sort();
if (prompts.length && bare.length)
  miss.push(
    `**${bare.length} days have commits and no prompts** (${bare.slice(0, 4).join(', ')}${bare.length > 4 ? ' … ' + bare.at(-1) : ''}). Another thread, tool or machine? Ask, or tell those days from the commits.`,
  );
const nd = prompts.filter((x) => !x.at).length;
if (nd) miss.push(`${nd} prompts have no date.`);
W(
  '00-facts.md',
  `# Facts: ${path.basename(root)}

Made by history.mjs on ${today} from ${dirs.map((d) => '`' + d.replace(home, '~') + '`').join(', ')}. Every line says where it comes from. A claim that is not in here (or added here with its source) is not in the film.

## 1. The numbers
| What | Value | Source |
|---|---|---|
| First and last day on record | ${dates.length ? `${day(dates[0])} to ${day(dates.at(-1))}, ${days.size} days with work in them` : 'unknown'} | prompts.json, commits.tsv |
| Prompts | ${prompts.length}${prompts.length ? ` (median ${prompts.map((x) => x.words).sort((x, y) => x - y)[prompts.length >> 1]} words; ${prompts.filter((x) => x.words <= 8).length} of 8 words or fewer)` : ''} | prompts.json |
| Commits | ${commits.length} | commits.tsv |
| Code | ${code.length} files, ${code.reduce((n, x) => n + x.lines, 0).toLocaleString('en-US')} lines: ${Object.entries(lang)
    .sort((x, y) => y[1][1] - x[1][1])
    .slice(0, 6)
    .map(([e, v]) => `${e} ${v[1].toLocaleString('en-US')}`)
    .join(', ')} | counted today |
| Pictures, video, sound, 3D | ${['image', 'video', 'sound', '3d'].map((k) => `${assets.filter((x) => x.k === k).length} ${k}`).join(', ')} | assets.json |
| Made with | ${
    Object.entries(hits)
      .map(([n, f]) => `${n} (${f[0]})`)
      .join('; ') || 'nothing recognised'
  }${deps.length ? '; ' + deps.join('; ') : ''} | imports and package.json |

## 2. What is missing
${miss.map((m) => '- ' + m).join('\n') || '- Nothing obvious. Still ask: what is not written down?'}

## 3. Day by day
${[...days]
  .sort()
  .map(
    (d) =>
      `**${d}** · ${(pd[d] || []).length} prompts, ${(cd[d] || []).length} commits${(pd[d] || []).length ? `\n   - first prompt ${pd[d][0].n}: "${short(pd[d][0].text, 130)}"` : ''}${(
        cd[d] || []
      )
        .slice()
        .sort((x, y) => y.add - x.add)
        .slice(0, 4)
        .map((c) => `\n   - ${c.h} ${short(c.s, 120)} (+${c.add})`)
        .join('')}`,
  )
  .join('\n')}

## 4. Prompts worth teaching (short, clear, and followed by a commit within 3 hours)
${
  prompts
    .filter(
      (x) =>
        x.words >= 2 &&
        x.words <= 32 &&
        x.at &&
        !/^(ok|okay|yes|no|go|do it|continue|keep going|push|pull|commit|merge|deploy|publish|start|stop|restart|run|open|show me|status|thanks?)\b[^,.]{0,24}[.!?]?$|api.?key|localhost|git |branch|terminal|log ?in/i.test(
          x.text,
        ),
    )
    .map((x) => ({
      x,
      c: commits.find((c) => c.files < 200 && new Date(c.t) > new Date(x.at) && new Date(c.t) - new Date(x.at) < 3 * 3600e3),
    }))
    .filter((q) => q.c || !commits.length)
    .slice(0, 90)
    .map(({ x, c }) => `- **${x.n}** "${short(x.text, 200)}"${c ? ` → ${c.h} ${short(c.s, 70)}` : ''}`)
    .join('\n') || '- none matched: read prompts.md and pick them by hand'
}

## 5. Notes, skills and agent files (read these next)
${key.map((x) => `- \`${rel(x.f)}\` (${kb(x.size)})`).join('\n') || '- none'}

## 6. Largest code files
${code
  .sort((x, y) => y.lines - x.lines)
  .slice(0, 14)
  .map((x) => `- \`${rel(x.f)}\` ${x.lines.toLocaleString('en-US')} lines`)
  .join('\n')}

## 7. Pictures and video
${sheets.length ? `Look at ${sheets.join(', ')} (30 a sheet, newest first). ` : ''}Biggest:
${assets
  .filter((x) => x.k !== 'sound')
  .slice(0, 24)
  .map(
    (x) =>
      `- \`${rel(x.f)}\` ${x.w ? x.w + '×' + x.h : x.k}${x.dur ? ', ' + x.dur.toFixed(0) + ' s' : ''}, ${kb(x.size)}${x.sheet ? ' · ' + x.sheet : ''}`,
  )
  .join('\n')}

## 8. Threads read
${read.map((r) => '- ' + r).join('\n') || '- none'}${
    maybe.length
      ? `\n\nThese ran in the folder above, around the first day. If one is where it began, run this again with \`--threads <id>\`:\n${maybe
          .slice(0, 14)
          .map((m) => `- ${m.t} (${m.n} prompts)`)
          .join('\n')}`
      : ''
  }

## 9. To fill in by hand (with a source for each line)
- What it is, in one sentence, and who it is for:
- The one thing a viewer should take away:
- The steps it was really made in, in order:
- What went wrong and how it was fixed (a tutorial needs three):
- Names that must never be readable or said (references, clients, people, unreleased work):
${found.map((x) => '  ' + x + '\n').join('')}- Claims to check with the creator:
`,
);
console.log(
  `${out}/00-facts.md: ${prompts.length} prompts, ${commits.length} commits, ${days.size} days, ${assets.length} assets, ${code.length} code files${miss.length ? `\nmissing: ${miss.length} (see section 2)` : ''}`,
);
