# Game Development Skills

Reusable workflows for building playable Three.js and browser games. This family is intentionally separate from `web-design`: these skills own gameplay architecture, simulation, combat, content contracts, asset integration, performance, QA, and release proof.

Start with the narrowest matching skill. Combine skills only when the task crosses system boundaries.

## Choose the right skill

| Need | Start with |
| --- | --- |
| Build a boss with a readable windup, fair defenses, changing phases and a reward that persists | [Game Bosses](game-bosses/SKILL.md) |
| Turn video landmarks into a Three.js skeletal animation with accurate contacts and weapon trails | [Video to Animations](video-to-animations/SKILL.md) |
| Generate seeded caves and dungeons with alternate routes, safe boss rooms and camera clearance | [Procedural Dungeons](procedural-dungeons/SKILL.md) |
| Turn a Muse Video 2 study into a three.js spell that reacts to water, terrain and creatures | [Game VFX](game-vfx/SKILL.md) |
| Rig a multipart Tripo3D character, fit armor and solve weapon, foot and bite contacts | [Character Rig](character-rig/SKILL.md) |
| Iterate on a visual target until it holds up in motion, on a second route and under load | [AAA Realism Persistence](aaa-realism-persistence/SKILL.md) |
| [Design an Environmental Mystery](design-an-environmental-mystery/SKILL.md) | Place physical clues, track discoveries and reward a deduction with an optional Easter egg. |
| Build a 2D pixel-art action game with rolls, parries, telegraphed enemies and hitstop | [Pixel game](pixel-game/SKILL.md) |
| Add ripples, bloom, lens bends and a light map over a canvas game | [Pixel game shaders](pixel-game-shaders/SKILL.md) |
| Bring a painted or pixel background to life with rain, reflections and moving light | [Animated pixel backgrounds](animated-pixel-backgrounds/SKILL.md) |
| Lay out a Japanese port town, tram-side market and hillside temple around a driving route | [Japanese driving towns](build-japanese-driving-towns/SKILL.md) |
| Fit wheels and paint in the garage and carry each car’s saved build onto the road | [Custom car garages](build-custom-car-garages/SKILL.md) |
| Build first-person sword and casting hands, or fix wrist stretch and contact timing | [First-person spellblade](build-first-person-spellblade/SKILL.md) |
| Fit the compass, portrait, skill slots and logo around a moving first-person view | [Wayfinder HUD](build-wayfinder-hud/SKILL.md) |
| Make fish respond to casts, upgrade gear and settle catches | [Fishing](build-game-fishing/SKILL.md) |
| Turn ingredients into meals that change villager work rates | [Cooking](build-game-cooking/SKILL.md) |
| Plant seasonal crops and fruit trees, water beds and harvest by hand | [Farming](build-game-farming/SKILL.md) |
| Fit modular houses, gates, walls and bridges to playable terrain | [3D structures](site-3d-game-structures/SKILL.md) |
| Keep glass inspectors and controls legible over moving scenery | [Glass game UI](design-glass-game-hud/SKILL.md) |
| Time building, harvesting and mining sounds to the action | [Game sound effects](author-game-foley/SKILL.md) |
| Blend terrain materials around slopes, shorelines and snow | [3D landscape textures](texture-3d-game-landscapes/SKILL.md) |
| Assemble structures in stages and hand off to the playable model | [3D build animation](animate-3d-construction/SKILL.md) |
| Turn an approved character image into a Tripo master, rig and grounded idle | [image-to-3d-character](image-to-3d-character/SKILL.md) |
| Design an original character and make a clean turnaround sheet plus the front and back views image-to-3D needs | [character-turnaround-sheet](character-turnaround-sheet/SKILL.md) |
| Choose generated (H3.5) vs Smart Mesh, rig, and play idle, walk and run with cross-fades in three.js | [image-to-rigged-character](image-to-rigged-character/SKILL.md) |
| Model a procedural Three.js fleet from measured body sections | [model-procedural-3d-cars](model-procedural-3d-cars/SKILL.md) |
| Build a retrofuturistic port or city around a playable driving route | [build-retrofuturistic-3d-worlds](build-retrofuturistic-3d-worlds/SKILL.md) |
| Build a complete playable vertical slice | [`build-isometric-arpg`](build-isometric-arpg/SKILL.md) |
| Match a photoreal first-person interior to reference and verify the look during play | [`build-ultra-realistic-game-interiors`](build-ultra-realistic-game-interiors/SKILL.md) |
| Author readable flat-world routes and motivated lighting | [`author-game-levels`](author-game-levels/SKILL.md) |
| Implement camera framing, lock-on, occlusion, or touch gestures | [`build-game-camera-controls`](build-game-camera-controls/SKILL.md) |
| Define enemy archetypes, movesets, model conventions, and runtime hooks | [`build-threejs-enemy-systems`](build-threejs-enemy-systems/SKILL.md) |
| Rig and validate monster joints, sockets, colliders, animation states, and LODs | [`build-game-monster-system`](build-game-monster-system/SKILL.md) |
| Tune enemy perception, intent, spacing, and state transitions | [`tune-enemy-ai`](tune-enemy-ai/SKILL.md) |
| Define attack timing, contact authority, defense, and combat feedback | [`design-action-combat`](design-action-combat/SKILL.md) |
| Compose arenas, waves, objectives, boss phases, and rewards | [`design-game-encounters`](design-game-encounters/SKILL.md) |
| Build inventory, loot, equipment, or persistence | [`build-game-inventory`](build-game-inventory/SKILL.md) |
| Create a realistic, rigged, posed character model from a description or reference | [`game-dev-character-model`](game-dev-character-model/SKILL.md) |
| Choose and integrate imported, procedural, generated, or 2D assets | [`build-hybrid-game-assets`](build-hybrid-game-assets/SKILL.md) |
| Pair Vesperfall catalog PNGs with truthful live model review routes | [`build-vesperfall-review-assets`](build-vesperfall-review-assets/SKILL.md) |
| Scan real mesh edges and points across a district or character | [`build-point-cloud-scan`](build-point-cloud-scan/SKILL.md) |
| Refract the scene through moving lens raindrops | [`build-lens-raindrops`](build-lens-raindrops/SKILL.md) |
| Build a full-body character selector with rotation and animated swaps | [`build-3d-character-selector`](build-3d-character-selector/SKILL.md) |
| Add readable visual or audio feedback | [`create-game-vfx`](create-game-vfx/SKILL.md) and [`build-game-audio-feedback`](build-game-audio-feedback/SKILL.md) |
| Adapt controls, HUD, quality, and QA for mobile | [`build-mobile-threejs-games`](build-mobile-threejs-games/SKILL.md) |
| Diagnose frame-time, draw-call, memory, or quality problems | [`optimize-threejs-games`](optimize-threejs-games/SKILL.md) |
| Make a game online multiplayer: state ownership, interpolation, prediction, server rules, two-player testing | [`build-multiplayer-web-games`](build-multiplayer-web-games/SKILL.md) |
| Test the full player journey in a real browser | [`test-playable-web-games`](test-playable-web-games/SKILL.md) |
| Package, deploy, verify, and document a release | [`ship-web-games`](ship-web-games/SKILL.md) |

