// Run from a checkout with Node.js 18+. Pass a local Three.js ES module
// as the first argument to include the animated hand and the instanced floor.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { buildFloor, tile } from '../agent-skills/game-development/procedural-dungeons/scripts/floor.mjs';
import { verify } from '../agent-skills/game-development/procedural-dungeons/scripts/verify.mjs';
import { blockout, walkable } from '../agent-skills/game-development/procedural-dungeons/scripts/scene.mjs';
import { beats, at, practiceRig } from '../agent-skills/game-development/video-to-animations/scripts/hook.mjs';
import { clock, hook, startHook, step, tickAt, HZ } from '../agent-skills/game-development/game-bosses/scripts/encounter.mjs';

const file = process.argv[2];
const T = file ? await import(pathToFileURL(file).href) : null;
const floor = buildFloor({ theme:'dungeon', seed:41, rooms:17, depth:4 });
const room = floor.rooms.find(r => r.role === 'guardian');
const arena = T ? blockout(T, floor) : null;
const report = arena?.report ?? verify(floor);
const rig = T ? practiceRig(T) : null;

// The example boss looks east. Local forward (+Z) becomes world +X.
// A player five metres away can move sideways without leaving the room.
const x = room.x + 0.5, z = room.z + 0.5;
assert.ok(walkable(floor, x, z, 1));
if (rig) {
  const pin = arena.pins.find(p => p.id === room.id);
  rig.root.position.copy(pin.position);
  rig.root.rotation.y = Math.PI/2;
  arena.root.add(rig.root);
}

// An axis-aligned ray crosses its first cell boundary after half a metre.
// Open pits don't stop a projectile. A dynamic gate is tested separately.
let wall = Infinity;
for (let d = 0.5; d <= hook.distance; d++) {
  const col = Math.floor(x+d);
  if (col >= floor.width || floor.cells[col+room.z*floor.width] === tile.wall) {
    wall = d;
    break;
  }
}

const contact = beats.find(b => b.name === 'Contact');
assert.equal(tickAt(contact.game), clock.impact);
assert.equal(at(contact.game).source, contact.source);
const hand = rig?.pose(contact.game);
if (hand) assert.ok(hand.x > x+1 && Math.abs(hand.z-z) < 1);

function run(input, expected, expectedReach) {
  const fight = startHook('hero');
  for (let t=0; t<=clock.ready; t++) {
    const side = input === 'step' ? 1.5*Math.min(1, Math.max(0,(t-40)/18)) : 0;
    assert.ok(walkable(floor, x+5, z-side, 0.48), 'The response needs room to move');
    const cover = input === 'gate' && t>=65 ? Math.min(2,wall) : wall;
    step(fight, { target:{ id:'hero', x:side, z:5 }, cover });
    const grip = rig?.pose(t/HZ);
    if (grip && t===clock.impact) assert.ok(grip.distanceTo(hand) < 0.05);
  }
  assert.equal(fight.outcome, expected);
  assert.equal(fight.reach, expectedReach);
  assert.equal(fight.events.filter(e => e.kind === 'hit').length, input==='hold' ? 1 : 0);
  const strike = fight.events.find(e => e.kind === 'strike');
  assert.equal(strike.tick, clock.impact);
  return { input, outcome:fight.outcome, reach:fight.reach, tick:strike.tick,
    damage:fight.events.find(e => e.kind==='hit')?.damage ?? 0 };
}

try {
  console.log(floor.key, '· room', room.id, '·', report.route.length-1, 'steps to descent');
  console.log('Study frame', contact.frame, '·', contact.game, 's in play · tick', clock.impact);
  if (hand) console.log('Contact grip in metres', hand.toArray().map(n => +n.toFixed(3)));
  console.table([run('hold','hit',5), run('step','miss',6.5), run('gate','cover',2)]);
} finally {
  rig?.root.removeFromParent();
  rig?.dispose();
  arena?.dispose();
}
