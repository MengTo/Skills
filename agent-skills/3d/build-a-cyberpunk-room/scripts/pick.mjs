// Three.js. Put userData.action on the root of an interactive prop.
// Pass a list of solid objects and proxies, excluding HUD and particle passes.
export function pick(ray, camera, roots, rect, clientX, clientY) {
  if (rect.width <= 0 || rect.height <= 0) return null
  const x = 2 * (clientX - rect.left) / rect.width - 1
  const y = 1 - 2 * (clientY - rect.top) / rect.height
  if (Math.abs(x) > 1 || Math.abs(y) > 1) return null
  camera.updateWorldMatrix(true, false)
  ray.setFromCamera({x, y}, camera)
  hits: for (const hit of ray.intersectObjects(roots, true)) {
    let target = null
    for (let o = hit.object; o; o = o.parent) {
      if (!o.visible || o.userData.passThrough) continue hits
      if (!target && o.userData.action) target = o
    }
    if (!target || hit.distance > (target.userData.reach ?? Infinity)) return null
    return {action: target.userData.action, target, hit}
  }
  return null
}