## Foundation and world

- [`procedural-dungeons`](procedural-dungeons/SKILL.md) — turn a room graph into the collision grid, a playable route and an editor blockout.

- [`build-isometric-arpg`](build-isometric-arpg/SKILL.md) — assemble one coherent production-ready action-RPG loop in vertical slices.
- [`author-game-levels`](author-game-levels/SKILL.md) — author flat, readable routes with separated collision/navigation/visual layers and source-motivated lighting.
- [`build-game-map-editor`](build-game-map-editor/SKILL.md) — build or audit production-linked browser map editors for Three.js and isometric games.
- [`build-game-camera-controls`](build-game-camera-controls/SKILL.md) — create readable isometric, follow, lock-on, occlusion, shake, and touch-camera behavior.
- [`build-mobile-threejs-games`](build-mobile-threejs-games/SKILL.md) — treat mobile controls, safe areas, responsive HUD, orientation, and performance as primary surfaces.

## Combat, enemies, and encounters

- [`game-bosses`](game-bosses/SKILL.md) — choose counters, commit to an attack and test what happens on a hit, a miss and an interruption.
- [`video-to-animations`](video-to-animations/SKILL.md) — study a filmed movement, retime it to combat and bind it to the rig.

- [`design-action-combat`](design-action-combat/SKILL.md) — specify startup, active, recovery, contact authority, defense, interruption, and deterministic combat proof.
- [`build-threejs-enemy-systems`](build-threejs-enemy-systems/SKILL.md) — define portable enemy content, model/rig/collider/socket conventions, movesets, runtime hooks, fallbacks, and fixtures.
- [`build-game-monster-system`](build-game-monster-system/SKILL.md) — enforce one concrete rig, socket, collider, state, moveset, LOD, and deterministic review contract for every monster.
- [`tune-enemy-ai`](tune-enemy-ai/SKILL.md) — build fair, bounded, reproducible perception, intent, navigation, spacing, and attack decisions.
- [`design-game-encounters`](design-game-encounters/SKILL.md) — compose arenas, enemy roles, spawn pacing, hazards, objectives, boss phases, failure recovery, and rewards.

