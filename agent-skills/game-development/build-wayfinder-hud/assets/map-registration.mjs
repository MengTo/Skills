// Each landmark supplies { x, z, u, v }. Image coordinates increase right/down.
// Heading is clockwise radians from map-up for an arrow authored pointing up.
export function registerMap(a, b, c) {
  const basis = (ax, ay, bx, by) => {
    const det = ax * by - bx * ay
    const scale = Math.hypot(ax, ay) * Math.hypot(bx, by)
    if (!Number.isFinite(scale) || !scale || Math.abs(det) <= 1e-8 * scale) {
      throw new RangeError('Map landmarks must form a triangle in both spaces')
    }
    return {
      apply: (i, j) => [ax * i + bx * j, ay * i + by * j],
      invert: (x, y) => [(by * x - bx * y) / det, (ax * y - ay * x) / det]
    }
  }
  const world = basis(b.x - a.x, b.z - a.z, c.x - a.x, c.z - a.z)
  const image = basis(b.u - a.u, b.v - a.v, c.u - a.u, c.v - a.v)
  const toImageVector = (x, z) => image.apply(...world.invert(x, z))

  return {
    toUV(x, z) {
      const [du, dv] = toImageVector(x - a.x, z - a.z)
      return { u: a.u + du, v: a.v + dv }
    },
    toWorld(u, v) {
      const [dx, dz] = world.apply(...image.invert(u - a.u, v - a.v))
      return { x: a.x + dx, z: a.z + dz }
    },
    heading(dx, dz, mapWidth, mapHeight) {
      if (!(mapWidth > 0 && mapHeight > 0)) throw new RangeError('Expected visible map dimensions')
      if (Math.hypot(dx, dz) < 1e-8) return null // Keep the last bearing while looking vertically.
      const [du, dv] = toImageVector(dx, dz)
      return Math.atan2(du * mapWidth, -dv * mapHeight)
    }
  }
}
