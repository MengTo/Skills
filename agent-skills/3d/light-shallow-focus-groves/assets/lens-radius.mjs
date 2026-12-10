// Signed circle-of-confusion radius in vertical render-target pixels.
// Focal length, sensor height, focus and view depth all use the same length unit.
export function lensRadius({ heightPx, sensorHeight, focalLength, fNumber, focus, depth, maxPx }) {
  if (![heightPx, sensorHeight, focalLength, fNumber, focus, depth, maxPx].every(Number.isFinite)
      || Math.min(heightPx, sensorHeight, focalLength, fNumber, depth) <= 0
      || focus <= focalLength || maxPx < 0) {
    throw new RangeError('Supply positive lens dimensions and a focus distance beyond the focal length.');
  }
  const scale = heightPx * focalLength ** 2 / (2 * sensorHeight * fNumber * (focus - focalLength));
  const radius = scale * (1 - focus / depth);
  return Math.min(maxPx, Math.max(-maxPx, radius));
}
