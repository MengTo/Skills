// Start with a stock THREE.PlaneGeometry(width, height, 40, 1).
// The gutter is at local x=0. Positive z faces the reader.
export function turnLeaf(geometry, progress) {
  const {width, height, widthSegments: nx, heightSegments: ny} = geometry.parameters
  const pos = geometry.attributes.position
  const t = Math.min(1, Math.max(0, progress))
  const curl = 0.82 * Math.sin(Math.PI * t)
  let x = 0, z = 0
  for (let i = 0; i <= nx; i++) {
    if (i > 0) {
      const u = (i - 0.5) / nx
      const angle = Math.PI * t + curl * (0.5 - u)
      x += Math.cos(angle) * width / nx
      z += Math.sin(angle) * width / nx
    }
    for (let row = 0; row <= ny; row++)
      pos.setXYZ(row * (nx + 1) + i, x, height * (0.5 - row / ny), z)
  }
  pos.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}
