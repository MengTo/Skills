import { buildFloor, tile } from './floor.mjs';
import { verify } from './verify.mjs';

const [theme='cave', seed='41', rooms='17', depth='3', mode] = process.argv.slice(2);
const map = buildFloor({ theme, seed:Number(seed), rooms:Number(rooms), depth:Number(depth) });
const result = verify(map);
const { route, ...stats } = result;
if (mode === '--json') {
  console.log(JSON.stringify({ ...map, cells:Array.from(map.cells), route }));
} else if (mode === '--svg') {
  console.log(draw(map, result));
} else {
  console.log(map.key, '·',map.width+' × '+map.height,'·',route.length-1,'steps to descent',stats);
  console.table(map.rooms.filter(r => ['entry','descent','treasure','guardian'].includes(r.role)));
}

// Each row becomes horizontal runs instead of a separate element for every tile.
function layer({width:w, height:h, cells}, value) {
  const runs = [];
  for (let z=0; z<h; z++) for (let x=0; x<w;) {
    if (cells[x+z*w]!==value) { x++; continue; }
    const start = x;
    while (x<w && cells[x+z*w]===value) x++;
    runs.push(`M${start} ${z}h${x-start}v1H${start}z`);
  }
  return runs.join('');
}

function draw(f, {route, loops, travel, bridges}) {
  const scale = Math.min(730/f.width, 422/f.height);
  const tx = 419-scale*f.width/2, ty = 377-scale*f.height/2;
  const where = r => [tx+scale*(r.x+0.5),ty+scale*(r.z+0.5)];
  const markers = { entry:['E','#80e3ca'], descent:['D','#83ccff'], guardian:['G','#ff9475'], treasure:['T','#ffd58a'] };
  function pin(x,y,role) {
    const [letter, color]=markers[role];
    return `<g transform="translate(${x} ${y})"><circle r="13" fill="#10191e" stroke="${color}" stroke-width="2.5"/><text y="5" fill="${color}" font-size="15" font-weight="bold" text-anchor="middle">${letter}</text></g>`;
  }
  const dots = f.rooms.map(r => markers[r.role] ? pin(...where(r),r.role) : '').join('');
  const legend = Object.keys(markers).map((role,i) => {
    const x=845+(i%2)*187,y=228+Math.floor(i/2)*54;
    return pin(x,y,role)+`<text x="${x+26}" y="${y+7}" font-size="20">${role[0].toUpperCase()+role.slice(1)}</text>`;
  }).join('\n');
  const stats = [['Walkable cells',travel], ['Bridge cells',bridges],
    ['Independent loops',loops], ['Steps with clearance',route.length-1]];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="630" viewBox="0 0 1280 630" role="img" aria-labelledby="title desc">
<title id="title">${f.theme} with ${f.rooms.length} rooms</title>
<desc id="desc">A route checked against a three-cell-wide footprint takes ${route.length-1} steps from the entry to the descent. The guardian and treasure have separate markers.</desc>
<defs><pattern id="grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M21 0H0V21" stroke="#1d2b32" fill="none"/></pattern></defs>
<rect width="1280" height="630" fill="#10191e"/>
<g fill="#f5eddb" font-family="Arial, sans-serif">
<text x="50" y="51" font-size="16" letter-spacing="3" fill="#dec795">RAIN HOLLOW   /   03     PROCEDURAL DUNGEONS</text>
<text x="50" y="112" font-size="46" font-family="Georgia,serif">A route with room to move</text>
<text x="1230" y="107" font-size="19" text-anchor="end" fill="#abc0cb">${theme.toUpperCase()}   /   Seed ${Number(seed)}   /   Depth ${Number(depth)}   /   ${f.rooms.length} rooms</text>
<path d="M50 147H1230" stroke="#3a484d"/>
<rect x="50" y="168" width="738" height="422" fill="url(#grid)"/>
<g transform="translate(${tx} ${ty}) scale(${scale})" shape-rendering="crispEdges">
<path d="${layer(f,tile.gap)}" fill="#266080"/>
<path d="${layer(f,tile.floor)}" fill="#465961"/>
<path d="${layer(f,tile.bridge)}" fill="#b29364"/>
</g>
<polyline points="${route.map(p => where(p).map(v=>v.toFixed(1)).join(',')).join(' ')}" stroke="#80e3ca" stroke-width="3" stroke-linejoin="round" fill="none"/>
${dots}
${legend}
<path d="M825 331H1230" stroke="#3a484d"/>
${stats.map(([k,v],i) => `<text x="830" y="${380+46*i}" font-size="20" fill="#abc0cb">${k}</text><text x="1225" y="${380+46*i}" font-size="22" text-anchor="end">${v}</text>`).join('\n')}
<path d="M830 575h37" stroke="#80e3ca" stroke-width="3"/>
<text x="883" y="582" font-size="19" fill="#80e3ca">Path after removing the edges</text>
</g></svg>`;
}
