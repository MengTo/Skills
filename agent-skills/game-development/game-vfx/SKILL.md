---
name: game-vfx
description: Build realistic, interacting spells and combat effects in three.js, including translating Muse Video 2 motion studies into playable effects. Use when a strike must follow a weapon or a wet surface, elemental combinations must affect the right targets, or creature impacts, weather, light and sound must agree in live gameplay. Includes a runnable lightning and water example.
---

# Game VFX

Start with a fight someone can lose. Pick the skill, the target and the ground. Write the thing a player can do in a sentence. In Alderford you can put water under a pack, wait for the last wolf to step in and shock them with one cast. A moth over the same patch stays free. That difference should survive muted audio, reduced effects and the normal game camera.

## Find the real hit

1. Play the shipped encounter with ordinary controls. Find the input binding, animation, resource charge, targeting rule, collision query, status change, render path and sound bank. Follow one activation through all of them. Check alternate paths like arrows, reflected shots, damage over time and the second scene renderer.
2. Record a miss, a block and a hit from the gameplay camera. Save the frame before release, the first impact frame, the first readable reaction and the empty ground after cleanup. Keep the same initial save, input times, zoom, lighting and random seed for the comparison.
3. Decide what the player must recognize before contact, on contact and after the flash. Put numbers on safe response time, area, contact time, duration, overlap count and target frame budget. Use the game's values. An art pass cannot silently extend a stun, widen a cone or charge mana again.
4. Let the simulation resolve the result once. Give each resolved event a stable identity, simulation time, cause, surface, world point, normal and affected actors. Effects, animation, audio and the HUD consume that result. Make late and replayed events safe. Preserve the existing damage authority.

## Build in passes

| If the shot needs… | Implement and check |
| --- | --- |
| A path from Muse Video 2 to three.js | [Study and rebuild](references/video.md) explains frame measurement, world-space motion, shader choices and checks against the source. |
| A grounded cast, sword, projectile, parry or boss tell | [Contact and timing](references/contact.md) covers sockets, sweeps, cancellation, hit stop and a worked timeline. |
| Water that conducts, ice that breaks, steam or poison | [Reactive surfaces](references/surfaces.md) covers support, reachability, reaction order and the [runnable field](scripts/water.mjs). |
| Lightning, frost, flame, water, force or venom with a distinctive silhouette | [Spell recipes](references/spells.md) gives geometry, material and motion layers with numbers to tune. |
| Different blood, sap and voices by enemy | [Creature impacts](references/creatures.md) covers the 12 Alderford variants, ballistic drops, slope stains, voices and defensible exceptions. |
| Believable light in rain, dark interiors or low-end devices | [Rendering and budgets](references/render.md) covers depth, blending, exposure, resource ownership and cheaper variants. |
| Confidence the fight still works | [Replay and repair](references/verification.md) includes the trace format, adversarial cases and [contact checks](scripts/audit.mjs). |

Build one clear silhouette with unlit geometry first. Add the material that explains it, then local light and secondary motion. When a new layer hides the target, narrow it or remove it before adding another. Make the anticipation clear enough that a player can respond. At impact show where the hit landed. Afterward show which actors can still act.

## Run the small case

Run these checks from this folder with Node.js 18 or newer.

```sh
node scripts/water.mjs
node --test scripts/check.test.mjs
```

These scripts run offline. Trace the returned path in your renderer, then adapt the game's real events to the checker. The included fixtures demonstrate the rules. Capture the playable result separately.

## Keep working until the effect holds up

Inspect the same fight at normal speed, slow motion and the smallest supported viewport. Compare the contact frame against the damage log. Reproduce the most conspicuous remaining error, change its cause and rerun that case plus a different encounter. If adding particles twice has failed, check geometry, support, exposure, timing or the camera. Carry forward the best verified result.

Before handing off, test a repeated cast under load, a miss, a blocked hit, a cancellation, an interrupted transition, a fresh load and cleanup. Verify an audio-on pass and reduced motion. Deliver a short replay or matched captures, the inputs to repeat them, the observed timing and frame costs, and any remaining limit. If a device or asset is missing, finish the independent checks and identify exactly which result remains unverified.