## Player systems and feedback

- [`build-game-inventory`](build-game-inventory/SKILL.md) — create atomic inventory, loot, equipment, drag/drop, migration, and no-loss persistence flows.
- [`create-game-vfx`](create-game-vfx/SKILL.md) — build readable, bounded, pooled, reduced-motion-aware gameplay effects.
- [`build-game-audio-feedback`](build-game-audio-feedback/SKILL.md) — connect player intent and combat state to prioritized, accessible, browser-safe audio cues.
- [`build-game-changelog`](build-game-changelog/SKILL.md) — design, backfill and release in-game changelogs with contiguous versions and an accessible release ledger.

## Assets, performance, QA, and release

- [`game-dev-character-model`](game-dev-character-model/SKILL.md) — make a photoreal character as a textured, rigged GLB: A-pose concept image, image-to-3D, rig, pose by direction, hangar lighting, headless capture and checks. [Demo](game-dev-character-model/demo/index.html).
- [`build-rigged-game-assets`](build-rigged-game-assets/SKILL.md) — production-ready rigged characters and monsters with a skeleton, animation library, sockets, collision, equipment and catalog media.
- [`build-hybrid-game-assets`](build-hybrid-game-assets/SKILL.md) — choose the correct runtime representation and preserve provenance, scale, sockets, collision, and budgets.
- [`build-vesperfall-review-assets`](build-vesperfall-review-assets/SKILL.md) — pair transparent catalog references with truthful live model previews, provenance, grounding, and deterministic review routes.
- [`optimize-threejs-games`](optimize-threejs-games/SKILL.md) — measure and improve representative encounters without sacrificing controls or combat readability.
- [`build-multiplayer-web-games`](build-multiplayer-web-games/SKILL.md) — make a game online multiplayer with no server to write: who owns each piece of state, tick-rate sends, interpolation, prediction, server-authoritative rules and two-player tests.
- [`test-playable-web-games`](test-playable-web-games/SKILL.md) — verify deterministic states and complete player journeys across desktop, touch, saves, retries, and accessibility.
- [`ship-web-games`](ship-web-games/SKILL.md) — release an exact verified commit and prove the deployed game separately from local readiness.

## Important boundaries

In [Rain Hollow](../../RAIN-HOLLOW.md), Procedural Dungeons determines where a fight fits. Game Bosses decides when a strike lands. Video to Animations makes the hand and weapon meet that moment. [Replay all three together](../../RAIN-HOLLOW.md#use-the-three-skills).

Use the [Alderford workflows](../../README.md#alderford-game-skills) together when a spell depends on a moving hand or a visible ground contact. Start with the rig for the physical anchor, Game VFX for the response and AAA Realism Persistence for matched replays and regression checks.

- `build-threejs-enemy-systems` defines portable enemy content and runtime orchestration; `build-game-monster-system` owns individual rig and animation conformance; `tune-enemy-ai` decides what an enemy should do.
- `design-action-combat` defines individual combat verbs and outcomes; `design-game-encounters` composes those verbs into pressure and pacing.
- `build-hybrid-game-assets` chooses and integrates asset representations; `build-vesperfall-review-assets` proves Vesperfall catalog and live-preview truth; `create-game-vfx` and `build-game-audio-feedback` communicate gameplay state.
- `test-playable-web-games` proves the player experience; `ship-web-games` owns the release sequence and production read-back.
