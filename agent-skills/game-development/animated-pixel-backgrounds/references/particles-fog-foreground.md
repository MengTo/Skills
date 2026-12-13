# Particles, fog and the foreground

## Contents
1. Lit-only motes
2. Fireflies
3. Pollen and petals
4. Embers and cinders
5. Out-of-focus specks
6. Mist sheets
7. Foreground vines
8. Foreground chains
9. Reeds, grass tufts and blades
10. The alive table: one preset per scene

---

Ambient particles are not a particle system with emitters and pools. They are fixed
populations (30–120 each) that wrap or respawn forever. Their motion is a formula of time, so they
cost almost nothing and never pile up. The game's general particle system (hits, sparks,
spells) belongs to `pixel-game`.

## 1. Lit-only motes

Dust that is everywhere is noise. Dust that only appears inside the lamp's light is
atmosphere. Keep a list of the lights that exist this frame, and draw a mote only where they reach:

```js
// built in draw(): [x, y, radius, ySquash, strength] in screen px
LIT = [[lampX, lampY + 60, 230, .75, 1.1 * flicker], [winX, winY, 170, .9, .55], [lanX, lanY, 120, 1, .5]];
function warmAt(x, y, Ls) {
  let w = 0;
  for (const [lx, ly, r, sq, k] of Ls) {
    const dx = x - lx, dy = (y - ly) * sq, d2 = (dx * dx + dy * dy) / (r * r);
    if (d2 < 4) w += k * Math.exp(-d2 * 2);
  }
  return w;
}

for (let i = 0; i < 90; i++) motes.push({ x: rnd(-80, W + 80), y: rnd(120, 1060), z: rnd(.85, 1.5), p: rnd(9) });
// update: drift with the wind, sink slowly, wrap
m.x += (gust * 22 - 8 + Math.sin(time * .5 + m.p) * 10) * dt;
m.y += (Math.sin(time * .37 + m.p * 1.3) * 9 + 6) * dt; if (m.y > 1070) m.y = 110;
// draw
const X = wrapX(m.x - cam * m.z), w = warmAt(X, m.y, LIT);
if (w >= .05) { ctx.globalAlpha = Math.min(.9, w * 1.4) * (.6 + .4 * Math.sin(time * 2 + m.p));
  ctx.fillStyle = '#ffd9a0'; ctx.fillRect(snap(X), snap(m.y), m.z > 1.35 ? S * 2 : S, m.z > 1.35 ? S * 2 : S); }
```

In a dark game level, the light map does the same job for free: draw motes plainly, and the
light-map multiply hides the ones outside the light (see `pixel-game-shaders`). Motes there
live 1.6–3.6 s, drift up 4–12 px/s, and are spawned at a per-scene rate.

## 2. Fireflies

Lissajous loops around a home point, blinking on their own clock. They don't travel, they hover:

```js
flies = Array.from({ length: N }, () => ({ hx: rnd(W), hy: rnd(600, 1000), r: rnd(40, 120), sp: rnd(.3, .8), p: rnd(6.28) }));
const x = f.hx + Math.cos(time * f.sp + f.p) * f.r + Math.sin(time * 2.3 + f.p) * 12;
const y = f.hy + Math.sin(time * f.sp * 1.6 + f.p) * f.r * .45;
const a = Math.max(0, Math.sin(time * 1.4 + f.p * 3));        // dark half the time: they blink
cell(x, y, '#e8ff9a') at alpha a; glowDot(x / 4, y / 4, 4, 'rgba(200,255,120,1)', a * .7);
```

5 fireflies make a quiet glade, 12 a busy one. Colour `#d8ff8a` to `#fff2a0`; a cool scene can
use pale cyan (wisps) with the same motion.

## 3. Pollen and petals

```js
// spawn at `rate` per frame across the top half; life 2.5-5 s
p = { x: rnd(W), y: rnd(-20, H * .6), vx: rnd(-12, 12), vy: rnd(4, 14), life: rnd(2.5, 5), t: 0 };
p.x += (p.vx + gust * 26) * dt + Math.sin(time * 1.7 + p.y * .01) * 6 * dt; p.y += p.vy * dt;
alpha = Math.sin(Math.PI * p.t / p.life) * .7;               // fades in and out: no popping
```

