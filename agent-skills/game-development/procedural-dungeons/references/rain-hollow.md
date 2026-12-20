# How I built the underground floors in Rain Hollow

The most useful map I drew for this game was a line with a fork in it. One path went over a bridge and into a fight. The other ran along the bank past a chest. Both had to work from the isometric camera. I could change the stone, water and lighting for weeks and still have a way to test that idea.

## Give each floor a stable address

My engine takes the zone type, seed, entrance, depth, room count and branching amount. A typical call looks like this in the game.

```js
const zone = generateZone({
  type: 'cave', seed: 842, entry: 'shrine',
  depth: 3, rooms: 22, branching: 0.55
})
```

I serialize `[type, seed, entry, depth]` together to start the layout stream. I append `':floor'` for the carving stream. This matters when I add another random cut to a wall. The number of cuts should have no influence on which room gets the stairs. Keep the whole depth value. A 32-bit cast makes depth 1 and depth 4,294,967,297 look identical.

The two remaining settings still affect the plan. Save them along with the identity, a generator version and edits keyed by stable IDs. When a generator changes, compare known saved floors and either retain the earlier path or migrate those edits explicitly. An open chest should stay open after a wall changes.

## Design five different trips

| Floor | How I organized it | What I wanted the player to notice |
| --- | --- | --- |
| Caves | Two crossings of a wandering channel, lobed chambers, lateral bends in the tunnels | The river is a way to get your bearings. You can see another way back. |
| Dungeon | Square turns, cells cut into galleries and a central oubliette | Bars and a winch tell you where the drop is before you reach the opening. |
| Crypt | Clipped corners, niches, tombs and shrines isolated by pits | A short bridge makes a small treasure room feel separate. |
| Cathedral | A straight nave through the crossing and choir to the apse, paired transepts and side chapels | You can see the destination while looking for a quieter side route. |
| Catacombs | An even number of chambers around a shaft, two causeways and staggered rings of burial rooms | You can follow the rim or commit to an exposed crossing. |

For the first three I walk from one corner to the opposite, favouring the axis that has made less progress. At a bend with rooms A, B and C I add the missing corner `D = A + C − B` in **planning grid coordinates**. Join A to D and D to C. That gives even a small floor a loop. I place the water through the loop or frame the prison's central pit.

Then I grow into empty neighbouring slots. Low branching favours the newest tip. High branching favours a spur off a room that already has two exits. I protect the last leaf on floors bigger than eight rooms when adding shortcuts. If a compact ring has no leaf, I give a room across the crossing a reliquary.

For the cathedral I start with the axis and grow the rooms in pairs. The 21 m nave leaves a 9 m lane between the inner edges of the piers. For catacombs I choose an even sector count so opposite chambers line up. A small angular offset separates the outer burial rooms from the inner gallery. These two floor plans are recognizable before I put in a single prop.

## Make the bridge part of the collision map

One cell covers one square metre. The player can stand on 1 and 2.

| Value | Meaning | Operation |
| ---: | --- | --- |
| 0 | Rock | Fill the grid and reserve solid piers. |
| 3 | Pit or water | Draw the channel, shrine moat or shaft. |
| 2 | Bridge | Carve a path across a 3. Keep a 2 when another path overlaps. |
| 1 | Floor | Carve dry passages and stamp room interiors over the banks. |

I offset cave paths perpendicular to their direction with a sine bend of 4–9 m sampled at 24%, 50% and 76% of the span. The endpoints stay attached. I start with 5, 7 or 9 m widths and vary the radius along the path. Overlapping ovals form dry shelves. In a prison I use square corners and cut small recesses at intervals along a gallery. I put in cathedral piers after carving.

Transform the cell grid, rooms, stairs and passage points as a unit. The world position of a cell centre is `(x + 0.5, z + 0.5)`. My game publishes positions in metres. The [teaching generator](../scripts/floor.mjs) keeps integer indices until [scene construction](../scripts/scene.mjs).

## Catch the shortcuts that quietly disappeared

I check three things in order.

