// Pass the imported THREE namespace and a focusable element with touch-action:none.
// The caller owns focus, camera motion and the close button.
export function inspect(T, item, stand, el) {
  const parent = item.parent
  const home = [item.position.clone(), item.quaternion.clone(), item.scale.clone()]
  const events = new AbortController()
  const on = (type, fn) => el.addEventListener(type, fn, {signal:events.signal})
  const reset = () => item.rotation.set(-0.12, -0.29, 0.028, 'YXZ')
  const q = new T.Quaternion(), euler = new T.Euler()
  function turn(x, y) {
    q.setFromEuler(euler.set(y, x, 0, 'YXZ'))
    item.quaternion.premultiply(q).normalize()
  }
  stand.add(item)
  item.position.set(0, 0, 0)
  reset()
  let drag
  on('pointerdown', e => {
    if (drag || e.button !== 0 || e.target.closest('button,a,input')) return
    el.setPointerCapture(e.pointerId)
    drag = e
  })
  on('pointermove', e => {
    if (e.pointerId !== drag?.pointerId) return
    const k = 2 * Math.PI / Math.max(1, Math.min(el.clientWidth, el.clientHeight) * 0.83)
    turn((e.clientX-drag.clientX)*k, (e.clientY-drag.clientY)*k)
    drag = e
  })
  for (const type of ['pointerup','pointercancel','lostpointercapture'])
    on(type, e => { if (e.pointerId === drag?.pointerId) drag = null })
  on('keydown', e => {
    const step = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key]
    if (e.key === 'Home') reset()
    else if (step) turn(step[0]*0.16, step[1]*0.16)
    else return
    e.preventDefault()
  })
  return () => {
    events.abort()
    if (drag && el.hasPointerCapture(drag.pointerId)) el.releasePointerCapture(drag.pointerId)
    parent.add(item)
    item.position.copy(home[0])
    item.quaternion.copy(home[1])
    item.scale.copy(home[2])
    item.updateWorldMatrix(true, true)
  }
}
