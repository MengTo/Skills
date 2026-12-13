# Weather: rain, splashes, pours, leaks, drips

Everything that falls and lands. All of it obeys the same three rules:
- It falls at a **depth**, and is drawn in the weather pass for that depth.
- It lands on **something in the picture**: the far water, a roof, a sill, the floor in front.
- What it leaves behind depends on **what it landed on**: rings only on water and in puddles,
  puffs on roofs, beads everywhere.

## Contents
1. Wind
2. Rain drops: population, motion, wrap
3. Landing by depth, and catch lines
4. Drawing rain: two passes, batched paths, warm-lit drops
5. Splashes: beads, rings, puffs
6. Pours
7. Leaks
8. Drips from swinging things
9. Variants: snow, ash, petals, rain on a painted title screen

---

## 1. Wind

```js
gust = Math.sin(time * .31) * .6 + Math.sin(time * .83 + 1) * .4;   // -1..1, about 20 s swells
const slant = () => -.16 + gust * .07;                               // dx per px of fall (negative = blows left)
```

In a game level, offset the phase for variety (`sin(t*.31 + 1.3)`). Everything else that moves
with the weather reads this one value.

## 2. Rain drops

```js
function newDrop(r, fromTop) {
  const z = .5 + Math.pow(R(), 1.25);              // .5 .. 1.5, biased far: far rain is denser
  const fat = z > .82 && R() < .15;                // fat drops only in front: they carry the splashes
  return Object.assign(r, {
    x: rnd(-200, W + 400),                         // wide: slant and parallax both shift it
    y: fromTop ? rnd(-160, -10) : rnd(-160, 1000), // first fill is spread over the screen
    z, fat,
    v: (fat ? rnd(620, 880) : rnd(1250, 1850)) * (.55 + z * .45),
    l: fat ? rnd(9, 15) : rnd(22, 50) * (.55 + z * .5),
  });
}
for (let i = 0; i < 640; i++) rain.push(newDrop({}, false));

const wrapX = X => ((X + 80) % (W + 160) + W + 160) % (W + 160) - 80;
const rainX = r => wrapX(r.x + r.y * slant() * (.7 + .3 * r.z) - cam * r.z);
```

Counts: 640 on a full 1920x1080 storm, 250 for rain seen only through a window of the picture
(say a 400 px wide gap). Use the random generator you seeded (`mulberry32`) so `__step` is
repeatable.

## 3. Landing by depth

The landing row depends on the drop's depth, so near rain lands lower on screen than far rain.
That is what places it in the scene. Under a roof, a mid-depth drop lands on the roof:

```js
// [x0, x1, y] in stage plate pixels: tops of things in the mid layer
const CATCH = [[0, 193, 32], [546, 719, 98], [395, 405, 184], [248, 256, 287], [502, 510, 287]];

function landOf(r, X) {                                   // X = drop's screen x now
  if (r.z < .82)                                          // far: on the far water, 50 px band by depth
    return [WATER_Y * S + 8 + (r.z - .5) / .32 * 50, 'water'];
  if (r.z < 1.12) {                                       // mid: a roof if under one, else the near water
    const px = (X + cam * ZS - SX0) / S;                  // screen -> stage plate x
    for (const [x0, x1, y] of CATCH) if (px >= x0 && px <= x1) return [y * S, 'obj'];
    return [WATER_Y * S + 62 + (r.z - .82) / .3 * 96, 'water'];
  }
  return [QUAY_Y * S + 12 + (r.z - 1.12) / .38 * 168, 'floor'];   // near: the floor in front
}

// in update()
for (const r of rain) {
  r.y += r.v * dt;
  const X = rainX(r), [ly, kind] = landOf(r, X);
  if (r.y >= ly) {
    if (r.fat || R() < .55) {                                       // not every drop splashes
      const wet = kind === 'water' || (kind === 'floor' && inPuddle(stageX(X), ly / S));
      splash(X + cam * r.z, ly, r.z, kind, r.fat && kind !== 'obj', wet);
    }
    newDrop(r, true);
  }
}
```

For a painted title screen with a big object in the middle (a statue, a ship), use a
polyline instead of flat catch lines. Mid drops land on the polyline's height at their x plus
`max(0, z - .82) * 110`. Behind it the far floor is `905 + (z - .5) * 150`, in front the near
floor `1004 + (z - 1.12) * 330`.

## 4. Drawing rain

Two passes, so the stage plate hides the far rain:

