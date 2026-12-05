import test from 'node:test';
import assert from 'node:assert/strict';
import { newRiver, hook, reel, settle } from './fishing.mjs';

const fish = { id: 'river-4', species: 'ayu', cm: 21 };
test('season and gear affect the same swimmer', () => {
  const s = newRiver();
  assert.equal(hook(s, fish, 1, 'winter', 0), s);
  assert.equal(reel(hook(s, fish, 1, 'summer', 0), 1, 9).basket, null);
  assert.equal(reel(hook(s, fish, 3, 'summer', 0), 1, 9).best.ayu, 21);
});
test('reload, release, recatch and ignore a late click', () => {
  const pending = reel(hook(newRiver(), fish, 1, 'fall', 0), 1, 1);
  const s = settle(JSON.parse(JSON.stringify(pending)), 1, 'release', 2);
  assert.equal(hook(s, fish, 1, 'fall', 21), s);
  const next = reel(hook(s, fish, 1, 'fall', 22), 2, 23);
  assert.equal(settle(next, 1, 'keep', 24), next);
  const paid = settle(next, 2, 'keep', 24);
  assert.deepEqual([paid.food, paid.gold, paid.released], [3, 2, 1]);
  assert.equal(settle(paid, 2, 'keep', 25), paid);
});
test('a full kitchen preserves the catch and cooking never pays twice', () => {
  const s = reel(hook(newRiver(), fish, 2, 'summer', 0), 1, 4);
  const busy = { ...s, kitchen: fish };
  assert.equal(settle(busy, 1, 'cook', 5), busy);
  const cooked = settle(s, 1, 'cook', 5);
  assert.equal(cooked.kitchen.id, fish.id);
  assert.equal(cooked.food, 0);
});
