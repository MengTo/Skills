#!/usr/bin/env node
// Quote camera slots locally. The optional paid batch uses the creator’s Fil
// backend and its server-side account configuration. See SKILL.md for setup.
import { readFile, writeFile, appendFile, access, mkdir, rename } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const quote = args.includes('--quote');
if (quote === args.includes('--render')) throw new Error('Choose --quote or --render.');
const filRoot = process.env.FIL_ROOT;
const filModule = (name) => import(pathToFileURL(resolve(filRoot, 'server', name)));
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? new Set(args[onlyAt + 1].split(',')) : null;
const manifests = args.filter((a, i) => a.endsWith('.json') && args[i - 1] !== '--only');
if (!manifests.length) throw new Error('Name at least one manifest.');

// A standalone quote uses the current USD/second rate supplied by the creator.
let rate;
let base;
let settingsFor;
if (filRoot) {
  const models = await filModule('models.js');
  base = models.MODELS.video.find((m) => m.id === 'heygen-avatar-6');
  settingsFor = models.settingsFor;
  rate = models.heygenSecondUsd(base.endpoint, '1080p');
} else {
  if (!quote) throw new Error('Set FIL_ROOT to the Fil backend checkout for a paid batch.');
  rate = Number(process.env.TWIN_USD_PER_SECOND);
}
if (!Number.isFinite(rate) || rate <= 0) throw new Error('Supply a current positive TWIN_USD_PER_SECOND for the estimate.');

function safeName(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(value)) {
    throw new Error('Use letters, digits, dashes or underscores for video names, tags and slot IDs.');
  }
  return value;
}
const has = (p) => access(p).then(() => true, () => false);
const seconds = (p) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).toString().trim());

const jobs = [];
for (const m of manifests) {
  const file = resolve(m);
  const spec = JSON.parse(await readFile(file, 'utf8'));
  const video = safeName(spec.video);
  const look = spec.look || process.env.HEYGEN_LOOK_ID;
  if (!look) throw new Error('Set the trained Avatar 6 look in the manifest or HEYGEN_LOOK_ID.');
  const tag = safeName(spec.tag || look);
  for (const s of spec.slots) {
    safeName(s.id);
    if (only && !only.has(s.id)) continue;
    const audio = join(dirname(file), s.audio);
    const out = join(dirname(file), 'out', `${s.id}-${tag}.mp4`);
    jobs.push({ video, look, id: s.id, audio, out, secs: seconds(audio), done: await has(out) });
  }
}

if (new Set(jobs.map((job) => job.out)).size !== jobs.length) throw new Error('Two slots write the same output path.');
const todo = jobs.filter((j) => !j.done);
const total = todo.reduce((n, j) => n + j.secs, 0);
for (const j of jobs) console.log(`${j.video}/${j.id}: ${j.secs.toFixed(2)} s${j.done ? ' (already rendered)' : ''}`);
console.log(`${todo.length} to render, ${total.toFixed(1)} s, about $${(total * rate).toFixed(2)} at $${rate}/s`);
if (quote || !todo.length) process.exit(0);

const requireFromFil = createRequire(resolve(filRoot, 'package.json'));
const { createClient } = requireFromFil('@supabase/supabase-js');
const { heygenVideoRequest, heygenSubmit, heygenPoll, heygenState, heygenTwinAccount } = await filModule('heygen.js');
const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const wallet = async () => (await heygenTwinAccount()).wallet;
const before = await wallet();
console.log(`wallet before $${before.toFixed(2)}`);

async function one(j) {
  const bytes = await readFile(j.audio);
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 10);
  const path = `twin-redo/${j.video}/${j.id}-${hash}.mp3`;
  const up = await admin.storage.from('library').upload(path, bytes, { contentType: 'audio/mpeg', upsert: true });
  if (up.error) throw new Error(`${j.id}: upload ${up.error.message}`);
  const { data: signed, error } = await admin.storage.from('library').createSignedUrl(path, 7200);
  if (error) throw new Error(`${j.id}: sign ${error.message}`);
  const model = { ...base, look: j.look };
  const set = settingsFor(model, { ar: '16:9', res: '1080p' });
  const input = heygenVideoRequest(model, { prompt: `${j.video} ${j.id}`, images: ['-'], audios: [signed.signedUrl], ar: set.ar, res: set.res, voice: set.voice });
  const key = randomUUID();
  const run = await heygenSubmit(input, key);
  console.log(`${j.video}/${j.id} submitted ${run}`);
  const t0 = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, 10000));
    if (Date.now() - t0 > 25 * 60000) throw new Error(`${j.id}: no result in 25 min (${run})`);
    let video;
    try {
      video = await heygenPoll(run, { video: input.video, key });
    } catch {
      continue;
    }
    const state = heygenState(video, model.endpoint, set.res);
    if (state.status === 'failed') throw new Error(`${j.id} failed: ${JSON.stringify(state).slice(0, 300)}`);
    if (state.status === 'completed' && state.files[0]) {
      await mkdir(dirname(j.out), { recursive: true });
      const response = await fetch(state.files[0].url);
      if (!response.ok) throw new Error(`Download returned HTTP ${response.status} for run ${run}`);
      const partial = `${j.out}.${key}.part`;
      await writeFile(partial, Buffer.from(await response.arrayBuffer()));
      await rename(partial, j.out);
      console.log(`${j.video}/${j.id} saved ${j.out} after ${Math.round((Date.now() - t0) / 1000)} s (run ${run})`);
      return run;
    }
  }
}

const runs = [];
const failed = [];
let next = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < todo.length) {
      const j = todo[next++];
      try {
        runs.push(`${j.video}/${j.id} ${await one(j)}`);
      } catch (e) {
        failed.push(`${j.video}/${j.id}: ${e.message}`);
        console.log(`FAILED ${j.video}/${j.id}: ${e.message}`);
      }
    }
  }),
);
const after = await wallet();
const line = `- ${new Date().toISOString()}: ${runs.length} twin clips (${total.toFixed(1)} s asked), HeyGen $${(before - after).toFixed(2)} (wallet $${before.toFixed(2)} → $${after.toFixed(2)}). ${runs.join('; ')}${failed.length ? `. Failed: ${failed.join('; ')}` : ''}\n`;
await appendFile(resolve('twin-ledger.md'), line);
console.log(line.trim());
if (failed.length) process.exit(1);
