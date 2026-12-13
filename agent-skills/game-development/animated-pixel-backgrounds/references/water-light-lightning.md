# Water, light and lightning

## Contents
1. Reflections in water and on wet floors
2. Bars of light on standing water
3. A lamp's streak down wet stone
4. Glints
5. The emissive (glow) layer
6. A beam of lamplight through rain
7. Moon or sun shafts
8. Pools, halos and doorways
9. Candles and pixel flames
10. Flicker: gas lamps, torches, windows
11. A swinging lantern
12. Lightning, end to end
13. Rumble (for caves and interiors)

---

## 1. Reflections

Reflections are a **copy of the finished screen above the line**, flipped into thin rows
that each wobble, masked to the surface, and **added**. Two scratch canvases (`RS`, the copy,
and `RR`, the rows) are allocated once.

```js
const RS = canvas(W, 440), rsx = RS.getContext('2d');   // the source band above the line
const RR = canvas(W, 200), rrx = RR.getContext('2d');   // the mirrored rows

// F: screen y of the reflecting line; n: rows of surface (in plate px); mask: surface mask canvas
// mx: the layer's screen x (the mask moves with its plate); step: source px per mirrored row
function reflect(F, n, mask, mx, alpha, step) {
  const sh = Math.min(F, 440), dh = n * S;
  rsx.globalCompositeOperation = 'copy';
  rsx.drawImage(scene, 0, F - sh, W, sh, 0, 0, W, sh);
  rrx.globalCompositeOperation = 'source-over'; rrx.clearRect(0, 0, W, 200); rrx.imageSmoothingEnabled = false;
  for (let i = 0; i < n; i++) {
    const sy = sh - 6 - i * step;                      // walk up the source as we walk down the surface
    if (sy < 0) break;
    rrx.globalAlpha = 1 - .72 * i / n;                 // fades with distance, but not to nothing
    const dx = Math.round(Math.sin(i * .55 + time * 2.6) * (1 + i * .06)   // ripple, larger further down
                        + Math.sin(i * .21 - time * 1.1) * 1.5);           // and a slow swell
    rrx.drawImage(RS, 0, sy | 0, W, S, dx, i * S, W, S);                   // one plate row = S screen px
  }
  rrx.globalAlpha = 1;
  rrx.globalCompositeOperation = 'multiply'; rrx.drawImage(RR, 0, 0);    // SQUARE IT (see below)
  rrx.globalCompositeOperation = 'destination-in'; rrx.drawImage(mask, mx, 0, mask.width * S, dh);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha;
  ctx.drawImage(RR, 0, 0, W, dh, 0, F, W, dh); ctx.restore();
}

reflect(WATER_Y * S, QUAY_Y - WATER_Y, BACK.water, bx, .95, 4.2);   // open water: long reflections
reflect(QUAY_Y * S, SH - QUAY_Y, STAGE.floor, sx, 1, 6.6);          // wet floor: short, squat ones
```

**Why square it.** Added reflections of dark stone lift the water into a flat, milky band.
Multiplying the row canvas by itself turns `0.1` into `0.01` and leaves `0.9` at `0.81`, so only
lamps, windows, lit sky and lightning-lit arches reflect. It is one `drawImage`, and it fixed
the flattest-looking part of the starter.

**Choosing `step`.** A light at height `h` above the line lands `h / step * S` below it. If the
main lamp's reflection falls off the bottom of the screen, raise `step` (6–7 for a floor) and
check again in a probe render with rain, mist and post switched off.

