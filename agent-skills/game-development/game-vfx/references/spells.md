# Six spells with different motion

Use the [motion study](video.md) when the reference comes from video. Read the move's actual startup, travel and lifetime. The numbers below are tunable art directions for an isometric camera. Start in meters, seconds and visible pixels. Tune against a human-height silhouette on the intended display.

## Spring and moving water

**Gather.** Pull half a dozen beads toward the palm on curved paths. Give the leading volume a heavy, asymmetric base. Its specular highlight should remember the sky. Animate one larger clean surface and a few satellites.

**Release.** Detach at the solved socket. Use a ballistic arc for a thrown flask or a shallow directed jet for magic. Stretch along velocity and thin the trail. Fit a taper along samples of the path. Near the head use a broad envelope with a rounded cap. At the tail let a thread pinch off into separate drops. If orientation flips when a trajectory peaks, parallel-transport the previous cross-section.

**Impact.** Compress the head onto the local tangent plane. Raise a broken crown with 5–9 taller fingers, give the fastest droplets outward speed, and start the first ring at contact. Delay the second ring about 80–130 ms. Offset the normal field with the ring. Preserve the receiver's depth and the far shore. Spend contrast on the advancing front, then leave a thin reflective film on the [supported field](surfaces.md). A splash on a vertical face drains downward. A hit in open water yields a dimple, spray and traveling waves instead of a second opaque puddle.

## Lightning and storm armor

Use one bold route. Build 3–5 recursive midpoint subdivisions perpendicular to the chord. Pin both endpoints. Attenuate displacement by roughly 0.5 per level and suppress noise at anchors. Derive the seed from the cast and branch index. At 60 fps hold a shape for a few frames with small interpolation. Per-frame randomization makes distant arcs crawl.

For a strip around world centerline `p`, use `side = normalize(cross(viewDirection, tangent))`. Near parallel, use the last valid side projected perpendicular to the new tangent, or a stable basis axis. Flip the sign to keep it continuous. Taper each fork. A useful close-view start is a 1–2 pixel hot line inside a 4–7 pixel colored shoulder at the delivery resolution. Cap world width and skip far forks before thickening the main bolt.

Flash once at contact, let the narrow line fragment over 60–130 ms, then let a few after-branches escape into metal or water. Keep the charging color different in value from the strike. Where several enemies conduct, draw shared trunks once. Close the gap from the final wet cell to a live foot and map one short arc up the limb. Under a long stun, use a braced pose and sparse joint glints after the discharge. Storm armor follows selected bones, changing links only at marked pulses.

## Frost and shatter

Grow along cold contact from the bottom up. Start with a thin opaque chalky edge, dark translucent centers, trapped bubbles and a bright bevel at the rim. Vary scale and twist per fragment. A faceted wedge needs a base, tilted cap and several irregular side faces. Point one family away from the strike and let shorter splinters bridge the large gaps.

For pressure plates, warp the sampling domain gently before a cell search. Retain the nearest and second-nearest seed distances. Their difference produces a shared seam. A narrow anti-aliased bright line and wider shallow bevel shade both plates. Distort the domain once. Displacing each plate independently makes cracks open through the floor.

Animate the frost front across the accepted area, moving from glossy to rough. Attach shards to major moving limbs only where the pose supports them. Keep head and attack direction readable. When the state breaks, detach the pieces with inherited motion and gravity. A melted piece sinks at the contact edge and leaves wet ground if the reaction table says so.

## Cinder and fire

- Anchor a compact orange mass at the heat source. Keep the hottest area small and nearly cream, with amber edges and red, cooler detached fragments. Preserve an occasional dark gap inside the shape.
- Advect the silhouette with a slow broad field and a faster tearing field. Weight wind and buoyancy toward the top. Keep the root pinned. A moving projectile trails opposite velocity before buoyancy dominates.
- Separate the bright leading impact, a quick outward pressure skirt, slower smoke and dragging embers. Begin smoke behind the front. Extinguish the ground contribution at water contact. Release steam at the overlap.
- Use the same heat curve to drive local light and a restrained distortion mask. Blur or attenuate distortion near depth discontinuities. Shield the HUD. Avoid reading a color target while rendering back into it.

## Venom and plant magic

Venom has dense, sluggish motion. Aim for a thick meniscus, a dark center and tiny bright bubbles around disturbed edges. Let bubbles swell, rupture and disappear locally. Put a small upward bead at each pop. Leave a breathing low boundary on the affected surface. Mark poison status on the target independently of green spider fluid. Change shape or motion if those colors collide.

Vines follow a root-to-tip growth parameter along a cubic curve between the floor and the accepted bind point. Taper the end, place thorns on the outside of bends and reveal small leaves after growth. Keep fingers, weapon and defensive silhouette visible. On release, retract from the tip or split at the tension point. Remove the constraint and its visual owner together.

## Force, wards and silence

Show displaced dust, bending grass, loose fragments and a brief pressure contour in the direction of the actual impulse. When the target braces, compress the wave against the armor and leave the feet planted. A deflection can send sparks sideways. A shove should move the weight before the dust catches up.

For a ward, let contact excite only the portion of the shell near the hit. Compute angular distance from the contact vector and grow a short ring. Keep the rear surface and face dim. A silence cue can collapse around a throat or clasp, interrupt the visible incantation and remove its sustained sound. Test a broken ward and a resisted silence side by side.

## Repair by symptom

| Defect in the clip | First isolation | Likely repair |
| --- | --- | --- |
| Looks like a glowing sticker | Freeze particles and turn the camera | Add thickness, support contact and self-occluding geometry |
| Magic appears to miss | Compare socket, hit proxy, log and first reaction | Fix coordinate space or marker timing |
| Every element reads as an explosion | Play as grayscale silhouettes | Change travel, spread, inertia and residue |
| White screen for a whole attack | Disable bloom, emissive and receiver light in turn | Narrow the core and shorten high-energy time |
| Trail stretches across a teleport | Inspect previous position and activation ID | Break history on discontinuity |
| Wide spell misses a visible enemy | Overlay actual accepted cells and feet | Align the visible boundary with the resolver |
| Ranged attack invisible under rain | Isolate the approach against its busiest background | Give the main body a darker rim and limit competing streaks |