```js
weather(0, ...)  // after the backdrop: z < .82 and everything that fell from the backdrop
/* stage plate */
weather(1, ...)  // after the floor reflection: z >= .82
```

Batch the strokes into one `Path2D` per band and stroke three times; 640 separate `stroke()`
calls cost ten times as much.

```js
function weather(pass) {
  const inPass = z => pass ? z >= .82 : z < .82, sl = slant(), LGk = 1 + LG * 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const band = [new Path2D(), new Path2D(), new Path2D()];
  const warm = [new Path2D(), new Path2D(), new Path2D()];
  const fat = new Path2D();
  for (const r of rain) {
    if (!inPass(r.z) || r.y < -60) continue;
    const X = rainX(r), Y = r.y;
    if (r.fat) { fat.rect(X - 1.5, Y - r.l, 3, r.l); continue; }
    const w = pass ? warmAt(X, Y, LIGHTS_NOW) : 0;      // how much lamp light is here
    const P = w > .12 ? warm[w > .55 ? 2 : w > .28 ? 1 : 0] : band[r.z < .82 ? 0 : r.z < 1.15 ? 1 : 2];
    P.moveTo(X, Y); P.lineTo(X - sl * r.l, Y - r.l);
  }
  [[1, .15], [2, .17], [3, .19]].forEach(([lw, a], i) => {
    ctx.lineWidth = lw; ctx.strokeStyle = `rgba(170,200,255,${a * LGk})`; ctx.stroke(band[i]);
  });
  [.22, .34, .5].forEach((a, i) => {                    // rain only catches the lamp inside its light
    ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,205,150,${a})`; ctx.stroke(warm[i]);
  });
  /* falling pour/leak drops into `fat` too, then: */
  ctx.fillStyle = `rgba(200,222,255,${Math.min(.8, .46 * (1 + LG))})`; ctx.fill(fat);
  /* leak beads, pour lips, puffs, beads, rings for this pass (below) */
  ctx.restore();
}
```

`warmAt(x, y, lights)` sums `strength * exp(-2 d²)` over the lights, with `d` the distance over the
radius (and a y squash per light). The same function decides where motes are visible.

## 5. Splashes

```js
function splash(x, y, z, kind, fat, wet) {          // x is world x at depth z
  const n = kind === 'water' && z < .82 ? 1 : fat ? 5 : 2;
  const sz = .55 + .45 * Math.min(1, z);              // far splashes are smaller
  if (beads.length < 460) for (let i = 0; i < n; i++) beads.push({
    x, y, z, t: 0, life: rnd(.22, .42), s: z < .82 ? 2 : 3,
    vx: rnd(-90, 90) * (fat ? 1.3 : 1) * sz,
    vy: -rnd(90, 230) * (fat ? 1.25 : 1) * sz,
  });
  if (wet && rings.length < 180) rings.push({ x, y, z, t: 0, r: (fat ? 44 : 22) * z, sp: fat ? 1.5 : 2.6 });
  if (kind === 'obj' && puffs.length < 36 && R() < .5) puffs.push({ x, y: y - 4, z, t: 0, r: rnd(18, 34) });
}

// update
bead.vy += 900 * dt; bead.x += bead.vx * dt; bead.y += bead.vy * dt; bead.t += dt;   // die at life
ring.t += dt * ring.sp;                                                              // die at 1
puff.t += dt * 1.6;                                                                  // die at 1

// draw (in the bead's pass)
fillRect(round(bead.x - cam*z), round(bead.y), s, s) with rgba(215,232,255, .85 * (1 - t/life))

const rx = 4 + ring.r * ring.t;                               // ellipse, flattened to .24: we look along the water
ctx.lineWidth = ring.z < .82 ? 1 : 2;
ctx.strokeStyle = `rgba(180,208,255,${.6 * (1 - ring.t) ** 2})`;
ctx.ellipse(x, ring.y, rx, rx * .24, 0, 0, 2 * Math.PI);
if (ring.r > 30 && ring.t > .25) ctx.ellipse(x, ring.y, rx * .55, rx * .55 * .24, 0, 0, 2 * Math.PI);   // fat drops: a second ring

