// A small fixed-step reference encounter. Metres, +Z forward, seconds in the spec.
// One call per simulation tick. The renderer only observes snapshots and events.
export const HZ = 60;
export const hook = Object.freeze({
  windup: 0.98, tracking: 0.39, swing: 0.78, hitAt: 0.23, active: 0.14,
  recovery: 1.22, distance: 6.5, halfAngle: 0.074, height: 1.05, damage: 4,
});
export const tickAt = seconds => Math.ceil(seconds * HZ - 1e-8);
export const clock = Object.freeze({
  lock: tickAt(hook.windup * hook.tracking),
  release: tickAt(hook.windup),
  impact: tickAt(hook.windup + hook.hitAt),
  last: Math.floor((hook.windup + Math.min(hook.swing, hook.hitAt + hook.active)) * HZ + 1e-8),
  recover: tickAt(hook.windup + hook.swing),
  ready: tickAt(hook.windup + hook.swing + hook.recovery),
});

export function startHook(targetId, facing = 0) {
  return { tick: 0, state: 'windup', targetId, heading: facing, reach: hook.distance,
    phase: 1, outcome: null, events: [] };
}

function record(fight, kind, fields = {}) {
  fight.events.push({ tick: fight.tick, kind, ...fields });
}

// Target coordinates are relative to a stationary boss. The caller supplies the
// nearest blocking plane along the committed ray at hook height (Infinity = clear).
// Real games also sweep the capsule from its previous position for fast targets.
export function step(fight, { target, cover = Infinity, staggered = false, hpFraction = 1 }) {
  if (fight.state === 'ready' || fight.state === 'cancelled') return;
  if (!(cover >= 0)) throw new RangeError('Invalid cover distance');
  const tick = fight.tick;
  if (staggered || hpFraction <= 0) {
    fight.state = 'cancelled';
    fight.reach = 0;
    record(fight, 'cancel', { reason: staggered ? 'stagger' : 'death' });
    return;
  }

  const live = target?.id === fight.targetId && target.alive !== false;
  if (tick < clock.lock && live) fight.heading = Math.atan2(target.x, target.z);
  if (tick === clock.lock) record(fight, 'commit', { heading: fight.heading });
  if (tick === clock.release) {
    fight.state = 'swing';
    fight.reach = Math.min(hook.distance, cover);
    record(fight, 'release', { reach: fight.reach });
  }
  if (tick >= clock.release && tick <= clock.last && !fight.outcome) {
    // A closing gate can shorten the cast. Opening it cannot extend a stopped hook.
    fight.reach = Math.min(fight.reach, cover);
  }
  if (tick === clock.impact) record(fight, 'strike', { reach: fight.reach });
  if (tick >= clock.impact && tick <= clock.last && !fight.outcome && live) {
    const h = fight.heading, { x, z, y = 0, radius = 0.48, height = 1.85 } = target;
    const forward = x * Math.sin(h) + z * Math.cos(h);
    const side = x * Math.cos(h) - z * Math.sin(h);
    const overlap = Math.abs(side) <= radius + forward * Math.tan(hook.halfAngle);
    const inReach = forward >= 0 && forward <= fight.reach && forward <= cover;
    if (inReach && overlap && hook.height >= y && hook.height <= y + height) {
      fight.reach = Math.min(forward, fight.reach);
      fight.outcome = target.invulnerable ? 'dodge' : target.blocking ? 'block' : 'hit';
      record(fight, fight.outcome, { targetId: fight.targetId, reach: fight.reach,
        damage: fight.outcome === 'hit' ? hook.damage : 0, pull: fight.outcome === 'hit' });
    }
  }
  if (tick === clock.last && !fight.outcome) {
    fight.outcome = fight.reach < hook.distance ? 'cover' : 'miss';
    record(fight, fight.outcome, { reach: fight.reach });
  }
  if (tick === clock.recover) {
    fight.state = 'recovery';
    record(fight, 'recover');
  }
  if (tick === clock.ready) {
    // Select the next move only at this decision point. Leave the previous tell intact.
    fight.state = 'ready';
    if (hpFraction <= 0.5 && fight.phase === 1) {
      fight.phase = 2;
      record(fight, 'phase', { phase: 2 });
    }
    record(fight, 'ready');
  }
  fight.tick++;
}

// Offsets are absolute from first release. Do not accumulate the second delay.
// The slot is anatomical. A camera turn or crossing necks must not relabel it.
export const jaws = Object.freeze([
  { offset: 0, socket: 'right', element: 'lightning' },
  { offset: 0.52, socket: 'left', element: 'fire' },
  { offset: 1.37, socket: 'centre', element: 'frost' },
].map(Object.freeze));

export function volley(firstTick, socketAt, canLaunch) {
  return jaws.map(({ offset, element, socket }) => {
    const tick = firstTick + tickAt(offset);
    const origin = socketAt(socket, tick);
    if (!Array.isArray(origin) || origin.length !== 3 || !origin.every(Number.isFinite)) {
      throw new Error(`Missing socket ${socket} at tick ${tick}`);
    }
    return { tick, element, socket, origin: [...origin],
      kind: canLaunch(origin, tick) ? 'projectile' : 'blocked' };
  });
}

// Save the receipt with the inventory change in the same transaction. A room
// unload can drop a dying model, so the payout cannot depend on its last frame.
export function award(save, floorKey, bossId, gold) {
  const key = JSON.stringify([floorKey, bossId]);
  if (save.cleared.includes(key)) return save;
  if (!Number.isSafeInteger(gold) || gold < 0 || !Number.isSafeInteger(save.gold + gold))
    throw new RangeError('Invalid gold');
  return { ...save, cleared: [...save.cleared, key], gold: save.gold + gold };
}

export function replay(choice = 'hold') {
  if (!['hold', 'dodge', 'block', 'sidestep', 'door'].includes(choice))
    throw new Error('Choose hold, dodge, block, sidestep or door');
  const fight = startHook('player');
  for (let t = 0; t <= clock.ready; t++) {
    const moved = t >= tickAt(0.66);
    step(fight, {
      target: { id: 'player', z: 5, x: moved && choice === 'sidestep' ? 1.5 : 0,
        invulnerable: choice === 'dodge' && t === clock.impact,
        blocking: choice === 'block' && moved },
      cover: choice === 'door' && moved ? 2 : Infinity,
      hpFraction: t < clock.release ? 0.6 : 0.45,
    });
  }
  return fight;
}
