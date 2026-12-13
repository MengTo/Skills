# The 25 movements

Each phrase in the first column is an exact action name. Retain capitalization and spaces. The action clock starts at Blender frame 1. Check the left and right profiles as well as the front, back and three-quarter views.

| Take | Review cue |
| --- | --- |
| Relaxed Idle | Keep the boots quiet while breath moves the chest, shoulders, hair and scarf. Inspect the cycle seam. |
| Idle | Check the glove nearest the sash, including maximum wind. Keep a distinct posture from the relaxed take. |
| Body Rig Study | Use neutral alignment to reveal length changes, shared weights and attachment offsets. |
| Hair Turn | Inspect the temples, ears, neck and folded edge of the scarf through both reversals. |
| Walk | Check heel, full support, heel lift and toe release. Reconstruct in-place travel before measuring slide. |
| Walking | Keep this alternative cadence. Check shoulder counter-rotation and the far foot through the passing pose. |
| Walk Forward | Preserve root translation. Compare the measured end displacement with the recorded displacement before wrapping. |
| Running | Preserve the flight phase. Inspect both knee directions, boot recovery, cloth clearance and the loop. |
| Strafe left | The loaded leg and pelvis must agree on lateral direction. Check knee and ankle alignment at weight exchange. |
| Strafe right | Inspect the other support leg and asymmetrical wardrobe. Do not mirror the entire rig. |
| Walk backward | Preserve the captured reversal of foot roll. Shift weight over the support leg and check the chest counter-motion. |
| One-handed strike | Inspect silhouette, timing and hand-to-prop stability in Blender. Watch the free arm, cuff and shoulder plate on the return. |
| Two-handed strike | Compare the two hand frames with the common animated prop at every key and between keys. Watch for wrist flips, contact loss and pinching leather. |
| Staff cast | The Ashwyrm costume uses an empty-hand gesture. Check the off-hand silhouette, forearm twist and both elbows. Preserve the donor's accessory policy on other characters. |
| Jab | Use a separate closed-glove corrective on both sides. Check the hand shape at the start, peak and return, then verify the relaxed hand in another action. |
| Hit Reaction | Preserve the short accent, delayed return and a stable support plane. Check the first frames against the near shin. |
| Jump | Mark compression, takeoff, true flight, first landing contact and settling. Check the sash against the forearm on landing. |
| Dodge back | Distinguish the short airborne interval from the two landings. Measure the sole path across the staggered contacts. |
| Dodge roll | Inspect hand, shoulder and floor support. Check the inside of the armhole from below and the sash beneath the rolling body. |
| Sit down | Shift support to a palm and seat. Inspect the front folds as the thigh rises, then inspect the inseam with the sash hidden. |
| Sitting | Keep the loaded boot, seat and palm quiet. Inspect wrist-to-thigh clearance and the loop with the camera low. |
| Stand from sitting | Check pelvis travel and a bent supporting knee before full extension. Follow the loaded left boot at frames 47.5–75.5 in the reference timing. |
| Lie down | Let the heel roll and preserve the captured spine arc. Settle the cloth and hair into the sleeping loop. |
| Sleeping | Check the side view at floor height. Ground the resting fabric and retain breathing without rhythmic sliding. |
| Get up | Check the handoff from cloth to palm and boots. Inspect around frame 46, both heels at the end and the final ankle speed. |

## Practical regression tests

1. **Loaded steps.** Reconstruct virtual travel for in-place clips. For each adjacent pair, find the same sole vertex with the lowest mean height. Accumulate its horizontal displacement in the travel frame. Reselect the material point at the next step. Measure the diameter of the resulting cumulative path for each loaded interval. Record minimum and maximum support height separately. Inspect questionable heel-to-toe switches visually.
2. **Rest handoffs.** Test Sit down → Sitting → Sitting → Stand from sitting and Lie down → Sleeping → Sleeping → Get up. Compare the last key of each source with the first of its destination. Sample the exit from several phases of the breathing loop with the actual crossfade enabled. Check contact surfaces, root, elbows, hair, accessory switches and scarf controls. Measure both boots at the standing cut to detect a hovering second heel.
3. **Arm and glove.** For contact takes compute the animated offset `inverse(propWorld) × handWorld`. Compare the anchor point and orientation to the approved frame. Include skinned fingertips, thumb and palm to catch a correct joint over a folded mesh. On the Ashwyrm two-hand take, eight arm rotations retain twelve substeps per 48 Hz interval. Inspect interpolated motion in the packed player as well as the source.
4. **Trouser panel.** Keep a consistent welded set of rest edges around the hip crease. Exclude very short edges dominated by quantization. Measure absolute fractional length change, its high percentile, separated surface crossings and gaps between coincident chart vertices. Use the same edge IDs and poses for the before and after. A smaller average does not excuse a visible split.
5. **Playback.** In the reference set the repeating clips are the four neutral studies, seven travel clips and two holds. The two roll and back dodge actions and four rest transitions have explicit one-shot records. Preserve the remaining playback metadata. Keep the original wearable switches. Fourteen takes show Cinder, eleven show Ember and eleven have no hand prop.
6. **Rebuild.** In the character project, inspect `performance.py`, `retarget.py`, `grip_bake.py`, `settlement.py`, `foothold.py`, `recline.py` and `panel.py`. The contact and export audits include `stance.py`, `transfer_check.py`, `panel_check.py`, `intersections.py`, `roundtrip.py` and `runtime-check.mjs`. Preserve the older donor as a reference. A change to the body invalidates the dependent cloth bake and viewer proof.

## Reference provenance

Carry forward each original motion's credit record. The project's movement ledger names the Quaternius Universal Animation Library, Clint Bellanger’s Flare heroine, Wildfire Games’ 0 A.D. animation, the Carnegie Mellon Graphics Lab Motion Capture Database and the Bruce Hahne BVH conversions. Keep the corresponding attribution and revision with each adapted take. This skill contains no motion data, character meshes or licensed add-on binaries.