1. **Room connections.** Each link has two distinct endpoints. No room overlaps another. All rooms are reachable. For a connected graph, `edges − rooms + 1` counts independent cycles. I want at least one.
2. **Floor cells.** Flood north, south, east and west from the first stair. The count must equal all floor and bridge cells. In the game's generator tests the route to the other stair also has to exceed 150 steps. Choose a distance that fits your own traversal speed.
3. **Body clearance.** Keep a cell only when its entire 3 × 3 neighbourhood is walkable. Flood the remaining centres. In the game I test each room and sample each passage at half-metre intervals. For the example I record every orthogonal step and check each one. A clear path to the exit alone misses a pinched second bridge.

While building the example, cave seed 9 with 17 rooms left an isolated walkable tile near the edge. I had randomized the test for each individual cell. I switched to one continuous interval per row with independently ragged ends and an overlap through the middle. The [regression tests](../scripts/floor.test.mjs) keep that case and also deliberately pull a tile from a second bridge. Try it and look for the reported route and coordinates.

## Leave the fight room to breathe

I reserve the stair landings, passage lines, approaches to loot and sentry sight lines. I score candidate rooms for a boss after placing ordinary enemies. The Brine Trinity likes a bank near a bridge. The Pallid Hart needs room to charge. For each candidate I check seven by seven dry cells, over 17 m to both stairs and two smaller three by three dry escort sites. A chest blocking the centre can move against an intact wall facing the room.

A cart has to fit with its wheels and fallen tools. I use a footprint for the entire group. Dressing comes from a separate list of objects, so a workbench can acquire a lamp without creating a second reward. I used wet limestone shelves, patches of moss and small ferns to break up the stepped front edge. Check the player's feet, the target marker and the return route after adding the art.

## Protect the isometric view

The front wall of one room can hide the player in the next room. For a point `p` on that wall, a direction `c` toward an orthographic camera above the level and a protected height `h`, compute `t = (p.y − h) / c.y`. If `t > 0`, look up the floor under `(p.x − t c.x, p.z − t c.z)`. If that tile is playable, lower, split or fade the obstruction.

I used a floor near world Y = 4 and tested both solid intrusion above 4.02 and visibility at 4.64. Those are scene coordinates. Choose the protected height from your own character and terrain. See [obscures](../scripts/verify.mjs) for one point. Sample wide faces as well as vertices, test bridges and repeat for each camera angle. Use camera rays for perspective views.

The editor frames occupied tiles, bridges and water by projecting their centres onto the camera's right and forward axes. I allow room for elevated walls and the side panels. This keeps the shape legible even when most of a square storage grid is empty.

## Try a floor in Three.js

The example starts with a loop, grows the banks and reserves one treasure branch. Its cathedral and ring are smaller studies. Every example gets a guardian marker for testing. In Rain Hollow only specific combinations of location and depth get a lair. The example uses its own seeds and generates its own geometry.

In a lit Three.js scene, with paths relative to this skill, use the following inside your setup function.

```js
import * as THREE from 'three'
import { buildFloor } from './scripts/floor.mjs'
import { blockout, walkable } from './scripts/scene.mjs'

export function loadFloor(scene) {
  const floor = buildFloor({ theme: 'cave', seed: 41, rooms: 17, depth: 3 })
  const { root, pins, report, dispose } = blockout(THREE, floor)
  scene.add(root)
  const spawn = pins.find(pin => pin.role === 'entry').position.clone()
  const canStand = (x, z) => walkable(floor, x, z, 0.4)
  return { floor, spawn, canStand, route: report.route, dispose }
}
```

Adjacent cells become runs of instanced boxes in at most four batches. The top of the bridge and the floor are both at Y = 0. The conservative square test covers a single position. Sweep fast moves between positions to avoid passing through a thin wall. Call `dispose()` on exit. Keep save data separate from mesh instances.

Cave 41 with 17 rooms gives a 131 × 87 grid, 2,599 walkable cells including 103 bridge cells, and a 182-step route with clearance. Compare your editor, runtime and exported plan against [the same map](../assets/crossing.svg). Then change only the art variation and verify that walking the recorded route still works.
