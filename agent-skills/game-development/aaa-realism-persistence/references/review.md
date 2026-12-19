# Matched evidence and recovery

## Write the test before the repair

Save one small local record beside the captures. Use relative paths, a build id and a named scene. Never include credentials, unrelated tabs, private conversations or a user's full save when a minimal test state will do.

```text
Goal          Read the troll's windup and the hero's stance on the bridge.
Preserve      Camera elevation, zoom, manual orbit, attack window, rain.
Reproduce     Bellwater, east approach. Walk to the end of the plank and hold guard.
Baseline      Build, seed, loadout, clock, input times, resolution, pixel ratio, quality.
Target        Both silhouettes readable before impact. No highlight in clear space.
Control       Same actors side by side, then walk away and return.
Measure       First readable tell, duration hidden, HUD overlap, frame times.
Evidence      Reference, before, candidate and control paths with timestamps.
Decision      Keep, revise or revert. Give the observation that decided it.
Next          Highest unresolved issue, evidence needed and exact replay command.
```

For a requested reference match, map landmarks before tuning. Choose three stable anchors across foreground, subject and background. Record distances as fractions of the viewport and ratios relative to a known object. A horizontal mismatch that grows with depth suggests a lens or viewpoint difference. A constant shift suggests framing. Correct camera and scale before judging material response. Keep a separate view for intentional redesigns.

## Capture the failure, the recovery and a control

- **Before and after.** Use the same path, light, seed, clock, resolution and HUD. Keep the original files. Compare the raw frame first, then a 1:1 crop at the relevant location. Label any resampling, changes in staging or diagnostic visibility.
- **In motion.** Watch at normal speed without overlays. Loop a short range including entry and exit. Step one frame either side of the first visible defect. Watch the distant environment as well as the hero. Check at a second refresh rate. Align by simulation event and time when comparing recordings with different rates.
- **With controls.** Repeat with normal input in the packaged deliverable. Verify collision, click targeting, depth, shadows, resource use, audio, save and load. A scripted take cannot establish that a player has control. A screenshot cannot prove the sound or motion.
- **Under stress.** Capture first use, warm play and a crowded moment separately. Include simultaneous effects, a transition, resize and returning to a previously visited location. Measure any leak after resources have had time to drain. Include original hardware, renderer and display settings.
- **Matched failure.** Change exactly one assumption for a disconfirming test. Turn off bloom to see if the target shape is real. Freeze wind to isolate foliage shimmer. Move the enemy clear to test whether a player outline disappears. Mute the game to test the warning shape.

## Grade only what is observable

Use a row per criterion. Include the frame or time, observation and next action. An unknown stays unverified. Score only if useful. A high average cannot cancel a hard failure.

| Grade | Meaning in a playable review |
| --- | --- |
| 0–2 | Missing, broken, or unrelated to the requested behavior |
| 3–4 | Recognizable in isolation, fails ordinary movement or lighting |
| 5–6 | Works on the main path, obvious mismatch during normal use |
| 7–8 | Convincing at speed, a reproducible flaw remains in a supported case |
| 9 | Meets the stated target in matched normal, reverse and stress tests |
| 10 | Meets every defined observation, including the strongest independent challenge tested, within the declared scope |

Review composition and threat visibility, scale and anatomy, weight and contact, movement and transitions, material and light, weather and water, environmental detail, combat feedback, sound, HUD, performance and build parity where relevant. Require a result for every explicit user request. Write down why each omitted row is out of scope.

Hard failures include a missing requested asset, an unseen required cue, clips that hide a known problem, a reproducible crash, control loss, invalid measurement, broken save or performance below the agreed floor. Resolve the failure before accepting the candidate. If the source, platform or access is truly unavailable, state what remains unverified. Never use a score to present a missing test as passed.

## Decide by measurements

For a sequence of frame durations sorted from smallest to largest, use nearest-rank p95 at zero-based index `ceil(0.95*n)-1`. Report p50, p95, maximum, sample count and the fraction over budget. Capture consecutive frames across the same route. Include the slow frames. At 60 Hz the nominal frame is 16.67 ms, at 30 Hz it is 33.33 ms. A 60 fps export can come from a renderer that took seconds per frame. Measure actual frame pacing separately.

Compare the baseline and candidate on identical hardware. Alternate order and repeat if thermal drift or background activity dominates. Use pass timings, memory, draw count and overdraw experiments to explain the result. Reduce the cost of the identified layer. Protect control sampling, collision, telegraphs and primary contacts when lowering quality. Verify reduced motion and effects independently.

## Keep the best state and resume safely

Keep a checkpoint at each accepted change. Store the relevant diff, local asset version, output path, validation command, measured outcome, remaining defect and next hypothesis. Record long-running job ids and where their output lands. Check whether a job already completed before launching another. Inspect its actual artifacts and exit status. Leave unrelated processes and user edits alone.

After interruption, reload the brief and latest accepted checkpoint. Verify the working files still match it. Reproduce the last defect or rerun the failed measurement before making another change. If the current state has advanced, retain newer valid work and adapt. If a tool fails, identify the dependency, test a smaller case and use a permitted alternate method that preserves the goal. Report a missing capability honestly. Do not silently substitute stills for gameplay, a different character for a missing model or a rendered film for an interactive build.

At handoff, open the final file or URL from a cold start. Repeat the hardest saved input, review the beginning and end of every cut and verify audio is present where intended. Include one concise factual summary with links to the actual deliverable and strongest proof. Keep notes on unfinished checks separate from verified results.
