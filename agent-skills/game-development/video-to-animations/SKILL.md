---
name: video-to-animations
description: Translate motion from a reference clip such as Muse Video 2 into a playable skeletal animation with timed contacts, follow-through, weapon sockets and trails. Use when rebuilding motion on a Three.js rig, retiming a combat clip to a game clock or diagnosing drift between a pose and a hit.
---

# Video to Animations

Find the instant the game has promised the player. In Rain Hollow the Keywarden's hook needs to arrive 1.21 seconds into the attack. I liked the longer windup in a Muse Video 2 study, so I kept the shoulder motion and rebuilt its timing around that instant.

![Five poses from the practice rig and eight landmarks on the source and game clocks](assets/retiming.svg)

## Make a motion sheet

Get the reference, the gameplay view and the target rig. Establish the actor's forward axis, scale, dominant side, equipment, ground contacts and the gameplay times for aim lock, release, impact and recovery. If the user has only supplied a still, label any new timing as authored. Generate a new study only when that is in scope.

From this folder, use Node.js 18+ with FFmpeg and FFprobe on a short local clip. Choose a new output directory each time.

```sh
node scripts/study.mjs move.mp4 first-pass
node scripts/study.mjs move.mp4 detail 0,12,18,20,22,24
```

Open `index.html` in the resulting folder. Use `frames.json` for the selected frame indices and presentation timestamps. The second command is an example for a clip with at least 25 frames. Pick frames on both sides of each change of direction. Keep a column for what you observed and another for what you inferred. A hand covering a weapon hides the grip angle.

## Rebuild it on the rig

1. **Read the source.** Follow planted feet, hips, shoulder, elbow, hand and weapon tip in order. Identify what leads and what lags. Check a stationary landmark for camera drift. Discard extra cuts, changing anatomy, duplicated weapons and invented contacts.
2. **Mark two clocks.** Pair each useful source time with a game time. Lock damaging and release beats first. Spend the remaining time on anticipation and recovery. If an authored clip already exists, map simulation time to its contact marker and layer corrections onto that pose.
3. **Author the missing depth.** Use the rest skeleton to establish local rotation axes. Start with body weight and the weapon silhouette. Keep feet on the game's ground solver, solve the grip from the posed hand and check reach from a second view. Preserve locomotion under mobile casts.
4. **Sample deterministically.** Drive the rig from elapsed action time, including a held impact or a backward seek. Rebuild from the base pose on every sample. Refresh world matrices before reading sockets. Store any history per actor. Reset it on teleports, cancellation and clip changes.
5. **Follow the result.** Derive moving geometry, light, trails and sound from the actual socket and collision endpoint. Preserve the player's input window. During a miss or parry, branch the recovery without applying the original contact a second time.

Read [The Keywarden and Fan of Knives](references/rain-hollow.md) for the two motion studies, the Three.js adapter, joint corrections, chain slack, release timing and impact tests.

## Try the example

```sh
node scripts/inspect.mjs
node --test scripts/retime.test.mjs
node scripts/check-rig.mjs /path/to/three.module.js
```

The last command takes a local Three.js ES module. Omit the path if the package `three` resolves from the script. The [practice rig](scripts/hook.mjs) includes hand-authored local rotations. The [retimer](scripts/retime.mjs) converts those keys into quaternion tracks. A contact sheet provides observations. The artist or agent supplies the poses.

Hand off the beat table, playable clip or procedural layer, setup instructions and matching frames. Compare the original move and revision against the same input trace. Test idle, moving, interrupted, blocked, frozen, reduced motion and two simultaneous actors. Call out any untested rig, platform or missing reference.