Pollen is a 1-cell warm dot (`#ffe8a8`). Petals are 2x1 cells, flipping between 4 frames
stepped at 6–8 fps (wide, narrow, a 1 px edge, narrow), and falling faster (`vy 20–40`).

## 4. Embers and cinders

```js
// 90 cinders, depth z .5-3.4 (big ones near); respawn at a fire or across the bottom
c = { x, y, z: rnd(.5, 3.4), vy: -rnd(18, 70), w: rnd(6.28), life: rnd(3, 7), t: 0 };
c.y += c.vy * (.6 + .3 * c.z) * dt;
c.x += Math.sin(time * 1.4 + c.w) * 22 * dt;
const u = c.t / c.life, a = Math.sin(Math.PI * u) * (.55 + .45 * Math.sin(time * 9 + c.w * 5));   // flicker as it rises
size = c.z > 2.4 ? 5 : c.z > 1.4 ? 3 : 2;  colour lerp('#ffc070' -> '#ff8a3c', u);
X = c.x + pointerParallax * c.z * 10;      // near embers move more with the pointer
glowDot(X / 4, c.y / 4, size * 1.6 / 4, 'rgba(255,150,70,1)', a * .7);
```

In a game level: `ember` in the alive table is the spawn rate per frame (.22 is a smouldering
room, 1 a burning one).

## 5. Out-of-focus specks

A few big soft squares in front of everything, falling slowly. They read as rain or dust right
in front of the lens:

```js
for (let i = 0; i < 34; i++) specks.push({ x: rnd(W), y: rnd(H), z: rnd(1.4, 2.1), p: rnd(6), v: rnd(20, 60), big: i % 5 === 0 });
s.y += s.v * dt; s.x += (gust * 40 - 34 + Math.sin(time * .7 + s.p) * 14) * dt;   // respawn at the top
alpha = (s.big ? .1 : .16) * (.6 + .4 * Math.sin(time * 1.6 + s.p)); size = s.big ? 3 * S : 2 * S; colour '#e8eef8'
```

## 6. Mist sheets

A sheet is seven wide radial blobs, flattened, drifting and swelling on their own clocks:

```js
function mist(y, speed, a, parallax, seed, rgb, squash = .2) {
  for (let k = 0; k < 7; k++) {
    const w = 620 + (k * 97 + seed * 53) % 380;                                          // 620-1000 wide
    const x = ((((k * 430 + seed * 211 + time * speed) % (W + 1400)) + W + 1400) % (W + 1400)) - 700 + parallax;
    const yy = y + Math.sin(time * .35 + k * 1.7 + seed) * 14;                            // rises and falls
    const g = ctx.createRadialGradient(x, yy, 0, x, yy, w);
    g.addColorStop(0, `rgba(${rgb},${a * (.75 + .25 * Math.sin(time * .5 + k + seed))})`);   // swells
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.setTransform(1, 0, 0, squash, 0, yy * (1 - squash));                              // flatten about yy
    ctx.fillStyle = g; ctx.fillRect(x - w, yy - w, w * 2, w * 2);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
// between the depths, not on top of everything:
mist(WATER_Y * S + 4, 10, .08, -cam * .6, 1, '96,116,170', .1);   // hugging the far waterline, behind the stage
mist(H - 140, -18, .1, -cam * 1.2, 2, '110,126,172', .13);         // over the near floor
mist(H + 20, 30, .17, -cam * 2, 3, '88,102,146', .18);             // across the bottom edge, in front
```

**Height.** A sheet's half-height is `w * squash`. At `.2`, a 1000 px blob is 400 px tall and
hazes everything between the floor and the far bank. That is what made the starter's canal look
like a flat blue plaza until the squash came down to .1–.13.

