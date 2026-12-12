// Scalar version of the material calculation, mirrored below for a GLSL shader.
export function roughness(grain, dirt, rub, base = 0.55) {
  return Math.min(0.91, Math.max(0.25, base + 0.12*grain + 0.27*dirt - 0.25*rub))
}
export const finishGLSL = `
float shellRoughness(float base, vec3 grainDirtRub) {
  return clamp(base + dot(grainDirtRub, vec3(.12, .27, -.25)), .25, .91);
}`

// One slack span between two anchors. Y is up. Use separate spans at clips.
// All arguments are in the same coordinates as the cabinet, here millimeters.
export function cord(T, a, b, sag = 28, radius = 2.4) {
  if (a.distanceTo(b) < 2*radius) throw new RangeError('Separate the anchors')
  const samples = Array.from({length:9}, (_, i) => {
    const t = i/8
    const p = a.clone().lerp(b, t)
    p.y -= 4*sag*t*(1-t)
    return p
  })
  return new T.TubeGeometry(new T.CatmullRomCurve3(samples), 28, radius, 8, false)
}
