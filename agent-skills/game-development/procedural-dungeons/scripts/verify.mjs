import { tile } from './floor.mjs';

function requireFloor(ok, message) {
  if (!ok) throw new Error(message);
}

function flood(width,height,allowed,start) {
  const count = width * height, parent = new Int32Array(count).fill(-1);
  const queue = new Int32Array(count);
  let head = 0, tail = 0;
  if (allowed[start]) {
    parent[start] = start;
    queue[tail++] = start;
  }
  function visit(i,from) {
    if (allowed[i] && parent[i] < 0) { parent[i] = from; queue[tail++] = i; }
  }
  while (head < tail) {
    const i = queue[head++], x = i%width;
    if (x) visit(i-1,i);
    if (x+1 < width) visit(i+1,i);
    if (i >= width) visit(i-width,i);
    if (i+width < count) visit(i+width,i);
  }
  return { parent, count:tail };
}

export function verify(floor) {
  const { width:w, height:h, cells, rooms, edges, theme } = floor;
  requireFloor(Number.isInteger(w) && w>0 && Number.isInteger(h) && h>0 &&
    cells.length === w*h, 'Invalid grid dimensions');
  const inBounds = (x,z) => Number.isInteger(x) && Number.isInteger(z) && x>=0 && z>=0 && x<w && z<h;
  const index = p => {
    requireFloor(inBounds(p.x,p.z), 'Point outside the grid');
    return p.x+p.z*w;
  };
  const one = role => {
    const list = rooms.filter(r => r.role===role);
    requireFloor(list.length === 1,'Expected one '+role);
    return list[0];
  };
  const entry = one('entry'), exit = one('descent'), prize = one('treasure'), boss = one('guardian');
  const links = rooms.map(() => new Set());
  for (const [i,r] of rooms.entries()) {
    requireFloor(r.id===i && cells[index(r)]===tile.floor, 'Invalid room '+i);
    for (const other of rooms.slice(0,i)) {
      requireFloor(Math.abs(other.x-r.x)>other.rx+r.rx || Math.abs(other.z-r.z)>other.rz+r.rz,
        'Overlapping rooms '+r.id+' and '+other.id);
    }
  }

  for (const {a,b,path} of edges) {
    requireFloor(Number.isInteger(a) && Number.isInteger(b) && links[a] && links[b] &&
      a!==b && !links[a].has(b), 'Invalid or duplicate edge');
    links[a].add(b); links[b].add(a);
    requireFloor(path.length>1 && index(path[0])===index(rooms[a]) &&
      index(path.at(-1))===index(rooms[b]), 'Mismatched route endpoints');
  }
  const seen = new Set([entry.id]);
  for (const id of seen) for (const other of links[id]) seen.add(other);
  requireFloor(seen.size === rooms.length, 'Disconnected graph');
  requireFloor(edges.length >= rooms.length, 'No alternate loop');
  requireFloor(links[prize.id].size === 1, 'Reward lost its dead end');

  const walk = new Uint8Array(w*h), padded = new Uint8Array(w*h);
  let travel = 0, bridges = 0, gaps = 0;
  for (const [i,c] of cells.entries()) {
    requireFloor(Number.isInteger(c) && c>=0 && c<=3, 'Unknown tile');
    if (c === tile.bridge) bridges++;
    if (c === tile.gap) gaps++;
    if (c === tile.floor || c === tile.bridge) { walk[i]=1; travel++; }
  }
  if (theme !== 'cathedral') requireFloor(gaps && bridges,'No exposed gap or bridge');

  // Test every walkable tile. Then erode the walk mask by a one-tile border
  // and require each planned centreline to survive, even when a detour exists.
  const raw = flood(w,h,walk,index(entry));
  requireFloor(raw.count === travel, 'Disconnected walkable tiles');
  for (let z=1; z<h-1; z++) for (let x=1; x<w-1; x++) {
    const i=x+w*z;
    padded[i]=walk[i-w-1]&walk[i-w]&walk[i-w+1]&walk[i-1]&walk[i]&walk[i+1]&
               walk[i+w-1]&walk[i+w]&walk[i+w+1];
  }
  const clear = flood(w,h,padded,index(entry));
  for (const room of rooms) requireFloor(clear.parent[index(room)] >= 0, 'No clearance to room '+room.id);
  for (const {a,b,path} of edges) for (const [i,p] of path.entries()) {
    const q = path[i-1];
    requireFloor(!q || Math.abs(q.x-p.x)+Math.abs(q.z-p.z)===1,'Broken route sample');
    requireFloor(clear.parent[index(p)] >= 0, `Narrow route ${a} to ${b} at ${p.x},${p.z}`);
  }
  for (let dz=-3; dz<=3; dz++) for (let dx=-3; dx<=3; dx++)
    requireFloor(cells[index({ x:boss.x+dx, z:boss.z+dz })]===tile.floor, 'Unsafe guardian footprint');
  for (const stairs of [entry,exit])
    requireFloor(Math.hypot(stairs.x-boss.x,stairs.z-boss.z)>17, 'Guardian too close to stairs');

  const route = [];
  for (let i=index(exit); ; i=clear.parent[i]) {
    route.push({x:i%w, z:Math.floor(i/w)});
    if (i===index(entry)) break;
  }
  return { route:route.reverse(), travel, bridges, gaps, loops:edges.length-rooms.length+1 };
}

// Cast from a high piece of scenery back along the viewing direction to
// the chosen head plane. Test conservatively on the live collision grid.
export function obscures(floor, point, toCamera, eye) {
  if (![point.x,point.y,point.z,toCamera.x,toCamera.y,toCamera.z,eye].every(Number.isFinite)
      || toCamera.y<=0) throw new RangeError('Expected finite coordinates and a camera above the floor');
  if (point.y <= eye) return false;
  const t = (point.y-eye)/toCamera.y;
  const x = Math.floor(point.x-toCamera.x*t), z = Math.floor(point.z-toCamera.z*t);
  if (x<0 || x>=floor.width || z<0 || z>=floor.height) return false;
  const cell=floor.cells[x+z*floor.width];
  return cell===tile.floor || cell===tile.bridge;
}
