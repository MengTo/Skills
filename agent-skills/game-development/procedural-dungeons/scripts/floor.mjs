// Compact teaching generator. All coordinates are integer cell indices.
// Convert to metres at a cell centre with (x + .5, z + .5) at the renderer boundary.
export const themes = ['cave', 'dungeon', 'crypt', 'cathedral', 'catacombs'];
export const tile = Object.freeze({ wall: 0, floor: 1, bridge: 2, gap: 3 });

function randomFor(identity, purpose) {
  // Include the complete serialized values, including the high digits of depth.
  let s = 5381;
  for (const c of JSON.stringify([identity, purpose])) s = (Math.imul(s, 33) ^ c.codePointAt(0)) >>> 0;
  return n => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return Math.floor((s / 2**32) * n);
  };
}

function graph() {
  const rooms = [], edges = [];
  function add(x, z, role = 'hall') {
    const id = rooms.length;
    rooms.push({ id, x, z, role });
    return id;
  }
  function link(a, b, radius = 2) { edges.push({a,b,radius}); }
  return { rooms, edges, add, link };
}

// Place a cycle across the channel before growing a tree off either shore.
// Mark the prize room immediately and never grow new routes through it.
function banks(g, n, rand) {
  const used = new Map();
  const pitch = 22;
  function add(x,z,role) {
    const id = g.add((x-0.5)*pitch, z*pitch, role);
    used.set(x+','+z, id);
    return id;
  }
  const a = add(0,0), b = add(1,0), c = add(1,1), d = add(0,1);
  g.link(a,b); g.link(b,c); g.link(c,d); g.link(d,a);
  const prize = add(-1,0,'treasure');
  g.link(a,prize,1);
  const limit = Math.ceil(Math.sqrt(n)/2);
  const near = [[1,0],[-1,0],[0,1],[0,-1]];
  while (g.rooms.length < n) {
    const candidates = [];
    for (const [key,id] of used) {
      if (id === prize) continue;
      const [x,z] = key.split(',').map(Number);
      for (const [dx,dz] of near) {
        const u = x+dx, v = z+dz;
        if (Math.abs(u-0.5) > limit || Math.abs(v-0.5) > limit || used.has(u+','+v)) continue;
        candidates.push([id,u,v]);
      }
    }
    if (!candidates.length) throw new Error('No space for the requested bank layout');
    const [from,u,v] = candidates[rand(candidates.length)];
    g.link(from, add(u,v), rand(3) ? 2 : 1);
  }
  // Choose the longest west-to-east route in graph hops. A spur remains optional.
  let best = -1;
  for (const start of g.rooms) {
    if (start.x >= 0 || start.id === prize) continue;
    const distances = new Map([[start.id,0]]);
    for (const [id,distance] of distances) {
      for (const {a,b} of g.edges) {
        const other = id === a ? b : id === b ? a : undefined;
        if (other !== undefined && !distances.has(other)) distances.set(other,distance+1);
      }
    }
    for (const end of g.rooms) if (end.x > 0 && distances.get(end.id) > best) {
      best = distances.get(end.id);
      g.entry = start.id; g.exit = end.id;
    }
  }
}

function nave(g, n, rand) {
  const length = Math.ceil(n/2);
  for (let i = 0; i < length; i++) {
    g.add(i*20,0,'nave');
    if (i) g.link(i-1,i,3);
  }
  g.entry = 0; g.exit = length-1;
  const side = rand(2) ? -1 : 1;
  const chapel = (i,s,role='chapel') => {
    const id = g.add(20*i,21*s,role);
    g.link(i,id,1);
    return id;
  };
  g.link(chapel(1,side),chapel(2,side),1);
  chapel(1,-side,'treasure');
  const choices = [];
  for (let i = 2; i < length-1; i++) {
    choices.push([i,-side]);
    if (i > 2) choices.push([i,side]);
  }
  while (g.rooms.length < n) chapel(...choices.splice(rand(choices.length),1)[0]);
}

function ring(g, n, rand) {
  const count = Math.max(6,2*Math.floor(n/3));
  const radius = Math.ceil(3.65*count);
  const phase = rand(count);
  const point = (i,r) => [Math.round(r*Math.cos(2*Math.PI*i/count)),
                          Math.round(r*Math.sin(2*Math.PI*i/count))];
  for (let i = 0; i < count; i++) g.add(...point(i,radius),'ossuary');
  for (let i = 0; i < count; i++) g.link(i,(i+1)%count);
  g.link(0,count/2,1);
  for (let j = 0; g.rooms.length < n; j++) {
    const i = (phase+j)%count;
    g.link(i,g.add(...point(i,radius+21),j ? 'vault' : 'treasure'),1);
  }
  g.entry = 1; g.exit = 1+count/2;
  g.shaft = radius - 8;
}

