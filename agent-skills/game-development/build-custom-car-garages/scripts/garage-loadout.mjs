/**
 * Each slot lists compatible IDs, factory option first. Provide synchronous
 * getItem/setItem storage (e.g. localStorage). save() propagates write errors.
 */
export function openGarage(storage, carId, catalog) {
  if (typeof carId !== "string" || !carId.trim()) throw new TypeError("A car ID is required");
  const slots = Object.entries(catalog);
  if (!slots.length) throw new TypeError("At least one slot is required");
  for (const [slot, ids] of slots) {
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== "string" || !id)) {
      throw new TypeError("Invalid option list for " + slot);
    }
  }
  const key = "garage.v1." + encodeURIComponent(carId);
  const defaults = Object.fromEntries(slots.map(([slot, ids]) => [slot, ids[0]]));
  function read() {
    const raw = storage.getItem(key);
    let saved;
    try { saved = JSON.parse(raw); } catch { saved = null; }
    return Object.fromEntries(slots.map(([slot, ids]) => {
      const id = saved?.[slot];
      return [slot, ids.includes(id) ? id : ids[0]];
    }));
  }
  let base = read();
  let draft = { ...base };
  return {
    value: () => ({ ...draft }),
    select(slot, id) {
      if (!Object.hasOwn(catalog, slot) || !catalog[slot].includes(id)) {
        throw new RangeError("This option does not fit this car");
      }
      draft[slot] = id;
      return { ...draft };
    },
    factory() {
      draft = { ...defaults };
      return { ...draft };
    },
    cancel() {
      base = read();
      draft = { ...base };
      return { ...draft };
    },
    save() {
      // Keep independently saved slots when this editor has not changed them.
      const next = read();
      for (const [slot] of slots) {
        if (draft[slot] !== base[slot]) next[slot] = draft[slot];
      }
      storage.setItem(key, JSON.stringify(next));
      base = next;
      draft = { ...next };
      return { ...draft };
    }
  };
}