// puff: radial rgba(150,180,235, .085*(1-t)) radius r*(.5+t), centred y - t*10
```

Splash kinds and what they leave:

| landed on | beads | ring | puff |
|---|---|---|---|
| far water (z < .82) | 1, 2 px | yes, small | no |
| roof / sill / lamp cap | 2 | no | 50% |
| near water | 2 | yes | no |
| floor, in a puddle | 2 | yes | no |
| floor, dry stone | 2 | **no** | no |
| fat drop / leak / pour | 5, ×1.3 speed | big + inner | pours into far water: 18% |

## 6. Pours

Water running off a broken channel, a spout or a gutter: a stream that comes in surges, with
the wind feeding it.

```js
// [x, y] in plate px of its layer, rate (1 = steady), land row; lip: -1/+1 for the cut end of a channel (the water
// leaves toward -lip), none for a spout; sheet: how far down (0..1) the water holds together before it is only drops
const POURS = [{ z: ZB, lip: -1, y: 102, rate: 1.25, land: WATER_Y + 3, sheet: .8 },   // x is read from the plate
               { z: ZS, x: 196, y: 56,  rate: .8,   land: 303,         sheet: .22 }];  // a spout high on a wall: a short stream

const surgeOf = i => Math.max(0, Math.sin(time * (.9 + i * .13) + i * 2.1) + .6 * Math.sin(time * 2.3 + i * 1.3)
                                 + .25 + .4 * Math.max(0, gust));
POURS.forEach((p, i) => {                               // update: the drops it frays into, shed from the sheet's lower part
  const surge = surgeOf(i), n = p.land - p.y, dir = p.lip ? -p.lip : 0;
  acc[i] += p.rate * 26 * surge * surge * dt;            // squared: gaps and gushes, not a steady tap
  while (acc[i] >= 1) {
    acc[i] -= rnd(1.2, 3.2);
    if (fall.length >= 300) break;
    const u = rnd(p.sheet * .6, Math.min(.9, p.sheet * 1.05));
    fall.push({ x: layerX0(p) + p.x * S + dir * S * (1.5 + 3 * Math.sqrt(u)) + rnd(-3, 3), y: (p.y + u * n) * S,
                vx: dir * rnd(10, 40) + slant() * rnd(10, 50), vy: Math.sqrt(2 * 1500 * u * n * S) * rnd(.75, 1),
                w: R() < .3 ? 3 : 2, big: R() < .25, z: p.z, pour: 1,
                ly: (p.land + rnd(0, p.z === ZB ? 7 : 3)) * S });
  }
});

POURS.forEach((p, i) => {                               // draw: the sheet, on the plate's own grid, 2 cells wide, see-through
  const k = Math.min(1, surgeOf(i) * 1.4); if (k < .05) return;
  const X0 = layerScreenX(p) + p.x * S, dir = p.lip ? -p.lip : 0, n = p.land - p.y;
  for (let j = 1; j < n; j++) {
    const u = j / n, Y = (p.y + j) * S, slug = hash2(Math.floor((Y - time * 420) / (S * 4)), i * 7 + 3);   // slugs slide down
    if (u > p.sheet || (u > p.sheet * .8 && slug < .5)) continue;                                        // the foot frays
    const off = dir * (1 + Math.round(3 * Math.sqrt(u))) + Math.round(slant() * 8 * u);                  // a parabola off the lip
    const a = Math.min(.6, k * (.14 + .2 * slug) * (1 + .6 * LG));
    ctx.fillStyle = `rgba(200,222,255,${a})`;       ctx.fillRect(X0 + off * S, Y, S, S);
    ctx.fillStyle = `rgba(200,222,255,${a * .55})`; ctx.fillRect(X0 + (off + (dir || 1)) * S, Y, S, S);
  }
});

