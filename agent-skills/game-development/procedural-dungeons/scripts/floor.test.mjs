import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accents, buildFloor, themes, tile } from './floor.mjs';
import { verify, obscures } from './verify.mjs';

for (const theme of themes) test(theme+' · verify 8–42 rooms across four seed series', () => {
  for (let rooms=8; rooms<=42; rooms++) for (const seed of [9, 7, 23, -1]) {
    const floor = buildFloor({theme,rooms,seed});
    try {
      const {route,loops} = verify(floor);
      assert.equal(floor.rooms.length, rooms);
      assert.ok(loops >= 1 && route.length > 50);
      assert.deepEqual(JSON.parse(floor.key), ['guide-v1',theme,seed,'west',3,rooms]);
    } catch (error) { throw new Error(floor.key, { cause:error }); }
  }
});

test('regression · a ragged cave edge cannot leave an island on seed 9', () => {
  const f = buildFloor({theme:'cave',rooms:17,seed:9});
  const report = verify(f);
  assert.ok(report.travel > 0);
  // Introduce an isolated tile in the rock margin. No graph edge changes.
  f.cells[f.width+1] = tile.floor;
  assert.throws(() => verify(f), /Disconnected walkable/);
});

test('a pinched alternate route fails even if the stairs are still reachable', () => {
  const f = buildFloor({theme:'crypt'});
  const path = f.edges[0].path;
  const p = path[Math.floor(path.length/2)];
  const index = p.x+(p.z+1)*f.width;
  assert.equal(f.cells[index], tile.bridge);
  f.cells[index] = tile.gap;
  assert.throws(() => verify(f), /Narrow route/);
});

test('a teleport between centreline samples, a duplicate link and a bad room all fail', () => {
  const f = buildFloor();
  f.edges[0].path.splice(1,3);
  assert.throws(() => verify(f), /Broken route sample/);
  const d = buildFloor();
  d.edges.push(d.edges[0]);
  assert.throws(() => verify(d), /duplicate edge/);
  const bad = buildFloor();
  bad.rooms[0].x = -1;
  assert.throws(() => verify(bad), /outside/);
});

test('the guardian pad is dry all the way to the edge', () => {
  const f = buildFloor({theme:'cathedral'});
  const room = f.rooms.find(r => r.role === 'guardian');
  f.cells[room.x+3+(room.z+3)*f.width] = tile.bridge;
  assert.throws(() => verify(f), /Unsafe guardian/);
});

test('stable identity preserves the floor across unrelated calls and art revisions', () => {
  const spec = { seed:93, entrance:'under/éast', depth:4, rooms:22 };
  const f = buildFloor(spec);
  assert.notDeepEqual(accents(f,1), accents(f,2));
  for (const change of [{seed:94},{depth:5},{depth:4+2**32},{entrance:'under/west'},{rooms:21}]) {
    const other = buildFloor({...spec,...change});
    assert.notEqual(other.key, f.key);
    assert.notDeepEqual(other.cells,f.cells);
  }
  const second = buildFloor(spec);
  assert.deepEqual(f, second);
  second.cells.fill(0);
  assert.ok(verify(f).travel>0);
});

test('the camera can lose a player to a tall foreground rock beyond the floor edge', () => {
  const f = buildFloor();
  const r = f.rooms.find(r => r.role==='entry');
  const c = {x:1,y:1,z:1}, eye=1.7;
  let distance=1;
  while (distance < 16 && f.cells[r.x+distance+(r.z+distance)*f.width] !== tile.wall) distance++;
  assert.equal(f.cells[r.x+distance+(r.z+distance)*f.width], tile.wall);
  const at = { x:r.x+0.5+distance, y:eye+distance, z:r.z+0.5+distance };
  assert.ok(obscures(f,at,c,eye));
  assert.equal(obscures(f, {...at,y:1}, c,eye),false);
  assert.equal(obscures(f, {x:2,y:eye+2,z:2},c,eye),false);
  assert.throws(() => obscures(f,at,{...c,y:0},eye),RangeError);
});

test('invalid inputs cannot silently change the save key', () => {
  for (const spec of [{depth:0},{seed:1.3},{entrance:''},{rooms:7},{rooms:43},{theme:'missing'}])
    assert.throws(() => buildFloor(spec));
});
