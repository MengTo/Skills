---
name: procedural-dungeons
description: Generate or repair seeded dungeon floors, cave networks, crypts, cathedrals and catacombs with loops, bridges, boss rooms and optional rewards. Use for procedural level design, blocked paths, bad spawn positions, camera cutaways, repeatable saves or differences between a map editor and the playable world.
---

# Procedural Dungeons

Draw the trip the player will remember. In Rain Hollow I wanted to cross an underground river, spot a chest on the far bank and come home by a different bridge. I built those choices into the room connections before drawing the shore.

![A cave generated from seed 41 with the clear route, treasure, guardian and both crossings marked](assets/crossing.svg)

## Build a floor you can replay

1. **Reproduce the floor.** Locate the game's generator, collision grid, floor identity, editor, actor sizes, camera and save format. Capture the current seed, entrance, depth, theme, generation settings and edits. Preserve stable IDs. Give the plan, carving and decoration separate random streams.
2. **Make a route.** Place the two stairs, one meaningful loop and a reward branch. Name the rooms by use. Sketch an escape route around a threat. For architecture with a recognizable shape, start with a nave or a ring around a shaft. Decide how small floors still offer a choice.
3. **Carve in order.** Mark gaps, cut corridors, turn crossings into bridges and carve dry room interiors. Keep the sampled centreline of every passage. Transform the rooms, paths and tiles together. Convert grid coordinates to world centres exactly once.
4. **Prove clearance.** Check the room graph for disconnected rooms, overlaps and duplicate links. Flood every walkable cell. Then shrink the walk mask by the actor clearance and flood again. Require all room centres and every passage sample to survive. Check stairs and each end of every bridge. Preserve the first failing seed and cell.
5. **Place fights and props.** Reserve doorways, patrol lanes, combat clearance, stair landings and chest approaches. Test the entire footprint of a placement, including scattered pieces. Give a boss enough dry space to turn and recover. Check both the route to the fight and the route past it.
6. **Draw from the same data.** Derive the floor, walls, water, cutaways, minimap and editor from the accepted grid. Keep tall scenery behind the action. Project foreground geometry along the real camera direction and walk the affected lane. Test locks, doors and saved edits again with the final collision.
7. **Measure the result.** Replay the same floor in the editor, in play and after reload. Compare identifiers, actor positions and camera framing. Track generation time, geometry and visibility on the largest supported floor. Keep a small test for each bug alongside the seed sweep.

Read [How I built Rain Hollow's underground floors](references/rain-hollow.md) for five layouts, the carving order, camera math, gameplay reservations and an example of fixing a disconnected cave.

## Run a small generator

From this skill folder with Node.js 18 or newer, run the following.

```sh
node scripts/inspect.mjs cave 41 17 3
node scripts/inspect.mjs catacombs 7 24 3 --svg > ring.svg
node --test scripts/floor.test.mjs
```

Arguments are theme, integer seed, room count from 8 to 42, then positive depth. Use `--json` for the cells, room IDs, connections and clear route. The [generator](scripts/floor.mjs) and [checks](scripts/verify.mjs) work without a renderer. The tests include 700 generated floors and deliberate damage to a bridge, a room and the route data.

Run `node scripts/check-scene.mjs /path/to/three.module.js` with a local Three.js ES module, or omit the path when `three` resolves from the script. This checks the [instanced blockout](scripts/scene.mjs) against the grid. Use a separate playtest for the final art and camera.

Hand off the seed and settings, the annotated plan, before and after views from the same camera, a replay of the failing path and the results of the seed sweep. Identify any untested movement types or save migrations.
