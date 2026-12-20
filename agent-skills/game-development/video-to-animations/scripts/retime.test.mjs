import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeClock, makeClip, bladeAt } from './retime.mjs';
import { at, beats } from './hook.mjs';

test('every edited landmark lands on its source frame, including the 1.21 s strike', () => {
  for (const beat of beats) assert.ok(Math.abs(at(beat.game).source - beat.source) < 1e-8);
  assert.equal(at(1.21).source, 2.5);
  assert.equal(at(-5).source, 0);
  assert.equal(at(12).source, 119/24);
});

test('an uneven retime stays monotone and within the enclosing pair', () => {
  const map = makeClock([{ source: 1.3, game: 0 }, { source: 1.34, game: 0.71 },
    { source: 3.4, game: 0.72 }, { source: 3.6, game: 2.89 }]);
  let last = -Infinity;
  for (let i = 0; i < 3000; i++) {
    const { source, mix } = map(i/1000);
    assert.ok(source >= last && mix >= 0 && mix <= 1);
    last = source;
  }
});

test('seeking, hit stop and sampling at another presentation rate agree', () => {
  const ref = at(0.77);
  for (const hz of [24,30,60,120]) {
    for (let i = 0; i <= hz*3; i++) at(i/hz);
    assert.deepEqual(at(0.77), ref);
    assert.deepEqual(at(0.77), ref);
  }
});

test('invalid timelines and rig bindings fail before playback', () => {
  for (const last of [{game: 0, source: 3}, {game: 1, source: 0}, {game: 1, source: NaN}])
    assert.throws(() => makeClock([beats[0], last]), RangeError);
  assert.throws(() => at(NaN), TypeError);
  assert.throws(() => makeClip({}, {traverse(){}}, beats), /Spine/);
  assert.throws(() => makeClip({}, null, [{game:0,source:0},{game:1,source:1}]), /bones/);
});

test('the blade follows the derivative of its arc, with the tip at the point of impact', () => {
  const from = [3,1,2], to = [-1,1.25,4];
  const sample = time => bladeAt(from, to, time, 0.26);
  assert.equal(sample(-0.1), null);
  assert.deepEqual(sample(0).tip, from);
  const a = sample(0.129), b = sample(0.131), m = sample(0.13);
  const delta = b.tip.map((v,i) => v - a.tip[i]);
  assert.ok(m.tip[1] > 1.125);
  assert.ok(delta.every((d,i) => Math.abs(d/Math.hypot(...delta)-m.tangent[i]) < 1e-9));
  assert.deepEqual(sample(0.26).tip, to);
  assert.deepEqual(sample(0.4).tip, to);
  assert.equal(sample(0.4).landed, true);
  assert.throws(() => bladeAt(from, from, 0, 1), RangeError);
});

test('seven launches are distinct and a near outer blade can arrive first', () => {
  const atTime = (i,d) => i/60 + 0.26*d/6;
  assert.ok(atTime(6,2) < atTime(0,6));
  const tips = Array.from({length:7}, (_,i) => bladeAt([0,1,0], [i-3,1,6], 0.05-i/60, 0.26));
  assert.deepEqual(tips.map(t => !!t), [true,true,true,true,false,false,false]);
});
