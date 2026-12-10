// Build in the flat rest pose. The fold line is in the panel parent's space.
// A child attached below panel follows the fold automatically.
export function creaseHinge(THREE, panel, start, end) {
  const parent = panel.parent;
  if (!parent) throw new Error('Add the panel to its rest-pose parent first.');
  const axis = new THREE.Vector3().subVectors(end, start);
  if (axis.lengthSq() < 1e-14) throw new RangeError('The crease needs two distinct endpoints.');
  axis.normalize();
  const hinge = new THREE.Group();
  hinge.position.copy(start);
  parent.add(hinge);
  panel.position.sub(start);
  hinge.add(panel);
  return (radians) => hinge.quaternion.setFromAxisAngle(axis, radians);
}
