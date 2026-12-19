# Motion and contact

## Retarget while preserving the stance

Measure shoulder width, pelvis-to-floor height, upper and lower limb lengths, heel and toe offset and the local forward axis for each skeleton. Map by function and path. Inspect twist helpers, duplicated end markers and differing joint rolls. Put both rigs in corresponding neutral poses. Apply one unit and facing correction at import. Keep root trajectory, pelvis bounce and equipment scale separate.

Compute each source joint's rotation relative to its rest frame. With local quaternions and a basis `B` that takes **source joint-local coordinates into target joint-local coordinates**, use `delta = inverse(sourceRest) × sourcePose`, then `targetPose = targetRest × B × delta × inverse(B)`. Confirm that rest yields target rest and a test bend goes toward the intended pole. If the parents differ, align the rest frames in world space, reconstruct the desired child world basis and convert it through the current target parent. Normalize quaternions and keep successive signs in the same hemisphere. Never copy raw translations down every joint chain.

Apply gameplay displacement once. For an in-place clip measure travelled distance per full cycle from planted feet or root motion in the source. Advance unwrapped phase by `distanceMoved / distancePerCycle`. Use actual travel after collisions. Blend to a stop or turn when movement stalls. Preserve the loaded foot through a pivot. Mirror contact labels when mirroring a clip.

## Feet that stay planted

1. Tag heel, outer sole, ball and toe vertices per boot in bind space. Keep several samples so a decorative spike does not dictate the floor. Evaluate the skinned vertices after animation. For procedural geometry use real pad markers. Query the walkable support under each sample and log the receiver id, normal and height.
2. Mark stance from the authored stride. Refine the boundaries using low vertical speed, clearance and direction of travel. Use separate entry and exit thresholds. Start near 1–2 cm for entry and 3–5 cm for exit on a human-scale character. Confirm a full stride before adopting values. A toe roll is a new anchor. An airborne foot is free.
3. On entry save the contact in support-local coordinates. Reconstruct that point each tick, including motion of a boat or elevator. Release for an authored lift, lost support, unreachable step or teleport. Weight the solve down over the release arc. Never slide the anchor every frame toward the unchecked animation.
4. Choose a reachable pelvis interval using both legs. For maximum reach `r` and horizontal separation `d` a hip can rise at most `sqrt(r²-d²)` above that ankle, when `d ≤ r`. Account for hip offset from the pelvis. Lower the body smoothly if needed. On stairs keep the loaded foot on one tread. Avoid fitting a diagonal plane across the vertical riser. Raise the swinging toe over the edge first.
5. Solve the two segments. With hip `H`, ankle target `T`, lengths `a,b` and bend marker `P`, normalize `T-H` as `u`. Clamp the distance just inside `[abs(a-b),a+b]`. Project `P-H` perpendicular to `u` as unit vector `v`. For distance `d` the along component is `x=(a²-b²+d²)/(2d)`. The knee is `H+u*x+v*sqrt(max(0,a²-x²))`. Keep the previous pole near singularities. Use a stable anatomical rest axis on the first frame. Report reach error. Correct via the root or stride.
6. Rotate the upper joint in world space toward the solved knee. Update children before solving the lower joint. Convert each world delta through its parent's current rotation. Preserve anatomical twist. Fit the ankle to the local support with bounded pitch and roll. Refresh the mesh and measure **again**. A corrected ankle can push the toe through a step.

## Read weight from the action

Set one clock per action. Map the source's anticipation, release, first contact, follow-through and return onto the gameplay windup, active and recovery intervals. Use piecewise phase mapping. Preserve anticipation in the animation when changing speed. Check marker crossings on an unwrapped interval `previous < marker ≤ now` even if a frame skips the marker entirely. On interruption, discard future events belonging to the old action id. Hit stop pauses the intended clocks together.

A sample hammer study at 60 Hz could plant the lead foot on frame 9, expose the shoulder on 16, commit the hips on 26, contact on 33, compress through 37 and recover by 62. Those frames illustrate order. Read the actual move data. Sweep previous and current handle, edge and tip positions through the target volume, including intermediate rotations for a fast arc. Trigger material noise at contact. The hand must still be gripping the hammer on the rebound.

| Actor | Mechanics to build | Test in a shippable pose |
| --- | --- | --- |
| Small archer | Bow hand stabilizes the riser. Draw hand, string and nock agree until release. Jaw and eye follow the aim. | Fire up a stair, cancel at full draw and verify the arrow leaves once |
| Shielded guard | Foot leads the shield. Forearm braces the back. Impulse travels through shoulder and spine. | Block from both sides and watch for a rim crossing the face |
| Troll | Pelvis settles before the shoulder accelerates. Hammer follows an arc. Free arm counterbalances. Plates separate at elbow. | Slow a missed overhead blow, then stagger the next one before contact |
| Wolf | Opposing diagonal pads in trot, spine flexion in a bound, head stabilized on prey | Turn on a slope, pounce and plant the forepaws before the rear pair |
| Eight-legged spider | Retain independent pad anchors. Alternate L1/R2/L3/R4 with R1/L2/R3/L4, staggering within each group. | Cross a tread diagonally, brake and bite with the rear legs loaded |
| Winged creature | Pair the stronger downstroke with lift and let the distal wing lag the root | Land, freeze aloft and fall without continuing to hover |

For an eight-legged creature, choose pad homes around the body from the actual neutral stance. Predict the next support from translation and yaw. Step the most overextended free leg first. Keep a stable support polygon around the projected body mass in slow motion. Use a curved lift, a short settling phase and different outward poles per leg. Never push the whole body to follow a single lost foothold. For a bite, lower the front, compress the rear, drive the head, contact the fangs and recoil. Keep a few pads planted until the body genuinely launches.

## Inspect and repair

Record id, time, action, normalized phase, body transform, support id, local contact, solved point, clearance, reach error, grip error, trigger time and visible outcome. Report maximum and p95 error **per limb**, separately for load, swing, transitions and recovery. Try a 2 cm slip budget for a 1.86 m actor, then check the pixel size. At 144 px of height a 2 cm slip is about 1.55 px. Choose tighter tolerances for a close grip. Identify the exact failing limb and frame.

Test starts, abrupt stops, reversals, diagonal movement, pivots, stair edges, low ceilings, a moving floor, held guard, missed blows, parry, stagger, freeze, death, respawn and a second actor. Repeat at 30, 60 and 120 Hz plus a long frame. Include a light and heavy loadout. Inspect full-body and contact crops with wire and marker overlays disabled for the final pass. Verify all attachments in the built game after a cold start.