**Order matters.** The canal's reflection is drawn **before** the stage, so it holds only the
backdrop. The floor's is drawn **after** the stage and its lights, so it holds the lamp, the
window and the doorway (and the canal's own reflection, which is right).

## 2. Bars of light on standing water

Water at night takes a light in slow, broken horizontal bars. Each bar has its own clock:

```js
// xc: centre (under the light); spread: half-width; y0..y1: band; n: bars; k: strength
// test(x, y) -> weight 0..1 (e.g. 1 in a puddle, .3 on wet stone)
function bars(xc, spread, y0, y1, n, rgb, k, seed, test) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = (.09 + .08 * Math.sin(time * (.8 + (i % 5) * .23) + i * 2.4 + seed)) * k;
    if (a <= .01) continue;
    const w = snap(12 + (i * 29 + seed * 7) % 64);
    const x = snap(xc + ((i * 173 + seed * 31) % (spread * 2)) - spread + Math.sin(time * .4 + i) * 8);
    const y = snap(y0 + (i * 61 + seed * 13) % (y1 - y0));
    const k2 = test ? test(x, y) : 1; if (k2 <= 0) continue;
    ctx.fillStyle = `rgba(${rgb},${a * k2})`; ctx.fillRect(x - (w >> 1), y, w, S);
  }
  ctx.restore();
}
bars(moonScreenX, 150, WATER_Y * S + 10, QUAY_Y * S - 8, 18, '150,175,235', (moonVis * .9 + .1) * (1 + LG * 2), 0);
```

The positions are hashes of `i`, not random draws: the bars stay where they are and breathe.
They don't jump.

## 3. A lamp's streak down wet stone

The defining wet-street image: a column of short broken bars directly under each light,
widening and fading with distance.

```js
function streak(x, y0, y1, rgb, k, seed, test) {   // test(x, y) -> 0..1: wet surfaces only
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let y = y0, r = 0; y < y1; y += S * 2, r++) {             // every other plate row
    const u = (y - y0) / (y1 - y0);
    const on = .5 + .5 * Math.sin(time * (1.3 + (r % 7) * .21) + r * 1.7 + seed);
    if (on < .3) continue;                                        // gaps: it is broken, not a stripe
    const w = snap((6 + 26 * u + 10 * on) * (.6 + .4 * Math.sin(r * 2.3 + seed)));
    const dx = snap(Math.sin(time * 2.6 + r * .55) * (2 + u * 7));
    const wet = test ? test(snap(x) + dx, y) : 1; if (wet <= 0) continue;   // on dry ground it reads as a ladder
    ctx.fillStyle = `rgba(${rgb},${k * (.1 + .32 * on) * (1 - u * .75) * wet})`;
    ctx.fillRect(snap(x) + dx - (w >> 1), y, w, S);
  }
  ctx.restore();
}
streak(lampX, QUAY_Y * S + 12, H - 6, '255,190,120', lampFlicker, 3);
streak(windowX, QUAY_Y * S + 18, H - 6, '255,170,100', .55, 9);
```

Pair it with a wider sheen (`bars(lampX, 190, …, 18 bars, k 1.2, puddle weight 1 / stone .3)`).

## 4. Glints

18 single specks on the wet floor, each visible only at the top of its own sine:

```js
for (let i = 0; i < 18; i++) {
  const gx = (((i * 613.7 - cam) % (W + 200)) + W + 200) % (W + 200) - 100;
  const tw = Math.sin(time * 3.1 + i * 2.3);
  if (tw > .72) { ctx.globalAlpha = (tw - .72) * 1.6 * .6; ctx.fillStyle = '#dfeaff';
    ctx.fillRect(snap(gx), QUAY_Y * S + 9 + (i * 37 % 160), S * (1 + i % 3), S); }
}
```

## 5. The emissive layer

A quarter-resolution canvas, cleared to black every frame and drawn in `lighter`. The post's
bright pass adds it straight into the bloom. Lights drawn here bloom without changing the
scene's own colours, and quarter resolution makes the bloom wide and cheap.

```js
const glowC = canvas(W / 4, H / 4), gctx = glowC.getContext('2d');
function glowDot(x, y, r, col, a = 1) {                       // x, y, r in glow-canvas px (screen / 4)
  if (a <= .004) return;
  const g = gctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.globalAlpha = Math.min(1, a); gctx.fillStyle = g; gctx.fillRect(x - r, y - r, r * 2, r * 2); gctx.globalAlpha = 1;
}
// a lamp: tight hot core + wide warm halo
glowDot(lampX / 4, lampY / 4, 13, 'rgba(255,205,135,1)', .95 * flicker);
glowDot(lampX / 4, lampY / 4, 36, 'rgba(255,160,80,1)', .18 * flicker);
```

Without a post pass, add the glow canvas onto the scene scaled up in `lighter` at about .6.

## 6. A beam of lamplight through rain

A soft body plus seven narrow shafts. Each shaft slides, changes width and opens and closes on its
own clock. The breathing comes from `k`.

Start the top edge **where the light leaves the occluder**: the lamp's lens, the bottom of a
window, the lowest leaf row across a canopy gap (scan for it with `anchorBelow`). A beam drawn
`lighter` over the solid that casts it lights that solid up. In the self-test, a beam started
inside a canopy turned one leaf cluster into a glowing green disk.

```js
// top edge x0..x1 at y0, bottom edge x2..x3 at y1
function beam(x0, x1, y0, x2, x3, y1, rgb, a, seed) {
  const quad = (c, u0, u1, k = 1) => { c.beginPath();
    c.moveTo(lerp(x0, x1, u0) * k, y0 * k); c.lineTo(lerp(x0, x1, u1) * k, y0 * k);
    c.lineTo(lerp(x2, x3, u1) * k, y1 * k); c.lineTo(lerp(x2, x3, u0) * k, y1 * k); c.fill(); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, `rgba(${rgb},${a * .05})`); g.addColorStop(1, `rgba(${rgb},${a * .012})`); ctx.fillStyle = g;
  for (let i = 0; i < 4; i++) quad(ctx, i * .1, 1 - i * .1);                 // body: 4 nested, so the edge is soft
  for (let i = 0; i < 7; i++) {
    const u = clamp((i + .5) / 7 + Math.sin(time * .17 * (1 + i * .31) + seed + i * 2.1) * .07, .02, .98);
    const w = .035 + .05 * (.5 + .5 * Math.sin(time * .23 + i * 1.7 + seed));
    const k = Math.pow(.5 + .5 * Math.sin(time * (.42 + .13 * i) + i * 4.1 + seed * 3), 2);
    if (k < .04) continue;
    g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(${rgb},${a * .07 * k})`); g.addColorStop(1, `rgba(${rgb},${a * .012 * k})`);
    ctx.fillStyle = g; quad(ctx, u - w, u + w); quad(ctx, u - w * .45, u + w * .45);   // shaft + brighter core
    gctx.fillStyle = `rgba(${rgb},${a * .03 * k})`; quad(gctx, u - w * .7, u + w * .7, .25);   // a little into the glow layer
  }
  ctx.restore();
}
beam(lampX - 12, lampX + 12, lampY + 20, lampX - 230, lampX + 230, floorY, '255,190,120', .95 * flicker, 3.1);
```

In a game with a light map (see `pixel-game-shaders`), draw the same quads into the light map
at `a*.06k` and into the glow at `a*.034k`. The shafts then light the floor and the actors too.

## 7. Moon or sun shafts

`skyShafts(mx, my, y1, rgb, k, n = 6, lean0 = -560, spread = 64)` in the starter. `k` is the
strength: for the moon, `(moonVis*.85 + .15)(1 + 3LG)`, so the shafts fade when a cloud covers it.
`lean0` and `spread` set the fan: the moon's shafts lean left and spread 64 px each. A low sun
straight ahead wants `n 7, lean0 -300, spread 100, k .6`. At `k 1.1` the shafts washed the whole
dusk sky.

```js
function skyShafts(mx, my, y1, rgb, k, n = 6, lean0 = -560, spread = 64) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let j = 0; j < n; j++) {
    const a = (.03 + .022 * Math.sin(time * (.35 + j * .09) + j * 1.9)) * k; if (a <= 0) continue;
    const x0 = mx - 60 + j * 24, lean = lean0 + j * spread + Math.sin(time * .2 + j) * 14;   // fan out downward
    const w0 = 8 + (j % 3) * 5, w1 = 80 + (j % 4) * 36, y0 = my + 24;
    // linear gradient: top .5a, middle 1.1a, bottom 0; quad (x0±w0, y0) -> (x0+lean±w1, y1)
  }
  ctx.restore();
}
```

For a dome or a high window in an interior: 6 shafts from the opening, `a = (.035 + .028 sin(...)) × (1 + 3LG)`,
`w0 = 26 + (j%3)*10`, `w1 = 150 + (j%4)*46`, gradient top `1.5a` → `.7a` at 60% → 0.

## 8. Pools, halos, doorways

`glowAdd(x, y, r, col, squash)` draws a radial in `lighter` on the scene. Pools on the floor are
squashed (`.22–.25`). Typical sets:

- lamp: halo `120, rgba(255,190,110,.26f)`, floor pool `330, rgba(255,165,90,.24f), .22`
- window: wall wash `150, rgba(255,165,90,.15wf)`, floor spill `170, .07wf, .25`
- doorway: `140, rgba(255,150,80,.1)` and a glowDot `9 px, .35`

Halo pulse for something magical or alive: `.55 + .25 sin(1.3t) + .2 sin(3.1t + 1)`.

## 9. Candles and pixel flames

A smooth candle (for painterly plates): the flame scales from its base by `1 + .16 fl`, where
`fl = .5 + .5 sin(13t + 7seed) · sin(7.3t + seed)`; the skew is `sin(4.1t + 3seed)·.12 + sin(9.7t + seed)·.06`;
the glow radius is `120(.82 + .18 fl)` at alpha `.2 + .08 fl`, with a core of radius 26 at alpha .45 and sparks at 1.6/s.

A pixel flame (for pixel plates), stepped at 13 fps so it flickers like hand-drawn frames:

```js
const FIRE = ['#fff1c4', '#ffc864', '#f08a2c', '#b84a18', '#5a1c10'];   // core -> smoke
function flame(X, Y, wCells, hCells, seed, hot) {
  const tq = Math.floor(time * 13), breathe = .84 + .16 * Math.sin(tq * 1.7 + seed);
  for (let r = 0; r < hCells; r++) {
    const v = r / (hCells - 1);
    const lean = Math.sin(tq * .9 + v * 4 + seed) * v * 1.2;              // the tip wanders, the base doesn't
    const hw = Math.max(.6, wCells / 2 * (1 - Math.pow(v, 1.25)) * breathe);
    for (let c = 0; c < wCells; c++) {
      const u = (c + .5 - wCells / 2 - lean) / hw; if (Math.abs(u) > 1.3) continue;
      const heat = ((1 - u * u) * (1 - v * .72) + (noise(c * .3 + seed, r * .26 - tq * .5) - .5) * (.16 + v * .8)) * hot;
      const ci = heat > .9 ? 0 : heat > .68 ? 1 : heat > .46 ? 2 : heat > .28 ? 3 : heat > .16 ? 4 : -1;
      if (ci >= 0) { ctx.fillStyle = FIRE[ci]; ctx.fillRect(X + Math.round(c - wCells / 2) * S, Y - (r + 1) * S, S, S); }
    }
  }
}
```

A candle is about 3x7 cells with `hot` 1.3 (3x5 at `hot` 1 renders as a 1-cell stub); a torch 7x12;
a brazier 13x16 with `hot` 1.1.

**A small flame in front of a bright window disappears.** That was the starter's weakest detail.
It took three fixes:
1. **Something dark right behind the flame.** The starter paints a backlit chair into the pane:
   two posts, a rail, a gap of glass, then a solid panel the flame sits against. A plain dark
   rectangle reads as a hole; a chair silhouette reads as a room.
2. **Light that surface in pixel steps, before the flame.** Soft radial glows this small grey out.

```js
function candleHalo(sx, px, py, k) {          // plate coords of the flame; k = the window flicker
  const r1 = 2.6, r2 = 5.2 * (.92 + .08 * k);
  for (let y = Math.floor(py - r2); y <= py + r2; y++) for (let x = Math.floor(px - r2); x <= px + r2; x++) {
    const d = Math.hypot(x - px, (y - py) * .9), m = STAGE.P.mat(x, y);
    if (d > r2 || m !== M.WOOD) continue;      // only what would catch it
    if (d > r1 && (x + y) & 1) continue;       // outer ring dithered
    ctx.fillStyle = d <= r1 ? '#7a4426' : '#4a2a1a'; ctx.fillRect(sx + x * S, y * S, S, S);
  }
}
```

3. **Make the window's light come from inside.** Put the brightest glass high (a lamp in the
   room), darker toward the sill, and narrow its dither (`dz .45`). A pane that brightens toward
   the sill puts the hottest colour exactly behind the candle.

## 10. Flicker

- **Gas lamp:** steady, guttering now and then. `if (R() < .0035) f = .35; f = lerp(f, 1, 1 - exp(-6dt))`.
  In a game level: a dip chance of 1.5% per frame to .15, recovering by `exp(-7dt)`.
- **Torch:** stepped, `.82 + .18 sin(floor(9t + p) * 2.4 + p)`. Stepping at 9 fps reads as fire;
  a smooth sine reads as a dimmer switch.
- **Window glow:** `.86 + .14 sin(7.3t) sin(13.1t + 1)` (a candle behind glass).
- **Windows switching:** a hash stepped at 2–5 Hz, `.5 + .5 sin(floor(2t + p) * 91.7 + p) < .45`
  means dark. Only a third of the lit windows take part; the rest stay lit.

## 11. A swinging lantern

The bracket is painted into the plate. The lantern is drawn at runtime, **translated** along its
arc (never rotated), with a short chain of cells:

```js
const a = Math.sin(time * 1.6 + .4) * .09 + gust * .07 + kick * Math.sin(time * 5);
const lanX = pivotX + Math.sin(a) * 66, lanY = pivotY + Math.cos(a) * 66;
for (let k = 1; k <= 4; k++) cell(pivotX + Math.sin(a) * k * 9, pivotY + Math.cos(a) * k * 9, k % 2 ? '#2a2c3a' : '#141520');
const BODY = ['.ccc.', 'ccccc', 'cgggc', 'cghgc', 'cgggc', 'ccccc', '..c..'];   // c cage, g glass, h hot core
/* draw BODY cell by cell at (lanX, lanY) */
```

A kick (a player passing, or a strike) adds `kick = max(kick, .06–.16)`, decaying by `exp(-1.4dt)`.

## 12. Lightning, end to end

```js
// state
T.bolt -= dt; if (T.bolt <= 0) strike();
T.bl = Math.max(0, T.bl - dt * 1.5);
LG = T.bl > 0 ? Math.max(0, Math.sin(T.bl * 9.5)) * T.bl + T.bl * .25 : 0;   // double flicker, then glow
ab *= Math.exp(-6 * dt);                                                      // aberration kick decays

