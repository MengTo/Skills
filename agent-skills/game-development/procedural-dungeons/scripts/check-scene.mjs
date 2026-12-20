import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { buildFloor, themes, tile } from './floor.mjs';
import { blockout, walkable } from './scene.mjs';

const file = process.argv[2];
const T = await import(file ? pathToFileURL(file).href : 'three');
const scene = new T.Scene(), matrix = new T.Matrix4();
for (const theme of themes) {
  const floor=buildFloor({theme,rooms:42});
  const {root,pins,report,dispose} = blockout(T,floor);
  scene.add(root);
  assert.ok(root.children.length <= 4);
  for (const {position:p} of pins) assert.ok(walkable(floor,p.x,p.z,1));
  for (const p of report.route) assert.ok(walkable(floor,p.x+0.5,p.z+0.5,1));
  assert.equal(walkable(floor,-0.5,1),false);
  const expected = {floor:tile.floor,bridge:tile.bridge,gap:tile.gap,edge:tile.wall};
  const visited=new Set();
  for (const mesh of root.children) {
    assert.ok(Number.isFinite(mesh.boundingSphere.radius));
    for (let i=0; i<mesh.count; i++) {
      mesh.getMatrixAt(i,matrix);
      const [sx,sy,y,z] = [0,5,13,14].map(j=>matrix.elements[j]);
      const x=matrix.elements[12]-sx/2;
      if (mesh.name==='floor' || mesh.name==='bridge') assert.ok(Math.abs(y+sy/2)<1e-6);
      for (let dx=0; dx<sx; dx++) {
        const k=x+dx+(z-0.5)*floor.width;
        assert.equal(floor.cells[k],expected[mesh.name]);
        assert.equal(visited.has(k),false);
        visited.add(k);
      }
    }
  }
  for (const [i,c] of floor.cells.entries()) if (c!==tile.wall) assert.ok(visited.has(i));
  console.log(theme, root.children.length,'batches,',report.route.length-1,'clear steps');
  dispose(); dispose();
  assert.equal(root.children.length,0);
  assert.equal(scene.children.length,0);
}