Fog colour per mood (0–1 rgb, multiply by 255): cold night `[.5, .62, .95]` at .5, warm dusk
`[1, .84, .8]` at .62, toxic `[.55, .85, .5]`, ash `[.7, .66, .62]`. On a painterly title
screen use three sheets: `(820, 14, .16)`, `(900, -22, .2)`, `(1010, 34, .26)` (y, speed, alpha).

## 7. Foreground vines

Hanging strands near the camera (z ≈ 2.2), drawn cell by cell from a chain of segments:

```js
const FVINE = [{ x: 150, n: 20, ph: 1 }, { x: 236, n: 11, ph: 3.2 }, { x: 1790, n: 13, ph: 5 }];
const gu = 1 + .6 * gust + kick * 4;
for (const v of FVINE) {
  let x = v.x - cam * ZF, y = -9 + pointerY * -20; const pts = [[x, y]];
  for (let i = 0; i < v.n; i++) {
    const a = .1 * gu * Math.pow((i + 1) / v.n, 1.2) *                    // stiff at the top, free at the tip
              (Math.sin(time * .75 + v.ph - i * .28) + .4 * Math.sin(time * 1.9 + v.ph * 2 - i * .5))
              + Math.sin(i * 1.7 + v.ph) * .12;                             // a fixed kink per segment: not a rope
    x += Math.sin(a) * 20; y += Math.cos(a) * 20; pts.push([x, y]);
  }
  /* stem: 7 snapped cells per segment, 2 cells wide in the upper half
     leaves at every point, alternating sides: 7 cells long, widths [1,1.5,2,2,1.5,1,.5],
     angle side*(.9 + .25 sin(1.3t + i + ph)), lit side FV[2..3], shadow side FV[0..1],
     and ONE rim cell row on the lit edge: warm if a lamp is near, else a moonlit green */
}
```

A foreground silhouette has to be readable without becoming the subject:
- near-black body (`#070b0b` to `#386244`), one rim colour (`#73a374` moon, `#c07c46` near a lamp). One
  step darker (`#2c4e38` lit side, rim `#5b8a62`) and strands hanging over a dark wall vanished in review
- at the frame edges, never across the focal point
- best of all, hanging in front of something bright (a lit window), where its shape reads for free

For a painted plate whose foreground vines are painted, slice each strand into 3 px rows and
lag each row (`off = (sin(t*w + p - .17j) * amp * g + lean + kick * sin(6t + p - .22j)) * d * (.3 + .7t)`),
with the kick decaying by `exp(-1.4dt)` when something passes.

## 8. Foreground chains

Links are **upright pixel sprites placed along the swinging curve**. The positions sway; the
pixels never rotate. Swing angles stay under about .2 rad, so upright links look right.

```js
const LINK = 24, FCHAIN = [{ x: 330, n: 7, A: .05, w: .8, ph: 0 }, { x: 1660, n: 9, A: .042, w: .66, ph: 2 }];
const chainA = (c, i, gu) => c.A * gu * Math.pow((i + 1) / c.n, .8) *
  (Math.sin(time * c.w + c.ph - i * .16) + .3 * Math.sin(time * c.w * 2.6 + c.ph - i * .3)) * 2.2;

// sprites in cells, built once. Role per cell: 2 rim (faces up-left into air), 0 shadow (faces down-right), 1 body
const linkCells = face => {
  const on = (x, y) => face ? (x / 3.1) ** 2 + (y / 5.4) ** 2 <= 1 && (x / 1.2) ** 2 + (y / 3.1) ** 2 > 1   // ring 7x11, walls 2 thick
                            : x >= -1 && x <= 0 && Math.abs(y) <= 5 && !(Math.abs(y) === 5 && x === 0);     // bar 2x11
  const out = [];
  for (let y = -6; y <= 6; y++) for (let x = -4; x <= 4; x++) if (on(x, y))
    out.push([x, y, !on(x - 1, y) || !on(x, y - 1) ? 2 : !on(x + 1, y) || !on(x, y + 1) ? 0 : 1]);
  return out;
};
const LINK_FACE = linkCells(true), LINK_EDGE = linkCells(false);

let x = c.x - cam * ZF, y = -12;
for (let i = 0; i < c.n; i++) {
  const a = chainA(c, i, gu), nx = x + Math.sin(a) * LINK, ny = y + Math.cos(a) * LINK;
  const mx = snap((x + nx) / 2), my = snap((y + ny) / 2), rim = warmAt(mx, my) > .18 ? '#c07c46' : '#62719c';
  for (const [cx, cy, role] of i % 2 ? LINK_EDGE : LINK_FACE) { ctx.fillStyle = role === 2 ? rim : ['#06070c', '#1b2030'][role]; ctx.fillRect(mx + cx * S, my + cy * S, S, S); }
  x = nx; y = ny;
}
// a broken shackle on the last link, and a bead that swells and drops every 1.8-2.5 s
```

