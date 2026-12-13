---
name: animate-ashwyrm-moves
description: Retarget, bake and audit the 25-action Ashwyrm or Ivory Knight motion library on another HumGen character in Blender. Use for reversed knees, sliding feet, stiff gait, drifting hand contacts, broken seated hips, sleep transitions, root motion, gesture timing and animation errors in a GLB or Three.js character switcher.
---

# Animate Ashwyrm

Preserve the character's identity, approved skeleton, motion sources and names. Fix contacts, weighting and motion in Blender. Let a player load the resulting skeleton, curves, morphs and visibility records.

## Establish the contract

1. Read the accepted donor GLB and each motion's source and credit record. Preserve the exact file, revision, licence notes, duration, root displacement and loop policy for each action. Ashwyrm inherits **the adapted Ivory Knight performances**. The original project's motion credits identify Quaternius, Flare, 0 A.D. and CMU motion data, with the Blender Rokoko retargeter in the earlier pipeline. Recover those records before substituting or sharing a take. A retargeter does not supply a performance.
2. Inspect the target HumGen bind and editable Rigify scene. Compare the neutral pose, arms, knee planes, heels and shoulder landmarks against the approved model. For an unassembled actor, first follow **build-ashwyrm-character**. Use the target's bone lengths, offsets and rest axes. Do not switch the visible model to a convenient reference body.
3. Create an isolated candidate. Record hashes before edits and save reproducible matched poses. Check the [25-take ledger and failure tests](MOVES.md) before making changes. Preserve unaffected clips.

## Build an action

- Sample the donor on a common clock. In Ashwyrm the source frame is 1 + 24t, keys are at 48 Hz and comparison samples are at 144 Hz. Preserve the loop seam when resampling. Keep subframe timing on short motion accents.
- In one orthonormal coordinate system, compute the source joint's world rotation relative to its rest frame, then apply that change to the aligned target rest frame. For column vectors and a source-to-target basis C, use `D = C Rpose Rrestᵀ Cᵀ`. Convert the resulting target rotations to parent space. Reconstruct joint centres from target rest offsets. Flip antipodal quaternions for continuous interpolation. Transfer travel separately.
- Recover a leg bending plane from each captured side and keep it consistent through straight poses. For a planted interval use the moving sole to set the ankle target. Adjust the pelvis and both legs together. Preserve actual takeoff, contact exchange and toe roll. Don't pin an entire foot to a static ankle when its heel is rolling.
- Review the clavicle, shoulder, elbow, wrist and hand as a chain. Preserve the approved hand poses. Use a common animated attachment frame and mesh-specific corrective shapes for props. Test both hands independently against that same frame in the decoded file. Verify the open shape returns on other takes.
- Make deep hip and shoulder changes across a representative set of poses. For the seat and rise use the original pelvis, two hip helpers and a continuous trouser panel. Check the unoccluded surface as well as the dressed character. Bake secondary movement only after body timing is stable. Use **simulate-character-cloth** for wind and draping.
- Verify each action in Blender. Export the selected actor with force-sampled deformation, morph names and per-action metadata. If a dense track needs subframe detail, preserve those channels in the export and confirm the actual decoded sample count.

## Prove the result

Run `python3 scripts/check_moves.py "/path/to/actor.glb" --cloth` with NumPy installed. The input is a full, uncompressed GLB using the exact 25 names and a single skinned character. Omit `--cloth` only for the older library without animated scarf weights. The report checks channels, finite values, key order, unit rotations and six **local** rest boundaries. Translation errors are in millimetres, angles in degrees, and scale and weight errors are dimensionless. A very large rotation step is a review flag. This does not measure skinned foot slide or prove world-space contact.

Perform independent checks on the **dressed surfaces**. Reimport to Blender. Replay a second time in the actual web loader, including the motion between keys. Use the tests in MOVES.md. Compare before and after with identical frames, camera and light. Never describe passing sampled contacts as proof that every frame or every pair is perfect.

In the demo, switch to another character and back. Test normal speed, half speed, pause, scrubbing, a rest entry and both exits. Confirm the export really changed by digest. Deliver the Blender scene, GLB, playable local link, review media and a report of tests and unresolved artifacts.
