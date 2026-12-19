---
name: aaa-realism-persistence
description: Keep improving a playable 3D game or interactive scene until its camera, characters, lighting, weather, water, foliage and motion match a high-fidelity reference in normal play. Use for sustained AAA realism work, repeated visual QA, stubborn mismatches, regressions and resuming a long polish pass.
---

# AAA Realism Persistence

Start by playing the exact moment the user cares about. If the hero disappears behind a troll, reproduce that overlap before polishing the waterfall. Use the intended camera, input, level, hardware tier and time of day. Identify what the user wants preserved. Keep their accepted angle, design and gameplay constraints visible in every comparison.

## Establish the target

- Locate the shipped entry point, asset owner, render passes, quality presets and source of the failure. Find previous attempts and the latest verified capture. Preserve user work, source assets and the strongest working version.
- Describe the target in observable terms. Record screen position, scale, contrast, contact, movement and time. Identify fixed requirements and artistic choices. For a reference still, mark unknown behavior as a hypothesis. Do not claim a pixel match from an unrelated viewpoint.
- Choose one short difficult route. Include approach, interaction, interruption and exit. Repeat with a second camera direction, backdrop or device. Measure the full frame under ordinary controls. Keep a clean control shot to catch collateral damage.
- Define acceptance before making changes. Use [Evidence and recovery](references/review.md) for a brief, graded criteria, test matrix and resumable work record. Use [Alderford field guide](references/world.md) for specific camera, light, material, atmosphere and environment repairs.

## Keep working

1. **Capture.** Save the initial gameplay frame, its neighbors and a normal-speed clip. Match save, camera, illumination, seed, viewport, input sequence and build. Mark where the target diverges. If a capture fails, investigate the capture path and continue independent checks.
2. **Rank.** Choose the failure that most changes what a player sees or can do. Invisible attacks, false contact and missing content take priority. Then fix scale, silhouette, grounding, value structure and temporal stability. Detail follows when those hold.
3. **Predict.** Write one cause, one change and one observation that would disprove it. Temporarily isolate geometry, motion, shadows, shader inputs or postprocessing. Use an exaggerated diagnostic if it makes the cause obvious. Remove it from the shipping view.
4. **Implement.** Change the owning system. Follow it through every renderer, quality level and packaged build that uses it. Keep working controls and saves intact. Keep unrelated changes separate.
5. **Compare.** Replay the same failure and one control. View both at native scale and at the intended viewing size, in motion and paused. Check cost and side effects. Keep an improvement only if the evidence supports it. Repair a regression or roll back only your failed change.
6. **Escalate.** If the same flaw survives two similar adjustments, change the experiment. Inspect actual loaded bytes, world transforms, depth, render order, clocks, collision data and output color. Replace an inadequate representation when authorized. A third increase in particle count cannot reconnect a disconnected puddle.
7. **Continue.** Look for the strongest remaining objection a player would have. Follow a promising, authorized next step immediately. After the first convincing result try to break it from the reverse route, in the worst light, after reload and under load. Carry the fix into the real deliverable and repeat the checks there.

## Stop on evidence

A build finishing, a timer expiring on a tool, a beautiful still, a line count and a self-awarded score are all inadequate completion tests. Finish when each requested outcome is verified, known important regressions are resolved and a fresh attempt to break the result reveals no meaningful repair within scope. If the user changes scope or sets a limit, honor it. If access, safety, consent, an explicit budget or a missing source genuinely blocks a check, preserve the best valid state, finish everything independent and describe the precise missing condition. Never spend money, send a message, publish, overwrite originals or extend permissions solely to keep iterating.

Hand off the playable entry point or build, the strongest matched comparison, the repeatable route, the measured change and any remaining uncertainty. Say which checks used live input, which used a replay, and which could not run. Preserve sufficient evidence to resume without repeating the entire investigation.
