---
name: build-ashwyrm-character
description: Build or repair an Ashwyrm-style modular fantasy character from approved art, separate Tripo meshes and a HumGen or Rigify bind. Use for Ashwyrm, Ivory Knight II, a new cast member sharing the same skeleton and movement library, or a character with broken shoulders, proportions, attachment seams or missing original parts.
---

# Build the Ashwyrm character

Keep the approved portrait, costume and silhouette. The full figure establishes the measurements. Each visible piece must be traceable to its own master. Work in a copy until the assembled model has passed both Blender and export checks.

## Find the starting point

- For a change to an existing character, inventory the current Blender scenes, GLBs, motion sources, registration figure, part masters, texture hashes and demo. Read the project build notes and movement credits. Start from the most recent accepted version. Keep a path back to that version.
- For a new character, first agree on the design. Show distinct candidates only if a design is still open. Freeze one full-body reference before generating angles. Keep an approved likeness when replacing the costume.
- Reuse existing paid assets and valid cached views. Before new paid jobs, confirm the specified provider, privacy setting, count, quote and authorized spend. Separate per-part generation from the cost of the fitting figure. Record which settings the service actually returned.

## Make the sheet and the parts

1. Establish height, eye line, neutral palms, shoulder angle, heel position and the character's left and right. Use a relaxed A-pose with gaps at the wrists and thighs. Hold lens, light, expression, stance and scale fixed. Render front, both profiles and back as **individual** images. Add diagonal, top or underside views where the construction is unclear.
2. Derive the head without hair, hair alone and separate pieces in the same orientation. Match overlap boundaries on adjacent cuts. Distinguish each asymmetrical part from one that can safely be mirrored. Keep the unobstructed originals in addition to the assembled reference sheet.
3. Follow [the part map and fitting sequence](FIT.md). Ashwyrm used one private H3.5 job per master with a five-million-triangle target and Detailed 4K maps. Inspect actual dimensions, material maps, handedness, reversed faces, duplicate faces on the back of the head, holes and fused areas before accepting each master. A target is not an observed result.
4. Record input hashes, mesh identity, material image hashes and the resulting triangle counts. Save each original unchanged. Make UV-aware working meshes separately. Preserve hard edges and both sides of UV seams. Allocate more triangles to faces, fingertips, thin folds and curved silhouettes. Compare the simplification at the closest intended camera.

## Fit and bind in Blender

Use the native character bind in metres. Fit the feet, pelvis, rib cage and eyes before the smaller parts. Inspect a transparent overlay at front, side, back and three-quarter views in Blender. Register each part once and apply its transform before binding. Keep the high-resolution portrait separate. Preserve real limb lengths. Reposition the pivot or redistribute weights if a contact misses.

Use one deform skeleton shared by the modules. Preserve the source joint rest axes, parent space and inverse bind matrices. Attach editable Rigify controls separately. Keep the fitted neutral state unchanged with the override off. Check shoulder elevation, arm crossing, deep hip flexion, high knee lift, finger closure and ankle roll before approving the fit.

For animation, follow **animate-ashwyrm-moves**. Use **simulate-character-cloth** for the free scarf and sash. Resolve fit and timing in Blender before making a runtime build.

## Deliver and verify

- Save the packed action scene and a separate editable posing copy. Open both in a fresh background process. Activate a real control on each side, verify its intended part follows, then check the neutral return. Leave the pose copy in a reproducible neutral state.
- Select only the visible meshes and the deformation rig for the GLB. Exclude the registration model, internal fitting body, diagnostic markers, cameras, lights and control shapes. Review the actual exported action list. Validate with a glTF validator and reimport into an empty Blender scene.
- From this skill directory run `python3 scripts/audit_parts.py "/path/to/full.glb" --ashwyrm` for the exact Ashwyrm profile. Omit the flag for another single-skin modular character. Use the uncompressed Blender export with embedded PNG or JPEG maps. This checks the active scene, node membership, referenced image headers and reported geometry counts. Verify source hashes separately against the originals. Metadata alone cannot prove a mesh came from a given asset.
- Compare deformed vertices and local frames in the reimport against Blender at neutral, maximum leverage, landing and handoffs. Compare triangle winding, UVs, joint indices, weights, tangents, animation times and morph targets after web compression. Test the actual character picker, action selection, camera, scrub, pause, wind and return to a previous character. Confirm that the intended GLB was served.
- Review matched before and after images with identical pose, lens and lighting. Inspect 480p at 24 fps during iteration. For this workflow, render final review films at native 3840 × 2160, check decoded frames, and give working links with scope and remaining defects. Keep originals and rollback files until cleanup is approved.
