// Use an Object3D on a bone or a mesh-local surface anchor.
// Units are world units. Call after updating the camera and animation.
export function portraitFocus(THREE, camera) {
  const world = new THREE.Vector3();
  return (landmark, localPoint) => {
    landmark.updateWorldMatrix(true, false);
    camera.updateWorldMatrix(true, false);
    world.copy(localPoint).applyMatrix4(landmark.matrixWorld);
    const depth = -world.applyMatrix4(camera.matrixWorldInverse).z;
    if (depth > camera.near) camera.focus = depth;
    return camera.focus;
  };
}