// the lightning draws from its own random stream: anything else that adds a random draw (one more
// leak, one more cloud) would otherwise move every bolt, and one moved behind a tower
const RB = mulberry32(seed * 977 + 40), rb = (a, b) => a + RB() * (b - a);
function strike() {
  T.bolt = rb(7, 13); T.bl = 1; ab = Math.max(ab, AB.kick);               // AB = { rest: 4, kick: 12, cap: 16 } px at the corner
  let x = rb(120, 620), y = 0;                                               // plate px in the sky canvas
  // one channel at one depth: from the underside of the lowest cloud over x (either deck, at their current offsets) or the
  // top of the frame, down past the skyline; the sky mask cuts it where the architecture stands
  for (let Y = SKYH - 1; Y > 0; Y--) if (coveredAt(CLA, T.ca, x, Y) || coveredAt(CLB, T.cb, x, Y)) { y = Y - 1; break; }
  T.src = [x, y + 1]; const main = [[x, y]], end = SKYH - 6;
  while (y < end) { x += rb(-8, 8); y += rb(4, 11); main.push([x, y]); }
  const k = 2 + (RB() * (main.length - 4) | 0); let bx = main[k][0], by = main[k][1];
  const branch = [[bx, by]], dir = RB() < .5 ? -1 : 1;
  for (let i = 0; i < 7; i++) { bx += dir * rb(3, 9); by += rb(3, 8); branch.push([bx, by]); }
  T.pts = [main, branch];
}
```

What it touches, in draw order:

| where | how | strength |
|---|---|---|
| sky canvas | the cloud the bolt leaves, lit from inside (`source-atop` radial 46 px at `T.src`) | `.8LG`, `.3LG` at half radius |
| sky canvas | bolt as 1 px pixel line in front of both decks, while `bl > .5` | `rgba(236,242,255, min(1, 1.4LG))` |
| sky canvas | flat fill over the clouds before the mask | `min(.5, .42LG)` |
| glow layer | dots along the bolt (sky pixels only) and the moon | `.5LG`, `.6LG` |
| backdrop | cool copy (`multiply #7f98e0`) drawn `lighter` | `.2LG` |
| backdrop | rim map (tops bordering sky) | `.55LG` |
| stage | cool copy (`#5d70a8`) / rim map | `.12LG` / `.5LG` |
| rain | stroke alpha | ×(1 + 2LG) |
| shafts / water bars | alpha | ×(1 + 3LG) / ×(1 + 2LG) |
| post | aberration kick (low-pass and bloom only) | +12 px at the corner, cap 16, decays by `exp(-6dt)` |

