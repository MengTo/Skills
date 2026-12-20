import { clock, HZ, hook, replay } from './encounter.mjs';

const inputs = ['hold', 'dodge', 'block', 'sidestep', 'door'];
const colors = { hit: '#ff9475', block: '#b8b8ff', dodge: '#80e3ca', cover: '#ffd58a', miss: '#83ccff' };
const label = { hold: 'Stand still', dodge: 'Roll through', block: 'Raise shield', sidestep: 'Step aside', door: 'Close gate' };

function diagram() {
  const x = metres => 308 + 105 * metres;
  const rows = inputs.map((key, i) => {
    const { outcome, reach, events } = replay(key);
    const c = colors[outcome], target = x(5), end = x(reach);
    const hit = events.find(e => e.kind === 'hit');
    const text = hit ? `−${hit.damage} HP + pull` : `${outcome[0].toUpperCase() + outcome.slice(1)} · 0 dmg`;
    return `<g transform="translate(0 ${250+i*68})">
    <text x="50" y="7" font-size="21">${label[key]}</text>
    <path d="M308 0H${x(hook.distance)}" stroke="#405058" stroke-dasharray="4 5"/>
    <path d="M308 0H${end}" stroke="${c}" stroke-width="3"/>
    <path d="M${end-13} -6l13 6 -13 6" fill="none" stroke="${c}" stroke-width="3"/>
    <circle cx="308" r="11" fill="#253338" stroke="#dec795" stroke-width="2"/>
    <path d="M305 -5l7 5 -7 5z" fill="#dec795"/>
    ${key === 'door' ? `<path d="M${end} -20v40m7 -40v40" stroke="#ffd58a" stroke-width="4"/>` : ''}
    ${key === 'sidestep' ? `<path d="M${target} -6v-13" stroke="${c}" stroke-width="2"/>` : ''}
    <circle cx="${target}" cy="${key==='sidestep'?-22:0}" r="10" fill="${key==='hold'?c:'#10191e'}" stroke="${c}" stroke-width="2"/>
    ${key === 'block' ? `<path d="M${target-15} -14q-9 14 0 28" stroke="${c}" stroke-width="5" fill="none"/>` : ''}
    ${key === 'dodge' ? `<path d="M${target-21} -7q21 -22 42 0" fill="none" stroke="${c}" stroke-width="2"/>` : ''}
    <text x="1040" y="7" font-size="20" fill="${c}">${text}</text>
    </g>`;
  });
  const ticks = [0,1,2,3,4,5,6,6.5].map(m =>
    `<path d="M${x(m)} 211V552" stroke="#26343b"/><text x="${x(m)}" y="203" text-anchor="middle" font-size="16" fill="#9eafb7">${m}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="630" viewBox="0 0 1280 630" role="img" aria-labelledby="title desc">
<title id="title">Five responses to a committed chain attack</title>
<desc id="desc">The player stands five metres away. Only an unguarded hit pulls them. Moving sideways leaves the hook free to miss at 6.5 metres. A gate stops the hook at two metres.</desc>
<rect width="1280" height="630" fill="#10191e"/>
<g fill="#f5eddb" font-family="Arial, sans-serif">
<text x="50" y="51" font-size="16" letter-spacing="3" fill="#dec795">RAIN HOLLOW   /   01     GAME BOSSES</text>
<text x="50" y="112" font-size="46" font-family="Georgia,serif">One throw, five answers</text>
<text x="1230" y="107" text-anchor="end" font-size="19" fill="#9eafb7">${HZ} Hz   /   Player at 5 m</text>
<path d="M50 147H1230" stroke="#3a484d"/>
<text x="50" y="203" font-size="16" letter-spacing="2" fill="#9eafb7">INPUT</text>
<text x="1040" y="203" font-size="16" letter-spacing="2" fill="#9eafb7">RESULT</text>
${ticks.join('\n')}
${rows.join('\n')}
<path d="M50 564H1230" stroke="#3a484d"/>
<text x="50" y="605" font-size="19" fill="#abc0cb">Tick ${clock.lock}   ·   Aim locks</text>
<text x="335" y="605" font-size="19" fill="#abc0cb">${clock.release}   ·   Release</text>
<text x="600" y="605" font-size="19" fill="#abc0cb">${clock.impact}–${clock.last}   ·   Contact window</text>
<text x="1000" y="605" font-size="19" fill="#abc0cb">${clock.ready}   ·   Ready again</text>
</g></svg>`;
}

const option = process.argv[2];
if (option === '--svg') console.log(diagram().replace(/^ +\n/gm, ''));
else if (option) console.log(JSON.stringify(replay(option), null, 2));
else console.table(inputs.map(input => {
  const { outcome, reach, events } = replay(input);
  return { input, outcome, reach, damage: events.find(e => e.damage)?.damage ?? 0,
    pull: events.some(e => e.pull), ready: events.at(-1).tick };
}));
