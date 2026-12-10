---
name: stage-3d-portraits
description: Fit and light an interactive, shoulder-cropped 3D portrait in Blender and Three.js. Use when eyes, separate fingers and accessories must survive close inspection, natural blinking, limited orbit and pointer-driven lighting.
---

# Stage a 3D Portrait

![The hood, fan, eyes and finger contacts seen from a three-quarter inspection view](assets/portrait.webp)

Start with the approved face and hand gesture. In Cinder Flight, the fan hinge, exposed eye, bent fingertip and black nail create four recognizable landmarks. Match those in the cover camera before changing materials.

## Fit the portrait in Blender

- Register the portrait reference to a camera and use an eye-to-eye measurement for scale. Block in the clavicles, deltoids and chest beneath the garment. Inspect the front and both permitted three-quarter angles under a grazing light. A rounded shoulder needs a continuous silhouette and normals through the collar opening.
- Fit the original hand as a unit first. Check the thumb opposing the bent finger, the gap through to the cheek, and the line from the nail bed through the distal joint. If the source already has a sound thumb, preserve it. Attach nail plates and fitted rings to their respective digits. Keep skin opaque and repair an actual open edge in the mesh.
- Give the hood, jaw frame and fan distinct surfaces. Pivot both fan leaves on their common pin. Compare the fan open and closed against the brow and fingertips. Separate a few tapered foreground hair strands, pin their roots, and limit wind travel across the eye. Keep a neutral copy of the approved sculpt for comparison after decimation.
- Animate the upper and lower lids over the eyeball. Pin the inner and outer corners, move the lashes with the lid margin, and check open, half-shut, contact and reopening poses. Feather the socket attachment only. A baked lash shadow in the skin can produce a second black outline as the real lashes meet. Inspect this under side lighting as well as straight on.

## Stage the browser shot

| Surface | Starting point from the portrait |
| --- | --- |
| Shoulder skin | Dielectric, roughness 0.34, clearcoat 0.42, coat roughness 0.22. Match the cheek highlight width at the same light angle. |
| Eye | Keep the corneal highlight small. Roughness 0.225 and specular intensity 0.76 worked with this rig. |
| Hood and fittings | Start the hood near roughness 0.65. The metal rings use a tighter highlight and reflect the nearby hand and face. |

Place a broad key, an environment for the fittings, and a damped pointer light just in front of the subject. Convert the pointer to NDC. Project the focus anchor, replace its projected X/Y with the pointer, then unproject. Offset toward the camera. Smooth the light position with `1 - exp(-20 * deltaSeconds)` and fade its intensity on pointer leave. Hover can then cross the cheek at a fixed angle while a pointer-down drag orbits independently.

Define cover, eyes, hand and shoulder views. Store a local surface anchor for each. The [focus helper](assets/portrait-focus.mjs) transforms the active anchor after animation and sets camera focus from its **view-space depth**. For a skinned surface, use an animated bone anchor or an evaluated skinned point. Pass the resulting focus distance to your depth-of-field pass.

```js
import { portraitFocus } from './assets/portrait-focus.mjs';
const focusAt = portraitFocus(THREE, camera);
// After the rig and camera update, with a point in the anchor's local space:
lens.uniforms.focusDistance.value = focusAt(eyeAnchor, irisCenter);
```

On Explore, interpolate from the current camera pose, extent and focus. Reapply the shoulder crop throughout the move so the bust's lower boundary stays outside the frame. The page used an 850 ms transition and orbit limits of ±0.33 rad yaw and ±0.15 rad pitch. Fit these limits to the back and sides that exist on your model. For looping clips, blend the tail toward the entry pose **and its velocity** and interpolate rotations as quaternions.

**Review the actual mesh.** In the cover and detail cameras, drag to both stops, release and move the light across the stationary model. Scrub a blink, a fan movement and the loop boundary. Check for a face seam, exposed wrist opening, joined fingers, floating jewelry or a focus jump as you return to the cover.
