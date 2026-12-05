export const recipes = {
  grill: { station: 'fire', cost: { fish: 2 }, seconds: 8, portions: 3, job: 'fish', bonus: .25 },
  stew: { station: 'pot', cost: { fish: 2, cabbage: 1 }, seconds: 14, portions: 5, job: 'mine', bonus: .25 },
  roast: { station: 'oven', cost: { cabbage: 2 }, seconds: 12, portions: 3, job: 'harvest', bonus: .25 }
};

// One station and a shared pantry. Commit the returned state as a unit.
export function start(s, key, now) {
  if (s.batch || !Object.hasOwn(recipes, key)) return s;
  const r = recipes[key];
  if (s.station !== r.station || !(s.hotAt <= now && s.hotUntil >= now + r.seconds)) return s;
  const pantry = { ...s.pantry };
  for (const [item, cost] of Object.entries(r.cost)) {
    if (!(pantry[item] >= cost)) return s;
    pantry[item] -= cost;
  }
  const id = s.serial + 1;
  return { ...s, pantry, serial: id,
    batch: { id, key, startedAt: now, readyAt: now + r.seconds, left: r.portions } };
}

export function serve(s, id, diner, now, replace = false) {
  const b = s.batch;
  if (!b || b.id !== id || b.readyAt > now || b.left < 1 || !Object.hasOwn(s.diners, diner)) return s;
  const previous = s.diners[diner];
  if (previous?.until > now && (!replace || previous.key === b.key)) return s;
  const meal = { key: b.key, from: now, until: now + 120 };
  return { ...s, diners: { ...s.diners, [diner]: meal },
    batch: b.left === 1 ? null : { ...b, left: b.left - 1 } };
}

// Return equivalent seconds of base work completed over [from, to).
export function work(meal, job, from, to) {
  const base = Math.max(0, to - from);
  const r = meal && recipes[meal.key];
  if (!r || job !== r.job) return base;
  const overlap = Math.max(0, Math.min(to, meal.until) - Math.max(from, meal.from));
  return base + overlap * r.bonus;
}
