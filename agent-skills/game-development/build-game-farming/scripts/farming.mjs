const crops = {
  daikon: { seconds: 42, yield: 7 },
  cabbage: { seconds: 55, yield: 10 },
  strawberry: { seconds: 38, yield: 6 }
};

// Keep one state per plot and pass in the current shared pantry at commit time.
export function sow(s, crop, now) {
  if (!Object.hasOwn(crops, crop)) return s;
  if (s.plot && s.plot.picked.length < s.plot.yield) return s;
  const revision = (s.plot?.revision ?? 0) + 1;
  return { ...s, plot: { ...crops[crop], crop, revision, planted: now, watered: null, picked: [] } };
}

export function readyAt(p) {
  const end = p.planted + p.seconds;
  return p.watered === null ? end : p.watered + (end - p.watered) / 1.25;
}

export function progress(p, now) {
  const extra = p.watered === null ? 0 : Math.max(0, now - p.watered) * .25;
  return Math.max(0, Math.min(1, (now - p.planted + extra) / p.seconds));
}

export function water(s, revision, now) {
  const p = s.plot;
  if (!p || p.revision !== revision || p.watered !== null || now < p.planted || now >= readyAt(p)) return s;
  return { ...s, plot: { ...p, watered: now } };
}

export function pick(s, revision, cell, now, freeSpace) {
  const p = s.plot;
  if (!p || p.revision !== revision || now < readyAt(p) || !(freeSpace >= 1)) return s;
  if (!Number.isInteger(cell) || cell < 0 || cell >= p.yield || p.picked.includes(cell)) return s;
  return { ...s, plot: { ...p, picked: [...p.picked, cell] },
    pantry: { ...s.pantry, [p.crop]: (s.pantry[p.crop] ?? 0) + 1 } };
}

// Fractional days since the start of the first year. Pass the later of
// growth completion and the current day to find the next available date.
export function nextPickDay(day, open, close, year = 16) {
  if (!(day >= 0 && open >= 0 && open < close && close <= year)) throw new RangeError('Invalid season');
  const start = Math.floor(day / year) * year;
  if (day >= start + close) return start + year + open;
  return Math.max(day, start + open);
}
