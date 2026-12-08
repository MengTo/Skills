/** Sample upright road-side placements by true 3D distance along a polyline. */
export function makeStreet(points) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new TypeError("Provide at least two [x, y, z] points");
  }
  for (const point of points) {
    if (!Array.isArray(point) || point.length !== 3 || !point.every(Number.isFinite)) {
      throw new TypeError("Road points must contain three finite coordinates");
    }
  }
  const segments = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const delta = points[i].map((value, axis) => value - start[axis]);
    const span = Math.hypot(...delta);
    if (span === 0) continue;
    const horizontal = Math.hypot(delta[0], delta[2]);
    if (horizontal === 0) throw new RangeError("A road segment cannot be vertical");
    const right = [delta[2] / horizontal, 0, -delta[0] / horizontal];
    segments.push({ start: [...start], delta, offset: length, span, right });
    length += span;
  }
  if (!length) throw new RangeError("The road needs two distinct points");
  function at(distance, side = 0, up = 0) {
    if (![distance, side, up].every(Number.isFinite)) throw new TypeError("Offsets must be finite");
    const s = Math.min(length, Math.max(0, distance));
    let lo = 0;
    let hi = segments.length - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (segments[mid + 1].offset <= s) lo = mid + 1;
      else hi = mid;
    }
    const { start, delta, offset, span, right } = segments[lo];
    const t = (s - offset) / span;
    const position = start.map((v, axis) => v + delta[axis] * t + side * right[axis]);
    position[1] += up;
    return { position, yaw: Math.atan2(delta[0], delta[2]) };
  }
  return { length, at };
}
