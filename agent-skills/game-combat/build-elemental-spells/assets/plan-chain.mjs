// Targets expose a unique string id and a Three.js Vector3 contact position.
// Supply eligible targets at cast time. canSee(from, to) checks level geometry.
// maxTargets includes the initial confirmed contact.
export function planChain(first, candidates, { radius, maxTargets, canSee }) {
  if (!Number.isFinite(radius) || radius < 0 || !Number.isInteger(maxTargets) || maxTargets < 0) {
    throw new RangeError('Expected a finite jump radius and a nonnegative target count')
  }
  if (!first || maxTargets === 0) return []
  const path = [first]
  const visited = new Set([first.id])
  const radiusSquared = radius * radius
  while (path.length < maxTargets) {
    const from = path[path.length - 1]
    let next
    let nearest = Infinity
    for (const candidate of candidates) {
      if (visited.has(candidate.id)) continue
      const distance = from.position.distanceToSquared(candidate.position)
      if (distance > radiusSquared || distance > nearest) continue
      if (next && distance === nearest && candidate.id >= next.id) continue
      if (!canSee(from, candidate)) continue
      next = candidate
      nearest = distance
    }
    if (!next) break
    path.push(next)
    visited.add(next.id)
  }
  return path
}
