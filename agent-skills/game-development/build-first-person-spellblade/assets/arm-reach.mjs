// Pass Three.js Vector3 points in one coordinate space. The returned points are
// reused on every solve, so copy them when storing a previous pose.
export function createArmReach(upperLength, foreLength, vectorTemplate) {
  if (![upperLength, foreLength].every(n => Number.isFinite(n) && n > 0)) {
    throw new RangeError('Arm lengths must be positive and finite')
  }
  const epsilon = Math.min(upperLength, foreLength) * 1e-4
  const forward = vectorTemplate.clone().set(0, 0, -1)
  const previousBend = vectorTemplate.clone().set(0, -1, 0)
  const delta = vectorTemplate.clone()
  const bend = vectorTemplate.clone()
  const elbow = vectorTemplate.clone()
  const wrist = vectorTemplate.clone()
  const result = { elbow, wrist }

  return function solve(shoulder, requestedWrist, polePoint) {
    delta.subVectors(requestedWrist, shoulder)
    const distance = delta.length()
    if (distance > epsilon) forward.copy(delta).multiplyScalar(1 / distance)
    const minReach = Math.abs(upperLength - foreLength) + epsilon
    const maxReach = upperLength + foreLength - epsilon
    const reach = Math.min(maxReach, Math.max(minReach, distance))

    bend.subVectors(polePoint, shoulder)
    bend.addScaledVector(forward, -bend.dot(forward))
    if (bend.lengthSq() < epsilon * epsilon) {
      bend.copy(previousBend).addScaledVector(forward, -previousBend.dot(forward))
      if (bend.lengthSq() < 1e-10) {
        if (Math.abs(forward.y) < 0.9) bend.set(0, -1, 0)
        else bend.set(1, 0, 0)
        bend.addScaledVector(forward, -bend.dot(forward))
      }
    }
    previousBend.copy(bend.normalize())
    const along = (upperLength ** 2 - foreLength ** 2 + reach ** 2) / (2 * reach)
    const out = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))
    elbow.copy(shoulder).addScaledVector(forward, along).addScaledVector(bend, out)
    wrist.copy(shoulder).addScaledVector(forward, reach)
    return result
  }
}
