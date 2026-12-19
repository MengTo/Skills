// Renderer-independent, one authoritative strike on a pre-sampled wet field.
// JSON cells: {id, layer, xyz:[x,y,z], material, until, links:[neighborId,...]}.
// Units are metres and simulation seconds. Omit a link at walls, drops and doors.

const requireValue = (ok, message) => { if (!ok) throw new Error(message) }
const name = s => typeof s === 'string' && !!s.trim()
const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
const compareID = (a, b) => a < b ? -1 : a > b ? 1 : 0

// A small Dijkstra search handles irregular spacing and varying tread heights.
// Snapshot all inputs at impact. The caller owns damage, resistance and cooldowns.
export function conduct({ id, at, cells, actors, origin, direct = null,
                          range = 5, maxStep = 0.22, maxVisits = 1024 }) {
  requireValue(name(id) && Number.isFinite(at) && name(origin), 'invalid cast')
  requireValue([range, maxStep].every(v => Number.isFinite(v) && v >= 0) &&
    Number.isSafeInteger(maxVisits) && maxVisits > 0, 'invalid limits')
  const field = new Map()
  for (const c of cells) {
    requireValue(name(c.id) && !field.has(c.id) && point(c.xyz) && name(c.layer) &&
      name(c.material) && Number.isFinite(c.until) && Array.isArray(c.links), 'invalid/duplicate cell')
    field.set(c.id, c)
  }
  for (const c of field.values()) {
    for (const key of c.links) requireValue(field.has(key), 'missing neighbor ' + key)
  }
  const byID = new Map()
  for (const a of actors) {
    requireValue(name(a.id) && !byID.has(a.id) && typeof a.alive === 'boolean' &&
      typeof a.grounded === 'boolean' && Array.isArray(a.feet) &&
      a.feet.every(key => field.has(key)), 'invalid/duplicate actor or foot')
    byID.set(a.id, a)
  }
  requireValue(field.has(origin), 'missing strike cell')
  requireValue(direct === null || byID.get(direct)?.alive, 'invalid direct target')
  const wet = c => c.material === 'water' && c.until > at
  const done = new Set(), distance = new Map(), via = new Map()
  const open = []
  if (wet(field.get(origin))) {
    open.push(origin)
    distance.set(origin, 0)
  }
  const cheapest = (a,b) => distance.get(a) - distance.get(b) || compareID(a,b)
  while (open.length) {
    open.sort(cheapest)
    const key = open.shift(), a = field.get(key)
    if (done.has(key)) continue
    // Fail conspicuously in development. In a game use a bounded field with
    // known reach and reserve this work before committing the cast.
    requireValue(done.size < maxVisits, 'field visit budget exceeded')
    done.add(key)
    for (const next of a.links) {
      const b = field.get(next)
      if (done.has(next) || a.layer !== b.layer || !wet(b)) continue
      if (Math.abs(a.xyz[1] - b.xyz[1]) > maxStep) continue
      const total = distance.get(key) + gap(a.xyz, b.xyz)
      if (total > range || total >= (distance.get(next) ?? Infinity)) continue
      if (!distance.has(next)) open.push(next)
      via.set(next, key)
      distance.set(next, total)
    }
  }
  const hits = []
  for (const a of byID.values()) {
    if (!a.alive) continue
    const support = a.grounded && a.feet.filter(v => done.has(v)).sort(cheapest)[0]
    if (!support && a.id !== direct) continue
    const path = []
    for (let key = support; key; key = via.get(key)) path.push([...field.get(key).xyz])
    hits.push({ event: JSON.stringify([id, a.id]), target: a.id, at,
      cause: a.id === direct ? 'direct' : 'water', wet: !!support, path: path.reverse() })
  }
  // Never call the damage resolver until the complete target set exists.
  hits.sort((a,b) => Number(b.cause === 'direct') - Number(a.cause === 'direct') ||
    compareID(a.target, b.target))
  return { id, at, hits, visited: done.size }
}