**What went wrong first.** The links were drawn as rings 1 cell thick, rotated cell by cell
along each link's angle, with a bright edge (`#7787b4`) on a whole side, 11 and 15 links long.
At 1:1 they were chains. At full frame they were two thin bright zigzags from the top edge to
mid-frame, which read as glitch lines or lightning. The fix had four parts:
- walls 2 cells thick
- a dark body (`#1b2030`)
- one dimmer rim colour on the up-left faces only
- 7 and 9 links

Against a night sky, the body still needs to be a step above black. The rim is what reads.

## 9. Reeds, grass tufts and blades

```js
// bottom corners, in front: 16 clumps of 5 blades, heights 7-19 cells
const k = (Math.sin(time * 1.9 + r.p + b * 1.3) * .5 + gust * .7) * .09;     // + push * .2 when something brushes it
for (let j = 0; j < h; j++) fillRect(snap(bx + k * j * j * S * .5), H + S - (j + 1) * S, j < h * .5 ? 2 * S : S, S);
```

The `j²` curve bends each blade from its root. Linear bending reads as a leaning stick.

## 10. The alive table

Keep one object per scene and let the code read it. A new scene is then a table edit:

```js
const ALIVE = {
  // a flooded crypt
  crypt:   { wet: .24, vines: 9,  fg: 10, tufts: 12, ember: .22, drips: 4, rumble: 1, fog: [.5, .62, .95], fogA: .5,  lamps: 2, chains: 4 },
  // a garden at dusk
  garden:  { wet: .17, vines: 16, fg: 12, tufts: 22, drips: 0, pollen: .5, flies: 5,  fog: [1, .84, .8], fogA: .62, petals: 1 },
  // a deep wood at night
  wood:    { wet: .2,  vines: 14, fg: 12, tufts: 24, pollen: .6, flies: 12, fog: [.6, .8, .7], fogA: .6 },
  // a drowned street in a storm
  street:  { wet: .45, vines: 6,  fg: 8,  tufts: 6,  drips: 8, rain: 640, storm: 1, fog: [.5, .62, .95], fogA: .45, lamps: 3, chains: 2 },
};
```

Keys and what they drive:

| key | meaning |
|---|---|
| `wet` | floor reflection alpha (×1.9 in the composite) |
| `vines`, `fg`, `tufts` | counts of hanging strands, front silhouettes (at z 1.3 and 1.62), grass tufts |
| `pal`, `fpal`, `tpal` | palettes for vines, foreground and tufts |
| `ember`, `ecol` | ember spawn rate per frame and colour |
| `drips` | leak sites (placed on ceilings/arches from the level data) |
| `rumble` | ceiling rumble with grit |
| `fog`, `fogA` | fog colour and strength (also the ambient light-map tint) |
| `flies`, `fcol` | firefly count and colour |
| `pollen`, `pcol`, `petals` | pollen rate and colour, petals on/off |
| `chains`, `lamps` | hanging chains and swinging lamps |
| `storm` | lightning on |
| `rain` | rain drop count |

Ambient light per scene kind (for a light map: 128 grey = unlit): sky scenes neutral 128, caves
darker and tinted toward the fog colour. Details in `pixel-game-shaders`.
