import { tile } from './floor.mjs';
import { verify } from './verify.mjs';

// A blockout for the editor and the game. Use the floor for movement queries.
// Sample at the proposed position before moving. Sweep fast moves in substeps.
export function walkable(floor,x,z,radius=0) {
  if (![x,z,radius].every(Number.isFinite) || radius < 0 ||
      x-radius < 0 || z-radius < 0 || x+radius >= floor.width || z+radius >= floor.height) return false;
  for (let v=Math.floor(z-radius); v<=Math.floor(z+radius); v++)
    for (let u=Math.floor(x-radius); u<=Math.floor(x+radius); u++) {
      const c = floor.cells[u+v*floor.width];
      if (c !== tile.floor && c !== tile.bridge) return false;
    }
  return true;
}

export function blockout(THREE,floor) {
  const report=verify(floor);
  const root = new THREE.Group();
  root.name = 'Floor '+floor.key;
  const box = new THREE.BoxGeometry(1,1,1);
  const m = new THREE.Matrix4();
  const {width:w,height:h,cells} = floor;
  // The solid rock stays in the grid. Draw only exposed faces as low curbs.
  // The top of a slab and the adjacent bridge are both y=0.
  function visible(i) {
    if (cells[i] !== tile.wall) return cells[i];
    const x=i%w;
    const dry = j => cells[j]===tile.floor || cells[j]===tile.bridge;
    return (x && dry(i-1)) || (x+1<w && dry(i+1)) || dry(i-w) || dry(i+w)
      ? tile.wall : -1;
  }
  const batches = [
    { name:'edge', color:0x384753, top:0.42, thick:1.0 },
    { name:'floor', color:0x798a90, top:0, thick:0.9 },
    { name:'bridge', color:0xc09568, top:0, thick:0.22 },
    { name:'gap', color:0x224c61, top:-0.75, thick:0.1 },
  ];
  const rows = batches.map(() => []);
  for (let z=0; z<h; z++) for (let x=0; x<w;) {
    const start=x, kind=visible(x+z*w);
    do { x++; } while (x<w && visible(x+z*w)===kind);
    if (kind>=0) rows[kind].push([start,z,x-start]);
  }
  for (const [index, spans] of rows.entries()) {
    if (!spans.length) continue;
    const { name, color, top, thick } = batches[index];
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.InstancedMesh(box,material,spans.length);
    mesh.name = name;
    spans.forEach(([x,z,length],i) => {
      m.makeScale(length,thick,1);
      m.setPosition(x+length/2,top-thick/2,z+0.5);
      mesh.setMatrixAt(i,m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  const pins = floor.rooms.map(r => ({ id:r.id, role:r.role,
    position:new THREE.Vector3(r.x+0.5,0,r.z+0.5) }));
  let disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    root.removeFromParent();
    for (const mesh of root.children) { mesh.dispose(); mesh.material.dispose(); }
    root.clear();
    box.dispose();
  }
  return {root,pins,report,dispose};
}
