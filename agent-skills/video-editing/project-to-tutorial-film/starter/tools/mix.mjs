#!/usr/bin/env node
// Joins the rendered scenes with the voice, the effects and the music: −14 LUFS, true peak under −1.5 dBTP, picture copied.
//   node tools/mix.mjs [--out out/film.mp4] [--scene id,id | --chapter b | --from --to]     --check  only: is every chunk there and current?
// A film on the draft voice is refused unless you say --draft, and then it is a working copy nobody else gets.
import { args, open, pick, p, readJSON, sh, shErr, fs, path } from './lib.mjs';
import { build } from './build.mjs';
const o = args(['check', 'draft']),
  D = build(true),
  P = await open({ log: false }),
  S = await pick(P, o);
await P.close();
const R = p('fx/render'),
  bad = [],
  L = S.map((s) => {
    const j = readJSON(path.join(R, s.id + '.json'), null),
      f = path.join(R, s.id + '.mp4');
    if (!j || !fs.existsSync(f)) bad.push(s.id + ': not rendered');
    else if (Math.abs(j.f0 - Math.round(s.from * j.fps)) > 0 || Math.abs(j.f1 - Math.round(s.to * j.fps)) > 0)
      bad.push(s.id + ': its time changed since it was rendered');
    return { ...j, f, s };
  });
L.forEach((c, i) => {
  if (i && L[i - 1].f1 !== c.f0 && c.f0 != null) bad.push(`${L[i - 1].s.id} → ${c.s.id}: not contiguous`);
});
if (new Set(L.map((c) => c.scale + '/' + c.fps)).size > 1)
  bad.push('chunks of different sizes or frame rates: render them all the same way');
if (bad.length) {
  console.error('not ready:\n  ' + bad.join('\n  '));
  process.exit(1);
}
if (D.voice !== 'real' && !o.draft && !o.check)
  bad.push(
    'the voice is a draft (the computer speaking): use their own recording or their own cloned voice. --draft makes a working copy that is for you alone',
  );
if (bad.length) {
  console.error('not ready:\n  ' + bad.join('\n  '));
  process.exit(1);
}
if (o.check) {
  console.log(`ready: ${L.length} chunks, frames ${L[0].f0}–${L.at(-1).f1}`);
  process.exit(0);
}
const a = L[0].f0 / L[0].fps,
  b = L.at(-1).f1 / L[0].fps,
  span = b - a,
  out = path.resolve(o.out || p('out/film.mp4')),
  tmp = out + '.parts';
fs.mkdirSync(tmp, { recursive: true });
fs.writeFileSync(tmp + '/list.txt', L.map((c) => `file '${c.f.replace(/'/g, "'\\''")}'`).join('\n'));
sh('ffmpeg', [
  '-v',
  'error',
  '-nostdin',
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  tmp + '/list.txt',
  '-c',
  'copy',
  tmp + '/v.mp4',
]);
const ins = [],
  f = [];
for (const [file, g] of [
  [D.voiceFile && p(D.voiceFile), 0],
  [p('out/sfx.wav'), +(o.sfx || 0)],
  [p('out/music.wav'), +(o.music || 0)],
]) {
  if (!file || !fs.existsSync(file)) continue;
  const i = ins.length / 2;
  ins.push('-i', file);
  f.push(
    `[${i}:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=${g}dB,apad=whole_dur=${span}[s${i}]`,
  );
}
if (!ins.length) {
  fs.renameSync(tmp + '/v.mp4', out);
  fs.rmSync(tmp, { recursive: true });
  console.log(`${out}: ${span.toFixed(1)} s, no sound yet (node tools/voice.mjs scratch)`);
  process.exit(0);
}
const n = ins.length / 2,
  g = f.join(';') + `;${f.map((_, i) => `[s${i}]`).join('')}amix=inputs=${n}:normalize=0:duration=first,atrim=0:${span}`,
  m = shErr('ffmpeg', [
    '-nostdin',
    '-hide_banner',
    '-nostats',
    ...ins,
    '-filter_complex',
    g + ',loudnorm=I=-14:TP=-2:LRA=11:print_format=json',
    '-f',
    'null',
    '-',
  ]),
  J = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1));
const ln = `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${J.input_i}:measured_TP=${J.input_tp}:measured_LRA=${J.input_lra}:measured_thresh=${J.input_thresh}:offset=${J.target_offset}:linear=true`;
sh('ffmpeg', [
  '-v',
  'error',
  '-nostdin',
  '-y',
  '-i',
  tmp + '/v.mp4',
  ...ins,
  '-filter_complex',
  g.replace(/\[(\d+):a\]/g, (_, i) => `[${+i + 1}:a]`) + `,${ln},aresample=48000[a]`,
  '-map',
  '0:v',
  '-map',
  '[a]',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '256k',
  '-t',
  String(span),
  '-movflags',
  '+faststart',
  out,
]);
fs.rmSync(tmp, { recursive: true });
fs.writeFileSync(out + '.json', JSON.stringify({ from: a, to: b }));
console.log(
  `${out}: ${L.length} scenes, ${span.toFixed(2)} s, ${(fs.statSync(out).size / 1e6).toFixed(0)} MB, ${n} sound layer(s). Now: node tools/check.mjs ${path.relative(process.cwd(), out)}`,
);
