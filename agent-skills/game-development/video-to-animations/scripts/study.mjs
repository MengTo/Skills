// Extract actual decoded frames and their presentation times. No upload or generation.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [movie, dest, picks] = process.argv.slice(2);
if (!movie || !dest) {
  console.error('Usage: node scripts/study.mjs INPUT.mp4 NEW_FOLDER [0,5,11,18,24]');
  process.exit(2);
}

const path = realpathSync(movie);
const result = execFileSync('ffprobe', [
  '-v', 'error', '-protocol_whitelist', 'file', '-select_streams', 'v:0', '-show_frames',
  '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', path,
], { maxBuffer: 64 * 1024 * 1024 });
const all = JSON.parse(result).frames.map(f => Number(f.best_effort_timestamp_time));
if (all.length < 2 || all.some((v,i) => !Number.isFinite(v) || (i && v <= all[i-1])))
  throw new Error('Expected at least two frames in presentation order with distinct timestamps.');
const count = Math.min(20, all.length);
const chosen = picks === undefined
  ? Array.from({length: count}, (_,i) => Math.round((all.length-1)*i/(count-1)))
  : picks.split(',').map(v => /^\d+$/.test(v) ? Number(v) : NaN);
if (chosen.length > 120 || chosen.some((v,i) => !Number.isInteger(v) || v < 0 ||
    v >= all.length || (i && v <= chosen[i-1])))
  throw new RangeError(`Use up to 120 increasing frame numbers in 0…${all.length-1}.`);

mkdirSync(dest); // Deliberately fail on an existing path.
const out = realpathSync(dest);
const select = chosen.map(i => `eq(n\\,${i})`).join('+');
execFileSync('ffmpeg', [
  '-nostdin', '-v', 'error', '-n', '-protocol_whitelist', 'file', '-threads', '2',
  '-i', path, '-map', '0:v:0', '-an', '-filter_threads', '2',
  '-vf', `select=${select},scale=640:640:force_original_aspect_ratio=decrease`,
  '-fps_mode', 'passthrough', '-q:v', '2', '-start_number', '0', 'f%03d.jpg',
], { cwd: out });
if (readdirSync(out).length !== chosen.length) throw new Error('Frame count mismatch.');

const frames = chosen.map((frame, i) => ({
  frame, source: +(all[frame] - all[0]).toFixed(6),
  file: `f${String(i).padStart(3, '0')}.jpg`,
}));
writeFileSync(join(out, 'frames.json'), JSON.stringify(frames, null, 2)+'\n');
const cards = frames.map(({frame,source,file}) => `<figure>
  <img src="${file}" alt="Frame ${frame}">
  <figcaption>#${frame} · ${source.toFixed(4)} s</figcaption>
</figure>`).join('\n');
writeFileSync(join(out, 'index.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Motion study</title><style>
body{margin:3vw;background:#10191e;color:#f5eddb;font:16px system-ui}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:24px 12px}
figure{margin:0}img{width:100%;display:block}figcaption{font:14px monospace;margin-top:8px;color:#80e3ca}
</style><h1>Motion study</h1><p>Frames start at zero. Seconds are relative to the first frame.</p>
<main>${cards}</main></html>\n`);
console.log(`${frames.length} of ${all.length} frames · index.html and frames.json`);
