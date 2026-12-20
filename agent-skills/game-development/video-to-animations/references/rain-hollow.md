# From Muse Video 2 to a playable attack

I wanted the Keywarden's chain to feel like iron. It already reached the right player at the right time. What was missing was the work his body had to do before the throw, and the moment the heavy end travelled past his hand on the way back.

## Start with a shot you can compare

I used gameplay frames from Rain Hollow as the starting images for two Muse Video 2 studies. Each clip was five seconds, 1280 × 720 at 24 fps. That's 120 frames, numbered 0 to 119. The last frame starts at about 4.958 s. The game footage runs at 60 fps.

I asked for a fixed isometric view and one continuous action in slow motion. Here are two short briefs you can adapt.

> Keep the camera and floor still. The large fighter plants both feet. Keep the cleaver in the far hand. The near elbow rises first. A heavy hook swings out, circles behind the shoulder and trails the arm as it comes forward. Show the moment the chain tightens, the dodge, then the iron swinging past the returning hand. Keep the links attached throughout.

> The Rogue braces the lead foot, coils the torso and throws across the body. Follow the shoulder, then the elbow and the wrist. Seven steel knives leave the same hand in sequence. Keep a short tapered glint on each rotating blade. Show the thrower's free hand settling after release.

The second brief gave me a useful torso turn and wrist flick. A generated frame can merge two knives into a single streak. I took the movement from the study and set the exact blade count, landing positions and damage in the game.

## Read the throw three ways

**Watch it at normal speed.** Can you tell which hand is dangerous? **Step through it.** Mark the wrist high point, reversal, taut chain, near miss and overshoot. **Hide the effect.** The boss's stance should still tell you where the attack is headed.

The table below is the teaching edit in [hook.mjs](../scripts/hook.mjs). The frames are observations from the hook study. I chose the game times to teach the transfer. In the live game the rig has its own authored animation clip and a separate simulation clock.

| Pose | Study frame | Study seconds | Practice rig seconds | What to preserve |
| --- | ---: | ---: | ---: | --- |
| Rest | 0 | 0 | 0 | Weight already over the planted feet |
| Load | 24 | 1.000 | 0.38 | Wrist going out as the hook lags |
| Crest | 42 | 1.750 | 0.77 | Clear space above and behind the shoulder |
| Release | 51 | 2.125 | 0.98 | Torso unwinds and the elbow leads |
| Contact cue | 60 | 2.500 | 1.21 | Full reach on the gameplay beat, even on a dodge |
| Slack | 73 | 3.042 | 1.53 | The head drops below the hand |
| Recoil | 94 | 3.917 | 2.26 | Iron overtravels the wrist |
| Settle | 119 | 4.958 | 2.98 | Clean blend to the next stance |

A single speed change that fits the five seconds into 2.98 seconds puts the midpoint at 1.49 s. That's 0.28 s late, almost 17 game frames. Anchor the middle of the throw separately.

### What shipped in Rain Hollow

The existing chain clip lasts about 3.333 seconds and its authored contact is at 1.5 seconds. The simulation spends 0.98 seconds in windup and another 0.23 seconds getting to impact. The first part of the pose reaches 71% of the authored contact time at the end of the windup, or 1.065 seconds into the clip. The forward motion uses the remaining 0.435 seconds of clip time over 0.23 seconds of play.

Here is the reasoning behind the curves. For normalized preparation `u`, an early lead such as `u + 0.102 sin(πu)` gives the shoulders more time to travel. For the forward drive, `u(0.67 + 0.33u)` accelerates into the target. Both preserve 0 and 1. A parry can hold the contact pose, and the remaining clip can play across the rest of the swing and recovery.

I applied additional windup, drive and retrieval through the spine, neck, upper arm and forearm. The added rotation falls away at impact so the original socket still lands where I measured it. A counter-turn keeps the head and opposite cleaver steady. On a short throw, reduce the shoulder drive with the available reach.

## Make an editable Three.js clip

The example takes named landmarks and artist-authored XYZ offsets in **local radians**. It converts each offset to a quaternion relative to the bone's rest orientation. Adjacent keys take the short rotation path. Add intermediate keys for a large windmill motion or the short path will skip its arc. A monotone interpolation maps the two clocks, then spherical interpolation blends the nearby poses. Exact beat times are included alongside the uniform samples.

