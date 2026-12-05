import test from 'node:test';
import assert from 'node:assert/strict';
import { start, serve, work } from './cooking.mjs';

const s = { serial: 0, station: 'pot', hotAt: 0, hotUntil: 20, pantry: { fish: 2, cabbage: 1 },
  diners: { mio: null, lin: null }, batch: null };
test('failed starts leave every ingredient untouched', () => {
  for (const change of [{ hotUntil: 13 }, { pantry: { fish: 2 } }, { station: 'oven' }]) {
    const bad = { ...s, ...change };
    assert.equal(start(bad, 'stew', 0), bad);
    assert.equal(bad.pantry.fish, 2);
  }
});
test('one charge across a reload and one serving per active meal', () => {
  const cooking = JSON.parse(JSON.stringify(start(s, 'stew', 0)));
  assert.deepEqual(cooking.pantry, { fish: 0, cabbage: 0 });
  assert.equal(start(cooking, 'stew', 1), cooking);
  assert.equal(serve(cooking, 1, 'mio', 13), cooking);
  const fed = serve(cooking, 1, 'mio', 14);
  assert.equal(serve(fed, 1, 'mio', 15), fed);
  assert.equal(fed.batch.left, 4);
  const last = serve({ ...fed, batch: { ...fed.batch, left: 1 } }, 1, 'lin', 15);
  assert.equal(last.batch, null);
  assert.equal(serve(last, 1, 'lin', 16), last);
});
test('only matching work inside the bonus interval accelerates', () => {
  const meal = serve(start(s, 'stew', 0), 1, 'mio', 14).diners.mio;
  assert.equal(work(meal, 'mine', 14, 22), 10);
  assert.equal(work(meal, 'fish', 14, 22), 8);
  assert.equal(work(meal, 'mine', 130, 140), 11);
  assert.equal(work(meal, 'mine', 0, 200), 230);
});
