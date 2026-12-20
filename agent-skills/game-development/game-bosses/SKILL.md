---
name: game-bosses
description: Design, implement or debug a playable boss fight with readable tells, committed attacks, phase changes, counterplay and persistent rewards. Use for a new guardian, a boss that feels unfair, a move that hits through cover or a multi-part creature whose attacks miss their animation cues.
---

# Game Bosses

Start with the player's answer. For the Keywarden in Rain Hollow I wanted you to see a chain wind up, step out of its path and get to his exposed side while he hauled it back. That sentence tells you what the room, rig and combat clock need to do.

![One chain attack tested against five player responses](assets/answers.svg)

## Build one attack you can beat

1. **Find the authority.** Locate the current AI decision, fixed update, collision queries, pose sampler, combat events and save record. Run an existing fight first. Record the target, distance, frame of commitment, first damaging tick and first safe punish. Preserve working timings when the request is visual.
2. **Choose the room with the attack in mind.** Project the boss's reach onto the floor. Fit its body, the backswing, two escape routes and a path for the player to close distance. Stand at the door and at the near wall with the live camera. Keep the attacking hand and the safe lane in view.
3. **Commit before contact.** Write one row per move with its range, aim cutoff, active interval, physical source, possible defenses, recovery and next legal moves. A queued phase change waits for a decision boundary. Give each follow-up its own strike ID and time measured from a common origin.
4. **Resolve the strike once.** Cache the locked bearing and target ID. Clip reach against the scene at weapon height. Sweep the moving volume over each active step. A geometric miss can connect later in the window. Consume a valid overlap once, including a block or invulnerable roll. Route damage, pull, hit stop, sound, shake and damage numbers from the resolved event.
5. **Pose the outcome.** Sample the stance, apply shoulder and grip corrections, refresh transforms, then attach the weapon. Pass the clipped reach to the pose and the danger indicator. Give a miss, shield contact and a wall stop different returns. Cancel temporary geometry on stagger, death or unload. Keep separate pose state for simultaneous instances.
6. **Add the second decision.** Change the player's answer in phase two. Try a delayed second cut after a familiar lift, a stationary web under an early aim point, or a volley from individually blockable mouths. Keep a punish window. Stagger escorts so a gap in the boss's pattern remains playable.
7. **Finish the room.** Persist the defeat ID and payout together. Retire hazards by owner. Let a dissolving spirit linger visually after disabling its attacks and targeting. Reopen the save and revisit the room.

Read [How I built the four guardians](references/rain-hollow.md) for the hook timing, Queen's web, Hart's charge, three-jaw volley and placement rules. Use the rigging notes there when a good-looking attack feels late or detached.

## Try the reference fight

Run from this folder with Node.js 18 or newer. No install or renderer is required.

```sh
node scripts/inspect.mjs
node scripts/inspect.mjs door
node --test scripts/encounter.test.mjs
```

The [fixed-step example](scripts/encounter.mjs) is a small independent combat model. Feed `step` one live target sample per tick and consume newly appended events once. Replace the flat lane with the project's swept collision and cover queries. For a multi-jaw boss, use `volley` to test socket order and obstruct each release independently.

## Check the result in the game

Replay the same input with the camera facing the opposite way, one render stall, a wall closing during release, a late entry and an interrupted recovery. Compare event logs and frames at lock, contact and withdrawal. If event ticks differ, trace the simulation first. If only the hand or effect drifts, fix pose sampling or transforms. Verify the fight at normal speed with sound off and with reduced motion enabled.

Deliver the move table, replay inputs, measured failure and fix, and the remaining untested cases. A passing example is evidence about the example. Verify the real encounter separately.
