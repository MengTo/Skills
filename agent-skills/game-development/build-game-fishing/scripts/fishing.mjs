// All times are active play seconds. Lock season eligibility at the bite.
const windows = [9, 11, 13];
const rewards = { carp: [5, 0], ayu: [3, 2] };

export function newRiver() {
  return { serial: 0, bite: null, basket: null, best: {}, rest: {},
    food: 0, gold: 0, released: 0, kitchen: null };
}

export function hook(s, fish, tier, season, now) {
  if (s.basket || s.bite || !Number.isInteger(tier) || !windows[tier - 1]) return s;
  if (!Object.hasOwn(rewards, fish.species) || !fish.id || !(fish.cm > 0)) return s;
  if (fish.species === 'ayu' && !['summer', 'fall'].includes(season)) return s;
  if (s.rest[fish.id] > now) return s;
  const serial = s.serial + 1;
  return { ...s, serial, bite: { ...fish, serial, deadline: now + windows[tier - 1] } };
}

export function tick(s, now) {
  return s.bite && now >= s.bite.deadline ? { ...s, bite: null } : s;
}

export function reel(state, serial, now) {
  const s = tick(state, now);
  const fish = s.bite;
  if (!fish || fish.serial !== serial) return s;
  const best = Math.max(s.best[fish.species] ?? 0, fish.cm);
  return { ...s, bite: null, basket: fish, best: { ...s.best, [fish.species]: best } };
}

export function settle(s, serial, action, now) {
  const fish = s.basket;
  if (!fish || fish.serial !== serial || !['keep', 'release', 'cook'].includes(action)) return s;
  if (action === 'cook' && s.kitchen) return s;
  const release = action === 'release';
  const [food, gold] = action === 'keep' ? rewards[fish.species] : [0, 0];
  return { ...s, basket: null, food: s.food + food, gold: s.gold + gold,
    kitchen: action === 'cook' ? fish : s.kitchen, released: s.released + Number(release),
    rest: { ...s.rest, [fish.id]: now + (release ? 20 : 360) } };
}
