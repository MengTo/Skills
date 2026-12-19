# Assemble a multipart character

## Start from the delivery camera

Measure the height of the actor in at least two real frames. For a 1.86 m figure occupying 144 pixels, a 2 cm seam is about 1.55 pixels before foreshortening. Put construction effort into silhouette, contact and material breaks first. A small bevel and a dark recess can read better than dozens of extra engraved lines. Choose a second close view for shape errors that would otherwise appear during a turn.

Keep a manifest per actor with source, revision, use rights, scale, axes, reference pose, skeleton root, mesh names, gear owner, animation map, texture roles, collision shapes and runtime overrides. Include the actual level and spawn key. Save the assembled model and runtime recipe together. If an exporter strips sockets, retain their local transforms in a checked sidecar.

## Prepare Tripo3D pieces

Use existing approved assets first. When generation is requested and the tool and budget are available, record the exact inputs and outputs. Keep a consistent front, three-quarter, rear and side description, a single scale reference and neutral lighting. Use the creator's chosen image tools for any source art. Keep sensitive references local unless the user explicitly permits upload.

An example brief for an original marsh guardian follows.

> A broad river guardian with long forearms, heavy heels and a forward chin. Stable relaxed A stance, separated fingers with a thumb gap, elbows and knees slightly bent, feet flat and apart. Matte jade skin with pale calluses. Plain fitted under-tunic. Show the complete body including the soles, wrists and back. Even light and a clear outline. Leave helmet, pauldrons, straps, hammer and loose cloth to separate models.

Request the hammer separately, centered on its long axis, with an uninterrupted round handle, distinct grip, ferrule and heavy striking face. For a pauldron specify the concave opening, front and rear lips, fastening points and the gap for upper-arm rotation. Give each piece the same scale cue. A baked weapon, clenched grip with no hole or cloth fused across the legs needs separation or a replacement before animation.

| Part | Preferred owner | Required test |
| --- | --- | --- |
| Skin and close tunic | Deforming body skin | Twist torso, crouch, reach across chest |
| Helm, eye and jaw | Head or separate eye and jaw joints | Look up, bite and recoil without a fixed floating eye |
| Cuirass, buckle and belt | Upper torso and pelvis separately | Compress abdomen, turn 90° and take a high step |
| Shoulder cap and bracer | Clavicle or upper arm with a constrained lift, forearm with twist distribution | Cross-body guard, overhead strike and fall |
| Sword, hammer and scabbard | One active rigid socket each | Transfer owner at draw, check both grip and tip |
| Shield | Grip and forearm support plane | Guard, parry and roll without piercing face or knee |
| Loose skirt, cords and cape | Pinned roots with secondary motion | Reverse, stop, gust, wall, deep crouch and teleport |

## Validate the bind before animation

1. Read the scene hierarchy and skin palette for **each primitive**. Joint indices address the skin's joint array. A global node number is a different index. Match joint and weight sets, vertex counts, index ranges, normalized integer decoding and total weights across all sets. Check finite matrices, singular scale, negative determinant, duplicated names and missing tracks.
2. Check for compressed and sparse accessors. Decode with the same mesh and texture decoders as production. Never interpret compression fallback bytes as real positions. If a tool cannot read a format, report it and use the loaded geometry for the test.
3. Clone skinned actors with a skeleton-aware clone. Each live actor owns its own joints, action time and mutable material parameters. Preserve the original bind matrices when cloning. Verify bone count, order and name-to-path maps. Two names can repeat beneath different parents.
4. In a neutral rest pose update the scene from the top and refresh skeleton matrices. Compare sampled skinned vertices and expected positions in the same space. For three.js the object-space calculation is `bindMatrixInverse × sum(weight × boneWorld × boneInverse) × bindMatrix × restVertex`. Apply the mesh world matrix once to reach world space. Use `mesh.getVertexPosition(i, point)` on the posed skinned mesh and transform it by `matrixWorld`. Account for morph targets and shader-only displacement.
5. Rotate one joint ten degrees. Inspect the moving vertices, stationary neighbor and seam. Repeat in a bent pose. A part that moves twice is probably both skinned and attached to an animated parent. A stationary part may use the template armature. Fix references before editing weights.
6. Test simultaneous idle, attack, freeze and death on separate instances. Have one disappear. Ensure the rest still render after disposal and re-entry.

## Fit instead of guessing transforms

Use a body landmark frame. For a forearm take the wrist-to-elbow direction, project the thumb side perpendicular to it and cross to form a third axis. Require a consistent handedness. When the reference is almost parallel, reuse the previous orthogonal direction. Sample several transverse rings, measure their center and radius by direction, then fit the inner sleeve and bevel the rim. Give plates the needed breathing room through the full sweep. Avoid large uniform scale changes on articulated parents.

For a rigid prop with a measured grip transform relative to the prop root, solve `propWorld = socketWorld × inverse(gripLocal)`. Under an arbitrary parent use `propLocal = inverse(parentWorld) × propWorld`. Read the desired parent after pose evaluation and keep unit or uniform positive scale above a joint. Nonuniform scale can introduce shear that decomposition cannot preserve.

```js
// Three.js. grip is a marker inside prop and socket is the desired frame.
prop.updateWorldMatrix(true, true)
socket.updateWorldMatrix(true, false)
const gripLocal = prop.matrixWorld.clone().invert().multiply(grip.matrixWorld)
socket.add(prop)
const local = gripLocal.invert()
local.decompose(prop.position, prop.quaternion, prop.scale)
prop.updateMatrixWorld(true)
```

This aligns axes as well as position. Put any intended roll in the socket. At draw or sheathe, capture the old world transform on the transition frame, reparent under the next single owner, then blend a short local correction. A second hand follows another measured marker on the object. If it cannot reach, move the clavicle, spine or primary grip within approved limits before stretching an arm.

For a flexible part transfer influence from the closest suitable body triangle in **bind space**. Reject opposite-facing surfaces and triangles across an armpit, between legs or behind a shell. Interpolate each influence by barycentric weight, remap through joint paths, merge duplicates, prune only to the runtime's supported count and renormalize. Inspect a heatmap at every seam and through a deep bend. Paint a fallback explicitly for an unweighted vertex. Preserve rigid trim as its own shell.

## Add material and secondary motion

- Metal reads through reflected values and edge shape. Keep oxidation, dust and cord separate from exposed metal. Leather needs compressed creases near hinges and stretched grain around straps. Give the underside a darker lining. A normal texture is data, while base color is usually sRGB. Match the asset's tangent convention and UV flip.
- Use shallow contact darkening where straps meet skin, small holes at functional pins and stitch spacing consistent with the actor's scale. Put wear on the hammer face, toe, buckle corners and the side that rubs the hip. Recheck the original silhouette without wet specular light.
- Pin cape roots to animated shoulders. Integrate free rows with a bounded fixed step, damped velocity, gravity and local wind. Enforce segment length and bend limits, then resolve torso, thigh, shield and ground contacts. Reapply pins each iteration. Reset both previous and current positions on teleport. Stop increasing stiffness once motion turns into chatter.
- Test the worst combination, such as sprinting downhill in rain with a raised shield. Check back view for the scabbard, side view for wrist penetration, underside for boots and gameplay view for face and weapon. Fix the first bad frame and inspect the transition on either side.
