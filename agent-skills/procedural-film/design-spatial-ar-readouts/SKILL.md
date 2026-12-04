---
name: design-spatial-ar-readouts
description: Design augmented-reality typography, measurement brackets, reticles and status shapes for moving first-person footage. Use when a label needs to track a real object and remain legible.
---

# Design spatial AR text and shapes

Choose what the wearer is trying to learn. For a chip inspection, put a bracket around the active probe contact and give it a short state such as “Contact.” For a fruit caliper, measure the fruit's extent along the instrument axis. Compute the reading from the same object or state that drives the marker.

## Place the information

- Use three coordinate systems deliberately. A physical label printed on a tool belongs in its material. A marker pointing to a probe starts at a world-space contact and is projected each frame. A peripheral channel name or status reading can stay at a fixed position in the viewer's display.
- Update the camera and animated object matrices before projection. When the anchor falls behind the eye, outside the frustum or behind an opaque nearer surface, hide or attenuate the marker according to the instrument's purpose. For occlusion, compare distances in the same space or raycast from the eye to the anchor.
- Use a pair of ticks to show extent, a small bracket for a contact, and a short leader when the label would cover the work. Keep the end of the leader fixed to the target while the caption moves into clear space. An elbow or fingertip crossing the label is a useful test of the layer order.

```js
const eyePoint = anchorWorld.clone().applyMatrix4(camera.matrixWorldInverse);
const ndc = anchorWorld.clone().project(camera);
const inView = eyePoint.z < 0 && Math.abs(ndc.x) <= 1 &&
  Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1;
const x = (ndc.x * 0.5 + 0.5) * outputWidth;
const y = (0.5 - ndc.y * 0.5) * outputHeight;
```

Scale text and stroke widths for the actual output. Use a restrained shadow or backing only where contrast calls for it. Apply hysteresis to a flickering numeric value or unstable state change while keeping the contact marker attached to the current sample. Review the encoded clip at phone size, especially across bright metal, fast turns and temporary occlusion.