Run this with your own Three.js import and paths relative to the skill folder.

```js
import * as THREE from 'three';
import { practiceRig } from './scripts/hook.mjs';

const demo = practiceRig(THREE);
const hand = demo.pose(1.21);
console.log(demo.clip.name, demo.clip.duration, hand.toArray());
const serialized = THREE.AnimationClip.toJSON(demo.clip);
demo.dispose();
```

For a different rig, replace the three bone names and offsets in the beat table. Sample the rest pose once before playback. Call `makeClip(THREE, actorRoot, beats)`. The example expects simple, unique bone names. Bind namespaced skeletons through an explicit track map before using it. Confirm the local axes by rotating a single joint five degrees, then undo the test. Freeze the mixer at a known time and update the world matrices before fetching the grip.

Use a separate skeleton and mixer per actor. Geometry and an immutable clip can be shared. When adding an offset to an existing attack, start each update from its sampled pose. Multiplying last frame's offset back into the bone makes the motion drift. For a world-space correction `D` and parent world rotation `P`, the local correction is `inverse(P) × D × P`. Apply it before the existing local orientation. For offsets authored in bone space, multiply after that orientation.

### Give the chain weight

- **Work in one coordinate system.** Read the fitted grip and express the target and floor in the same space. The game samples a finger joint after correcting the pose and applies the same vertical offset as the body.
- **Keep the ends pinned.** For chain fraction `s`, use the line from hand to barb and subtract `4s(1−s) × sag` from height. The endpoints stay put. Increase sag while the head trails. Ease it out near full extension. Use a stable sideways vector through the vertical arc to avoid a half-turn flip.
- **Distinguish free and caught.** The in-game prop stays extended through the initial hit. A full-length miss can start skidding 0.18 s after impact, beyond the 0.14 s damage window. A wall or shield keeps the head up and short. Measure the entire turned fitting against cover.
- **Bound the work.** I used one reusable geometry for the hook and up to 41 links. Update the occupied range. Preserve a separate snapshot for each frozen actor and release the extra geometry on exit.

In the original rig checks, the hand passed above the silhouette before the hook. The tip travelled more than 3.3 m sideways and passed more than a metre behind the returning hand. Those values belong to a large boss. For a different character, measure in shoulder widths and check the screen silhouette at gameplay zoom.

## Fan of Knives

The Rogue needed a fast cast that still worked at a sprint. I kept the gait under an upper-body pose. The glove opens across the ribs. The shoulder starts turning before the forearm reaches out, then the wrist turns and the coat catches up.

| Setting in the game | Value |
| --- | ---: |
| Prepare before first release | 0.20 s |
| Blades | 7 |
| Time between releases | 1/60 s |
| First to last release | 0.10 s |
| Flight at full range | 0.26 s |
| Recovery parameter | 0.39 s |
| Extra wake after contact | 0.115 s |

For blade `i`, use `i / 60 + 0.26 × distance / range` for the arrival relative to first release. A later blade travelling a shorter distance can get there first. Keep the earliest arrival per piece of cover and one damage entry per eligible actor. Recheck a live target and line of sight at arrival. A visual streak may fade after contact. It has no second damage event.

Set the knife tip at the mesh origin. [bladeAt](../scripts/retime.mjs) returns a position and normalized tangent. Align the long axis to that tangent and roll around it to catch the light. Sample the pommel in world space each update and connect a short history with a bright spine and dimmer tapered edges. Cap the visible tail at the distance already travelled so the first frame never draws through the caster. Freeze emission when the point lands. Reduce decorative roll, flashes and trail width for reduced motion while preserving arrival time.

## Verify the transfer

1. Keep a control take with the original timing. Compare first reveal, release, contact, maximum extension and recovery using the same camera, weapon and target distance.
2. Scrub backward through the same times. The grip must return to the same coordinates. The [rig check](../scripts/check-rig.mjs) samples the practice rig twice and keeps a second actor frozen.
3. Test a door, fast lateral escape, running throw, two actors, a parry and a cancelled action. Inspect the first point of contact at a second viewing angle. Compare the damage log with any particles hidden.
4. Record what you measured and what you authored. Keep the source footage, selected frames and prompt notes with the study. Ship the playable tracks, procedural corrections and effect geometry.
