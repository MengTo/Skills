# From a Muse Video 2 spell study to a live three.js effect

Use an approved clip as a motion study. If only a description is available, build and test the procedural pass against the description. Distinguish a clip used for design, an extracted texture used in production and a fully procedural implementation. Keep the original, creator, tool, permissions and source of any retained pixels or audio in the asset ledger. Respect the user's generator choices. A skill never grants a service budget or upload permission.

## Direct the study

Choose a single subject and a fixed view. Match the game's elevation, size on screen, floor and light direction. Include a still interval before and after. Prefer one cause and one contact per study. Keep the wrist, receiver and floor visible. Ask for lit evidence on nearby objects if studying light. A second neutral-background study can isolate vapor if that material is licensed and needed.

Adapt this lightning study to the user's tools.

> Locked isometric camera over wet dark stone. A gloved hand enters at lower left. One pale blue filament collects between the fingertips, leaps to an iron spike and divides along a shallow puddle around two boots. A dry seam interrupts the right branch. Keep the spike, both boots and the seam visible. A short white reflection runs across the stone, then fades as three dim branches linger at the soles. Light the mist only near the strike. Hold the empty floor at the end. Fixed exposure and framing, one continuous shot, no typography or cuts.

Reject references where the floor swims, a hand changes shape, two subjects merge, an extra flash implies a second hit or the projectile arrives without traveling. Save useful observations about the silhouette even when the pixels cannot be used.

## Measure before rebuilding

For a local clip, inspect the timestamps. The following commands read metadata and timing only. Choose the path of an authorized clip.

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,avg_frame_rate,time_base,color_space,color_transfer,duration -of json study.mp4
ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time,pkt_duration_time -of csv=p=0 study.mp4 > study-times.csv
```

For a video with variable frame times use presentation timestamps. Mark the last quiet pose, first glow, separation from the socket, fastest travel, first contact, largest silhouette, brightest reflection and last detectable residue. Use a weapon length or projected tile as a ruler. Write all times relative to impact. Measure the luminous core and much larger soft halo separately. Sample again at phone size.

| Landmark in the study | Measurement | Live parameter |
| --- | --- | --- |
| Last attached filament | wrist to source, pixels | socket offset in the current pose |
| Travel path | displacement divided by hand-to-target distance | normalized curve, recomputed for legal aim |
| First flash | event time, area of lit floor | resolved hit and bounded receiver light |
| Broadest spread | width relative to tile, asymmetry | ribbon width, branch count and support mask |
| Decay | time to half visible brightness | independent light, fog and particle envelopes |
| Last residue | contact point and drift | persistent state or purely decorative tail |

For a 30 fps study, a flash beginning on frame 19 and ending just before frame 22 lasts 100 ms. At 60 Hz that spans six presentation intervals. Use elapsed time in the shader. Align the reference's release and contact to the gameplay markers separately. For sample time `s` between motion keys `a,b` with simulation keys `A,B` use `A + (B-A)*(s-a)/(b-a)`. If the source has zero travel, resolve an instantaneous hit and retain only the decay. Treat a change to damage timing as a separate design decision.

## Split by what moves

- **Rigid with a bone.** Source glow, gathered shards and the start of a channeled beam follow a solved socket. Sample again after pose correction.
- **Travels independently.** Give the launched body its own trajectory. Put projectile history in a bounded world-space strip. Preserve its cross-section through camera motion.
- **Constrained to the scene.** Build arcs from actual conductive routes, a ring from the ground normal, splashes from surface height and cracks from the contact tangent plane. Let raised steps hide low branches.
- **Volume.** Give smoke and flame a changing exterior and interior. Orient small wisps to the camera. Anchor denser bases to geometry. Scroll or blend two differently scaled fields at different rates so the profile changes.
- **Lighting.** Tie a brief receiver light to the same event. Place it on the near side of the obstacle. Give the contact the shortest, brightest pulse. Let a smaller tip or ember remain while the floor returns to its previous exposure.
- **Material fragments.** Ice shards tumble and settle. Water stretches until breakup. Embers slow in drag and rise. Body fluid reflects the victim's material even under a blue flash.

If a licensed isolated texture sequence is necessary, use it on small secondary wisps with a measured lifetime. Keep atlas gutters and correct alpha treatment. Black-background footage added as light cannot darken smoke or produce valid occlusion. Inspect on white, black and a lit stone floor. Use explicit alpha for opaque mass. Keep the projectile, damage area and target reaction in the scene. Baking a camera move or a whole fight into a billboard fails when the player turns.

## Check the transfer

Match the original distance for the first pass. Compare paired frames at the landmarks above, then run near, far, reverse, at a wall and on a moving target. Cover the HUD and ask which actor was hit. Mute sound and ask when the attack became dangerous. Toggle the field debug view and check every conducting branch against the affected set. Rotate the camera during the trail. If the silhouette collapses, rebuild the path as world geometry. If the only shared feature is color, return to the measured envelope and motion.

A usable handoff includes the chosen study times, a list of the runtime layers, the triggering input, a clip of the effect against a different backdrop and a note on which assets ship. Avoid publishing the source clip or the game's assets with a workflow unless explicitly requested and cleared.
