// Compare independent simulation and presentation records from one encounter.
// Times are absolute seconds in one pause-adjusted clock. Audio uses estimated onset.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const ok = (v, msg) => { if (!v) throw new Error(msg) }
const named = s => typeof s === 'string' && !!s.trim()
const finite = Number.isFinite
const outcomes = new Set(['hit','kill','block','parry','miss','cancel'])
const array = (x, label) => { ok(Array.isArray(x), 'missing ' + label); return x }
export function audit({ events, cues, samples, limits, audio = true }) {
  ok(limits && ['visualMs','audioMs','cap','settleMs'].every(k =>
    finite(limits[k]) && limits[k] >= 0) && Number.isSafeInteger(limits.cap), 'invalid limits')
  ok(typeof audio === 'boolean', 'invalid audio flag')
  const expected = new Map(), errors = []
  for (const e of array(events,'events')) {
    ok(named(e.id) && finite(e.t) && outcomes.has(e.result), 'bad event')
    ok(!expected.has(e.id), 'duplicate event ' + e.id)
    if (e.result === 'hit' || e.result === 'kill') ok(named(e.response), 'missing response ' + e.id)
    expected.set(e.id, e)
  }
  ok(expected.size, 'empty event log')
  const seen = new Set()
  let worstVisualMs = 0, worstAudioMs = 0
  for (const c of array(cues,'cues')) {
    ok(named(c.id) && finite(c.t) && ['visual','audio'].includes(c.channel), 'bad cue')
    const key = c.id + '/' + c.channel, e = expected.get(c.id)
    if (!e) { errors.push('orphan ' + key); continue }
    if (seen.has(key)) errors.push('duplicate ' + key)
    seen.add(key)
    if (e.result === 'cancel' || e.result === 'miss' || c.result !== e.result ||
        (!audio && c.channel === 'audio')) errors.push('false contact ' + key)
    if ((e.response ?? null) !== (c.response ?? null)) errors.push('wrong response ' + key)
    const drift = Math.abs(c.t - e.t)*1000
    if (drift > limits[c.channel + 'Ms'] + 1e-6) errors.push('drift ' + key + ' ' + drift.toFixed(2) + 'ms')
    if (c.channel === 'visual') worstVisualMs = Math.max(worstVisualMs, drift)
    else worstAudioMs = Math.max(worstAudioMs, drift)
  }
  for (const e of expected.values()) {
    if (e.result === 'miss' || e.result === 'cancel') continue
    for (const channel of audio ? ['visual','audio'] : ['visual'])
      if (!seen.has(e.id + '/' + channel)) errors.push('missing ' + channel + ' ' + e.id)
  }
  const frames = array(samples,'samples')
  ok(frames.length >= 2, 'need pool samples through drain')
  let previous = -Infinity, peak = 0
  for (const { t, active } of frames) {
    ok(finite(t) && t > previous && Number.isSafeInteger(active) && active >= 0, 'bad pool sample')
    previous = t
    peak = Math.max(peak, active)
  }
  if (peak > limits.cap) errors.push('pool over budget')
  let first = Infinity, last = -Infinity
  for (const list of [events,cues]) for (const e of list) {
    first = Math.min(first,e.t)
    last = Math.max(last,e.t)
  }
  if (frames[0].t > first || previous + 1e-8 < last + limits.settleMs / 1000)
    errors.push('incomplete sample window')
  if (frames.at(-1).active) errors.push('pool still active')
  return { pass:!errors.length, events:events.length, worstVisualMs, worstAudioMs, peak, errors }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    ok(process.argv[2], 'usage: node scripts/audit.mjs trace.json')
    const result = audit(JSON.parse(readFileSync(process.argv[2],'utf8')))
    console.log(JSON.stringify(result, null, 2))
    if (!result.pass) process.exitCode = 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