// falling drops (pours, leaks, drips)
d.vy += 1500 * dt; d.y += d.vy * dt; d.x += d.vx * dt;
const len = clamp(4 + d.vy * .018, 4, d.big ? 26 : 18) * (d.z < .82 ? .7 : 1);   // stretches as it speeds up
fat.rect(round(d.x - cam * d.z - d.w / 2), round(d.y - len), d.w, len);
```

Draw a small flickering lip of water at the source (`6x3`, alpha `.3 + .2 sin(9t + x)`), so
the stream visibly starts somewhere.

Drops alone, falling from the lip, read as a dotted line. A sheet drawn opaque and 1 cell wide
reads as a scratch down the frame, worst on a long fall (a spout 250 rows above the floor). Keep
it see-through, 2 cells wide, and short where the water would break up.

### A waterfall

A pour at a high rate still looks like rain. A waterfall is a **curtain**: columns of dashes
sliding down, each column at its own speed and phase. It is see-through, so the wet rock shows,
narrow at the lip and wider at the foot. Paint a dark wet slot in the rock behind it and a lit
lip above it, and keep pour drops (with a floor under the surge, `+ .6`, since a waterfall never
stops) for the spray and the rings at the foot.

```js
function pixelFalls(x, y0, y1, flow) {            // flow 0..1, e.g. .5 + .5 sin(.9t) sin(2.3t)
  const cols = 4;                                   // half-width in cells
  for (let c = -cols; c <= cols; c++) {
    const sp = 360 + hash2(c, 1) * 220, ph = hash2(c, 3) * 300, edge = Math.abs(c) >= cols - 1;
    for (let y = y0; y < y1; y += S * 2) {
      const u = (y - y0) / (y1 - y0);
      if (Math.abs(c) > cols * (.55 + .45 * u) * (.85 + .15 * flow)) continue;   // widens as it falls
      const v = ((y - y0 + time * sp + ph) % 42) / 42;
      if (v > (edge ? .45 : .8)) continue;                                        // gaps
      ctx.globalAlpha = (edge ? .45 : .8) * (1 - u * .25);
      ctx.fillStyle = FALL[v < .12 ? 3 : v < .4 ? 2 : edge ? 0 : 1];              // 4 tones, white leading edge
      ctx.fillRect(snap(x + c * S + Math.sin(time * 3 + y * .02) * u * 2), snap(y), S, S * 2);
    }
  }
  ctx.globalAlpha = 1;
  /* the lip churns: random light cells along y0 - S, re-rolled 10 times a second */
}
```

A waterfall drawn opaque and uniform reads as a glass rod. A waterfall whose top isn't
against rock floats (run `checkAnchors`). Add foam puffs at the foot (radius 26–46, alpha
`.16(1-t)`, rising 18 px) and rings only where the foot lands in water.

## 7. Leaks

A bead swells under the stone, lets go and falls. Each leak has its own period, and a random
reset, so they never sync:

```js
const LEAKS = [ /* z, x, y, landRow, period (s) */ [ZB, 144, 156, WATER_Y + 3, 2.6], [ZS, 583, 176, 307, 1.7], ... ]
  .map(([z, x, y, land, per], i) => ({ z, x, y, land, per, t: (i * .37) % 1 }));

for (const s of LEAKS) {
  s.t += dt / s.per;
  if (s.t >= 1 + (s.x % 7) * .02) {                       // tiny per-site offset
    s.t = -rnd(0, .35);                                    // and a random rest before the next bead
    fall.push({ x: layerX0(s) + s.x * S, y: s.y * S + 6, vx: 0, vy: 0, w: 3, big: 1, ly: s.land * S, z: s.z });
  }
}
// draw the bead
const u = clamp(s.t, 0, 1), size = 2 + u * 2.6;
fillRect(X - size/2, s.y*S + u*3, size, size + u*2) with rgba(190,215,255, .25 + .45*u)
```

Good leak sites: arch crowns, the underside of sills, lamp bodies, cornice ends, broken pipes.
Under a leak on a floor, add standing water: a radial `rgba(120,150,215,.17)` of radius 62,
squashed to .2.

## 8. Drips from swinging things

A hanging chain or vine sheds a drop from its tip every 1.8–2.5 s. Compute the tip in
`update()` (same formula as the draw), so the drop leaves from where the tip is now and the
simulation stays deterministic:

```js
FCHAIN.forEach((c, ci) => {
  c.t += dt / (1.8 + ci * .7);
  if (c.t >= 1) { c.t = -rnd(0, .3); const [tx, ty] = chainTip(c, -cam * ZF, fy, gu);
    fall.push({ x: tx + cam * ZF, y: ty + 28, vx: 0, vy: 0, w: 3, big: 1, ly: 1036 + ci * 24, z: ZF }); }
});
```

## 9. Variants

- **Snow:** the same population, with `v 40–90` px/s, size 2–4 px squares (snapped),
  `x += sin(t*1.1 + seed) * 14 * dt + gust * 20 * dt`, no rings, no beads. Settle into a lighter
  rim along catch lines if you want accumulation.
- **Ash:** snow's motion, grey-brown, a few with an ember core; drifts up in a draught
  (`vy -8..-20`).
- **Petals and leaves:** pollen motion (below) plus a 4-frame flip, stepped at 6–8 fps (a petal
  seen edge-on is a 1 px line).
- **Drizzle:** halve the count, lengths ×.6, no fat drops, rings only in puddles.
- **A storm through a window of the picture:** spawn x only inside that window's span; drops
  that land on a big central object use the polyline rule from §3.
