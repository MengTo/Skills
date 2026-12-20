import { pathToFileURL } from 'node:url';
import { beats, practiceRig } from './hook.mjs';

if (process.argv[2] !== '--svg') {
  console.table(beats.map(({ name, frame, source, game }) =>
    ({ beat: name, frame, source: source.toFixed(4), game, tick: Math.max(0, Math.ceil(60*game-1e-8)) })));
} else {
  const moduleFile = process.argv[3];
  const T = await import(moduleFile ? pathToFileURL(moduleFile).href : 'three');
  const rig = practiceRig(T);
  const gold = '#dec795', cyan = '#80e3ca';
  function arm(beat, i) {
    rig.pose(beat.game);
    const project = v => [Math.round((v.z+0.46*v.x)*84), Math.round(174-71*v.y+12*v.z)];
    const joints = ['Spine','Shoulder','Forearm','Grip'].map(name =>
      project(rig.root.getObjectByName(name).getWorldPosition(new T.Vector3())));
    const color = beat.name === 'Contact' ? cyan : gold;
    return `<g transform="translate(${151+i*242} 177)">
      <path d="M-83 157L83 177M0 13V169" stroke="#324148" stroke-dasharray="4 6"/>
      <polyline points="${joints.join(' ')}" stroke="${color}" fill="none" stroke-width="5" stroke-linejoin="round"/>
      ${joints.map(([x,y],j) => `<circle cx="${x}" cy="${y}" r="${j===3?8:5}" fill="${j===3?color:'#10191e'}" stroke="${color}" stroke-width="2.5"/>`).join('')}
      <text y="205" font-size="20" text-anchor="middle" fill="${color}">${beat.name}</text>
    </g>`;
  }
  const panel = [0,2,3,4,6].map((i,j) => arm(beats[i],j)).join('\n');
  const chart = beats.map(({frame,game,name}) => {
    const a = Math.round(250+frame/119*955), b = Math.round(250+game/2.98*955);
    const color = name==='Contact' ? cyan : gold;
    return `<path d="M${a} 471L${b} 551" stroke="${color}" stroke-width="${name==='Contact'?4:1.5}"/>
    <circle cx="${a}" cy="471" r="5" fill="${color}"/><circle cx="${b}" cy="551" r="5" fill="${color}"/>
    <text x="${a}" y="452" fill="${color}">${frame}</text><text x="${b}" y="589" fill="${color}">${game.toFixed(2)}</text>`;
  }).join('\n');
  console.log(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="630" viewBox="0 0 1280 630" role="img" aria-labelledby="title desc">
<title id="title">How the reference throw fits a playable attack</title>
<desc id="desc">Five poses of the practice rig show the raised hand, forward drive and recoil. The contact at video frame 60 maps to 1.21 seconds of the attack.</desc>
<rect width="1280" height="630" fill="#10191e"/>
<g fill="#f5eddb" font-family="Arial, sans-serif">
<text x="50" y="51" font-size="16" letter-spacing="3" fill="#dec795">RAIN HOLLOW   /   02     VIDEO TO ANIMATIONS</text>
<text x="50" y="112" font-size="46" font-family="Georgia,serif">Keep the contact frame</text>
<text x="1230" y="107" font-size="19" text-anchor="end" fill="${cyan}">2.50 s on film   /   1.21 s in play</text>
<path d="M50 147H1230 M50 409H1230" stroke="#3a484d"/>
${panel}
<path d="M246 471H1210M246 551H1210" stroke="#52626b"/>
<g font-size="18" fill="#abc0cb"><text x="50" y="478">Source · frame</text><text x="50" y="558">Game · seconds</text></g>
<g font-size="19" text-anchor="middle">${chart}</g>
</g></svg>`);
  rig.dispose();
}
