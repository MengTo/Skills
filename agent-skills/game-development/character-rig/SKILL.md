---
name: character-rig
description: Assemble, repair and validate multipart Tripo3D, glTF or GLB game characters in three.js. Use for skin weights, retargeting, feet that skate, drifting armor, two-hand weapons, cloth, animal gait, spider feet, boss attacks and animation events in playable combat.
---

# Character Rig

Start at the distance a player sees the character. Watch one full stride, a turn, an interruptible attack and a fall. Freeze at first contact. Mark which foot carries the load, which hand owns the weapon, where the strike actually lands and which piece of gear breaks the silhouette. Record the matching failed input before changing the rig.

## Find the actor that ships

1. Trace the spawn id through the roster, loader, skeleton clone, runtime fittings, mixer, procedural pose, shadows and draw. Verify the file that loaded by name, size and version. A monster called a goblin in feedback might be the large hammer carrier in a cave. Compare the screenshot, weapon, silhouette and encounter before choosing the model.
2. Open a working copy of the source. Inventory body regions, bones, skins, materials, clips, sockets, rigid pieces, simulated parts and any gear baked into the base. Record units, axes, rest facing, height from sole to crown, neutral elbow and knee bends, sole thickness, grip diameter and root owner. Preserve the original and record permissions. Avoid rebuilding approved faces, clothing or proportions without cause.
3. Use [Multipart assembly](references/assembly.md) for a Tripo3D brief, rest and bind checks, skin transfer, socket math, fitted armor, weapons and cloth. Use [Movement and contacts](references/motion.md) for retargeting, foot locks, two-bone IK, creature gaits, attack events and validation. Work through the relevant parts in the actual renderer.
4. Fix the foundation before compensating higher up. A wrong bind produces a bad rest pose. A wrong rest basis produces a twisting elbow. A wrong root speed produces a sliding sole. Fixing any of these with a longer cape only hides it in one view.

## Use one pose pipeline

Evaluate the same pipeline in the game and any inspector. Restore the uncorrected animated pose every tick, including unkeyed bones. Advance movement and the action clock once. Blend base and action tracks, update world matrices, place the pelvis, solve load-bearing feet and update descendants. Solve torso, weapon hand and supporting hand in that order. Then update attachments, cloth, shadows and final markers. Sample the deformed surface after the corrections. Use those markers for contacts, trails, dust and sound.

| Symptom in motion | First discriminating test | Repair to try |
| --- | --- | --- |
| Whole mesh explodes at spawn | Compare rest vertices with skinning enabled and disabled in the same coordinates | Check joint order, inverse binds, units and the armature parent |
| Chest plate floats on a turn | Lock the spine and rotate only the shoulder | Split the shoulder cap, refit it and add a flexible underlayer |
| Sword crosses the palm | Show palm, handle and tip axes together through guard and strike | Match grip frames including roll, then solve the second hand |
| Toes sink only on stairs | Draw heel, ball and tip support hits separately | Pick the load-bearing tread and limit ankle tilt |
| Spider drags all eight feet | Trace each pad in support coordinates for two strides | Stagger diagonal groups and retain plant anchors through body travel |
| Big enemy hits before the club arrives | Overlay tip sweep, hit volume and damage tick on adjacent frames | Map the animation contact to the gameplay phase and sweep between samples |
| A second enemy freezes with the first | Spawn two clones with different clip phases and status | Isolate skeletons, mixers and mutable uniforms while sharing immutable buffers |

## Keep solving until motion carries the weight

Build a small deterministic preview for the **same** production rig, gear and materials. Include orbit, side, back, a low foot camera, ordinary game framing, speed, phase and named actions. Compare a neutral pose, the widest silhouette, compression, extension, contact, recovery and transition to rest. Recheck in the real level under the harshest approved light.

If an improvement only works in front view, inspect the failure from the side and fix the pivot, weight or collision surface. If two adjustment passes miss the same goal, isolate one joint, one clip and one dependency. Repair the source or change the method. A delayed texture load, skipped clip, substituted model or hidden limb invalidates the affected comparison.

Deliver the working game integration, a list of parts and their owners, a reproducible motion check and matched clips at game distance. State which files actually changed, which parts remain source geometry, which are procedural and which actions have been observed. Keep a remaining flaw visible in the report until a replay shows it fixed.