function route(a,b,theme,rand) {
  const path = [{x:a.x,z:a.z}];
  const dx = b.x-a.x, dz = b.z-a.z;
  const d = Math.hypot(dx,dz);
  const bend = theme === 'cave' ? rand(9)-4 : 0;
  // Fill an orthogonal step at each diagonal. A four-way search can follow every turn.
  const steps = Math.ceil(d*2);
  for (let i = 1; i <= steps; i++) {
    const t = i/steps, k = Math.sin(Math.PI*t)*bend/d;
    const x = Math.round(a.x+dx*t-dz*k), z = Math.round(a.z+dz*t+dx*k);
    if (path.at(-1).x !== x) path.push({x,z:path.at(-1).z});
    if (path.at(-1).z !== z) path.push({x,z});
  }
  return path;
}

export function buildFloor({theme='cave',seed=7,entrance='west',depth=3,rooms=16} = {}) {
  if (!themes.includes(theme)) throw new RangeError('Unknown theme');
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(depth) || depth < 1 ||
      typeof entrance !== 'string' || !entrance.trim()) throw new TypeError('Invalid floor identity');
  if (!Number.isInteger(rooms) || rooms < 8 || rooms > 42) throw new RangeError('Choose 8 to 42 rooms');

  const key = JSON.stringify(['guide-v1',theme,seed,entrance,depth,rooms]);
  const plan = randomFor(key,'plan'), rock = randomFor(key,'rock');
  const g = graph();
  if (theme === 'cathedral') nave(g,rooms,plan);
  else if (theme === 'catacombs') ring(g,rooms,plan);
  else banks(g,rooms,plan);

  const entry = g.rooms[g.entry], exit = g.rooms[g.exit];
  entry.role = 'entry'; exit.role = 'descent';
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const candidates = g.rooms.filter(r => r.role !== 'treasure' &&
    Math.min(distance(entry,r),distance(exit,r)) > 17);
  candidates.sort((a,b) => distance(b,entry)-distance(a,entry));
  if (!candidates.length) throw new Error('No safe guardian site');
  candidates[0].role = 'guardian';

  // Translate exactly once, then share this integer grid with the editor and simulation.
  const ox = 10 - Math.min(...g.rooms.map(r => r.x));
  const oz = 10 - Math.min(...g.rooms.map(r => r.z));
  for (const r of g.rooms) {
    r.x += ox; r.z += oz;
    r.rx = r.role === 'guardian' ? 7 : 4 + rock(3);
    r.rz = r.role === 'guardian' ? 6 : 4 + rock(3);
  }
  const width = 11 + Math.max(...g.rooms.map(r => r.x));
  const height = 11 + Math.max(...g.rooms.map(r => r.z));
  const cells = new Uint8Array(width*height);
  const phase = rock(100)/10;
  for (let z = 2; z < height-2; z++) for (let x = 2; x < width-2; x++) {
    const dx = x-ox, dz = z-oz;
    const gap = theme === 'cathedral' ? false :
      theme === 'catacombs' ? Math.hypot(dx,dz) <= g.shaft :
      theme === 'dungeon' ? Math.abs(dx) <= 5 && dz >= -7 && dz <= 29 :
      theme === 'crypt' ? Math.abs(dx) <= 3 :
      Math.abs(dx-2*Math.sin(z/8+phase)) <= 4 + rock(2);
    if (gap) cells[x+z*width] = tile.gap;
  }
  for (const e of g.edges) {
    e.path = route(g.rooms[e.a],g.rooms[e.b],theme,rock);
    for (const p of e.path) for (let j = -e.radius; j <= e.radius; j++)
      for (let i = -e.radius; i <= e.radius; i++) {
        const k = p.x+i+(p.z+j)*width;
        cells[k] = cells[k] >= tile.bridge ? tile.bridge : tile.floor;
      }
  }
  for (const r of g.rooms) {
    for (let j = -r.rz; j <= r.rz; j++) {
      // A complete interval through x=0 prevents noisy single-tile islands.
      // Even a ragged end row overlaps its neighbour. Keep a dry central pad.
      let left = r.rx, right = r.rx;
      if (theme === 'cave') {
        const span = Math.round(r.rx*Math.sqrt(1-(j/(r.rz+0.35))**2));
        const extent = () => Math.min(r.rx, Math.max(Math.abs(j)<=3 ? 3 : 1, span+rock(3)-1));
        left = extent(); right = extent();
      } else if (theme === 'crypt' || theme === 'catacombs') {
        left = right = r.rx-Math.max(0, Math.abs(j)-r.rz+2);
      }
      for (let i = -left; i <= right; i++) cells[r.x+i+(r.z+j)*width] = tile.floor;
    }
  }
  return { key, theme, width, height, cells, rooms: g.rooms, edges: g.edges };
}

// A separate stream lets artists revise dressing without moving a stair or changing a route.
export function accents(floor, edition = 1) {
  const rand = randomFor(floor.key,['accents',edition]);
  return floor.rooms.map(r => ({ id:r.id, variation:rand(8), tint:rand(100) }));
}