The reflections need no extra work: the canal reflects the lit sky through the arches by itself.

What went wrong first, so you don't repeat it: the cool copy at `.55LG` turned the painting into
flat lilac daylight; side rims at full strength drew a neon frame around the stage plate; an
aberration kick of .016 put rainbow fringes on everything in a still, and even a .005 kick split
every rain streak into a red and a cyan line, because it shifted the full-resolution pixels. Split
only the blurred part (`post-and-verify.md`, section 3). A bolt drawn between the two cloud decks
was hidden by the high clouds and crossed in front of the low ones that sat lower on screen: three
loose pieces. Give it one depth. Backlight, don't floodlight.

In a game level with a light map, a storm is a flash on the light map instead: `.32` (soft) or
`.75` (close), decaying by `exp(-3.2dt)`; bolts from `x ± 70` with steps `+30..80` px in y down to
y 560, alpha flickering `.55 + .45 sin(34f)`; every 5–12 s. The light-map side belongs to
`pixel-game-shaders`.

## 13. Rumble

For caves, crypts and interiors under something heavy: every 11–24 s, `rumble = 1`, decaying by
`exp(-1.5dt)`. Shake the camera by `rumble * 3.4` px and drop 6–12 grit specks (1–2 px, brown
grey, gravity 900) from the ceiling line at random x. One rumble a minute is atmosphere; one every
5 s is an earthquake.
