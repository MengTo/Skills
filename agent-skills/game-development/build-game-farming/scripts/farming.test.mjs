import test from 'node:test';
import assert from 'node:assert/strict';
import { sow, readyAt, progress, water, pick, nextPickDay } from './farming.mjs';

const s = sow({ pantry: {} }, 'cabbage', 0);
test('watering changes future growth without jumping at contact', () => {
  const wet = water(s, 1, 15);
  assert.equal(progress(wet.plot, 15), progress(s.plot, 15));
  assert.equal(readyAt(wet.plot), 47);
  assert.equal(progress(wet.plot, 47), 1);
  assert.equal(water(wet, 1, 16), wet);
  assert.equal(pick(wet, 1, 0, 46, 1), wet);
});
test('partial harvest survives reload and stale jobs cannot pick a new crop', () => {
  assert.equal(pick(s, 1, 0, 55, 0), s);
  let state = JSON.parse(JSON.stringify(pick(water(s, 1, 15), 1, 0, 55, 1)));
  assert.equal(pick(state, 1, 0, 55, 1), state);
  assert.equal(sow(state, 'daikon', 56), state);
  for (let i = 1; i < 10; i++) state = pick(state, 1, i, 56, 1);
  assert.equal(state.pantry.cabbage, 10);
  const fresh = sow(state, 'daikon', 57);
  assert.equal(fresh.plot.watered, null);
  assert.equal(pick(fresh, 1, 0, 100, 1), fresh);
});
test('pear season includes the opening and excludes the close', () => {
  assert.deepEqual([6, 7, 9.5, 10, 43].map(d => nextPickDay(d, 7, 10)), [7, 7, 9.5, 23, 55]);
});
