import { test } from 'node:test';
import assert from 'node:assert/strict';
import { award, clock, HZ, replay, startHook, step, volley } from './encounter.mjs';

function run(input, frames = [1]) {
  const fight = startHook('hero');
  let tick = 0, frame = 0;
  while (tick <= clock.ready) {
    const batch = frames[frame++ % frames.length];
    for (let i = 0; i < batch && tick <= clock.ready; i++, tick++) {
      const { target = {}, ...rest } = input(tick);
      step(fight, { target: { id: 'hero', x: 0, z: 5, ...target }, ...rest });
    }
  }
  return fight;
}
const contacts = fight => fight.events.filter(e => 'damage' in e);

test('five answers to the same tell, with a shared deadline and only one pull', () => {
  for (const [input, outcome] of Object.entries({
    hold: 'hit', block: 'block', dodge: 'dodge', door: 'cover', sidestep: 'miss',
  })) {
    const fight = replay(input);
    assert.equal(fight.outcome, outcome);
    assert.equal(fight.heading, 0);
    assert.equal(fight.events.find(e => e.kind === 'strike').tick, 73);
    assert.equal(fight.events.at(-1).tick, 179);
    assert.equal(contacts(fight).filter(e => e.pull).length, Number(input === 'hold'));
    assert.equal(contacts(fight).reduce((n,e) => n+e.damage, 0), input === 'hold' ? 4 : 0);
  }
  assert.equal(replay('door').reach, 2);
});

test('the last tracking tick can turn, a later one cannot', () => {
  const moved = run(t => ({ target: { x: t < clock.lock - 1 ? 0 : 2 } }));
  assert.equal(moved.heading, Math.atan2(2,5));
  assert.equal(moved.outcome, 'hit');
  assert.equal(run(t => ({ target: { x: t < clock.lock ? 0 : 2 } })).outcome, 'miss');
});

test('a miss can connect late, a consumed dodge cannot hit twice', () => {
  const enter = first => run(t => ({ target: { x: t >= clock.lock && t < first ? 2 : 0 } }));
  assert.equal(contacts(enter(81))[0].tick, 81);
  assert.deepEqual(contacts(enter(82)), []);
  assert.equal(contacts(replay('dodge')).length, 1);
  assert.equal(run(() => ({ target: { y: 2 } })).outcome, 'miss');
  assert.equal(run(() => ({ target: { z: 7 } })).outcome, 'miss');
  assert.equal(run(t => ({ target: { id: t < clock.lock ? 'hero' : 'decoy' } })).outcome, 'miss');
});

test('a door that closes during flight clips the return even if reopened', () => {
  const fight = run(t => ({ cover: t === clock.impact - 2 ? 1.7 : Infinity }));
  assert.equal(fight.outcome, 'cover');
  assert.equal(fight.reach, 1.7);
  assert.deepEqual(contacts(fight), []);
});

test('a crossed health threshold waits for recovery, interruption cancels immediately', () => {
  const phase = replay('hold').events.find(e => e.kind === 'phase');
  assert.equal(phase.tick, clock.ready);
  for (const reason of [{ staggered: true }, { hpFraction: 0 }]) {
    const cancelled = run(t => t === clock.impact ? reason : {});
    assert.equal(cancelled.events.at(-1).kind, 'cancel');
    assert.equal(cancelled.reach, 0);
    assert.deepEqual(contacts(cancelled), []);
  }
});

test('changing presentation cadence and skipping a render does not lose active ticks', () => {
  const input = t => ({ target: { blocking: t === clock.impact } });
  assert.deepEqual(run(input, [2]), run(input));
  assert.deepEqual(run(input, [4, 18, 1, 2, 3]), run(input));
  assert.deepEqual(run(input, [0, 1]), run(input));
});

test('a blocked throat does not cancel or relabel the next jaw', () => {
  const movingSocket = [1, 1, 0];
  const events = volley(2 * HZ, (slot,t) => { movingSocket[2] = t; return movingSocket; },
    (_, t) => t !== 152);
  assert.deepEqual(events.map(e => [e.origin[2], e.element, e.kind]), [
    [120, 'lightning', 'projectile'], [152, 'fire', 'blocked'], [203, 'frost', 'projectile'],
  ]);
  assert.throws(() => volley(0, () => [NaN,1,1], () => true), /socket/);
});

test('one reward across save and reload, different floors remain independent', () => {
  let save = { gold: 0, cleared: [] };
  save = award(save, ['west', 4], 'guardian', 23);
  save = award(JSON.parse(JSON.stringify(save)), ['west', 4], 'guardian', 23);
  assert.equal(save.gold, 23);
  const next = award(save, ['east', 4], 'guardian', 23);
  assert.equal(next.gold, 46);
  assert.equal(next.cleared.length, 2);
});
