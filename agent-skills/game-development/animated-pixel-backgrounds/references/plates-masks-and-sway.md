# Plates, masks and sway strips

How to get a plate (painted or procedural) into a form where things can be cut out of it,
drawn behind it and swayed off it.

## Contents
1. Coordinates, depth and the camera
2. A plate in memory: pixels plus a material id
3. Painting a procedural plate: ramps, dithering, edge light
3b. A ruin that reads collapsed, not designed
4. Loading a painted plate instead
5. The sky mask: material, colour key, or a hand-marked skyline
6. Clouds: pixel strips and painterly blobs
7. Lifting sway strips (hanging and standing), and anchors taken from the plate
8. Rim maps and flash copies (for lightning)
9. Surface masks (for reflections)
10. The debug view

---

## 1. Coordinates, depth and the camera

Every alive table is written in **plate pixels**. A plate is drawn at an integer scale `S`
and at a horizontal offset that depends on its depth `z`:

```js
const W = 1920, H = 1080, S = 3;           // 640x360 of plate per 1920x1080 of screen
const BW = 680, SW = 720;                  // backdrop and stage plates, wider than 640
const BX0 = (W - BW * S) / 2;              // centred: the extra width is parallax room
const SX0 = (W - SW * S) / 2;
const ZB = .4, ZS = 1, ZF = 2.2;           // backdrop, stage, foreground

// per frame
const bx = Math.round(BX0 - cam * ZB);     // round: plates move in whole screen pixels
const sx = Math.round(SX0 - cam * ZS);
const toScreen = (px, layerX) => layerX + px * S;   // plate x -> screen x
```

Width rule: the plate needs `(maxCam * z) / S` extra plate pixels on each side. With
`maxCam ≈ 120` and `z = 1`, 40 px per side, so a 720 px stage for a 640 px view.

The camera never sits still, even when nobody touches it. The parallax only shows when it moves:

```js
ptr.x = lerp(ptr.x, ptr.tx, 1 - Math.exp(-4 * dt));          // pointer, eased
cam = Math.sin(time * .045) * 80 + Math.sin(time * .11 + 1) * 12 - ptr.x * 60;
```

For a title screen made of one smooth painting (not pixel art), a slow zoom works instead:
`zoom = 1.125 + .006 * sin(t * .11)`, drift `sin(t * .06) * 11`, and pointer parallax per
depth (`.5` back, `1.4` mid, `3` front) with `px = lerp(px, -mx * 26 + sin(t * .43) * 5, 1 - exp(-4 dt))`.

Particles that live in the world (splashes, drops) store **world x at their depth**, `x_screen + cam * z`,
so they stay where they landed while the camera moves. Draw them at `x - cam * z`.

## 2. A plate in memory

A plate is an `ImageData` you can read and write, plus one byte per pixel saying what the pixel
is. The material id is the procedural plate's equivalent of a painter's selection mask. Every mask
below is derived from it.

```js
const M = { NONE: 0, SKY: 1, MOON: 2, CITY: 3, STONE: 4, IVY: 5, WATER: 6, GLASS: 7,
            WOOD: 8, IRON: 9, FLOOR: 10, PUDDLE: 11, COPING: 12, ROOF: 13 };

class Plate {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.c = canvas(w, h);
    this.g = this.c.getContext('2d', { willReadFrequently: true });
    this.img = this.g.createImageData(w, h);
    this.d = this.img.data;                 // RGBA
    this.m = new Uint8Array(w * h);         // material per pixel
  }
  set(x, y, rgb, mat = 0) { /* bounds check, write rgb + alpha 255, write mat */ }
  mat(x, y) { return this.m[y * this.w + x]; }
  // ordered-dither a smooth value 0..1 into a colour ramp; dz < 1 narrows the dithered handover
  ramp(x, y, R, t, mat, dz = 1) {
    const v = clamp(t, 0, 1) * (R.length - 1) + (bayer4(x, y) - .5) * dz;
    this.set(x, y, R[clamp(Math.round(v), 0, R.length - 1)], mat);
  }
  done() { this.g.putImageData(this.img, 0, 0); return this; }
}
```

## 3. Painting a procedural plate

Rules that make code-painted plates look hand-made:

- **One short ramp per material** (5–10 colours, cool shadows into warm or cool lights). Never
  compute free RGB: arbitrary colours read as a render, not a painting.
- **Ordered dithering (Bayer 4x4)** between ramp steps, not noise. Noise reads as grain; Bayer
  reads as deliberate pixel shading.
- **Texture from structure, not noise**: bricks (row height 4–6, offset half a brick on odd rows,
  mortar `-.12`), a per-brick hash `±.06`, a large fbm stain `±.07`, vertical rain streaks
  (`fbm(x*.4, y*.02) > .6 → -.06`).
- **Edge light**: a pixel whose neighbour toward the light is empty gets `+.26`, a top edge
  under open sky `+.3`. This one rule gives silhouettes their moonlit rims.
- **Baked lamp light**: inside a light's falloff, switch from the cool ramp to a warm ramp with
  a narrow dithered handover, matched in brightness at the threshold:

```js
// LIGHTS: [x, y, radius, strength, ySquash]  (squash 3 = a pool flattened onto the floor)
const warm = (x, y) => {
  let w = 0;
  for (const [lx, ly, r, k, sq] of LIGHTS) {
    const d = Math.hypot(x - lx, (y - ly) * sq) / r;
    w = Math.max(w, k * Math.exp(-d * d * 2.4));
  }
  return w;
};
const shade = (x, y, t, mat, cool) => {
  const w = warm(x, y);
  if (w > .16 + bayer4(x, y) * .2)             // handover band only .16-.36 wide
    P.ramp(x, y, WARM, t * .6 + (w - .16) * .8, mat);   // starts as dark as the cool ramp
  else
    P.ramp(x, y, cool, t, mat);
};
```

A wide handover band (`w > .06 && w*1.25 > bayer + .1`) covered a whole wall in checkerboard.
A warm ramp that starts brighter than the cool one turned every pool of light into a round
sticker. Both were fixed by the two numbers above.

- **Thin metal is flat-shaded, never dithered** (`flat(x, y, R, t)` picks the nearest step).
  A 3 px post dithered between two ramps reads as a twisted rope.
- **Big smooth areas take a narrow dither** (`dz .45`). A lit pane 35x55 px with a gradient over
  4 colours dithered at full strength is checkerboard from edge to edge.
- **No stretched noise.** Wisps from `fbm(x*.016, y*.055)` (3.4:1) read as scanlines once dithered.
  Keep noise near 1:1 (`fbm(x*.02, y*.03)`) and weak (±.04).
- **Breaks and broken edges are whole blocks.** Remove the masonry's own blocks, never pixel
  columns. Cut per pixel column, the edge grows 1 px stalactites, and their lit tops read as thin
  hanging lines. A step that cuts a pier in half leaves a 1 px sliver that does the same. But a
  break that is only quantised (a smooth curve rounded to 10 px columns and 5 px courses) still
  reads as designed: a tidy stepped U with square blocks. Section 3b builds a collapse.
- **Backlit things in a window are silhouettes.** A chair back painted from a dark wood ramp
  shows no detail against bright glass. Draw it as a shape: posts, a rail, a gap of glass, a panel.

## 3b. A ruin that reads collapsed, not designed

The starter's broken aqueduct (`RUIN` and `buildAqueduct()`, section 2 of the starter) is built in passes
over a solid/empty map `AQ` of the intact structure, before any painting. The painter then shades
whatever is left with its usual ramps, so the ruin keeps the palette and light for free.

1. **An asymmetric break line**, hand-placed as a polyline (`RUIN.line`, ~27 points). One side
   is a steep cliff (it falls 98 px over 34 px of width), the other a long ragged slope (98 px
   over 90). The deepest point sits about a third of the way across, not in the middle. A
   symmetric U reads as a doorway.
2. **Remove whole blocks above the line, each on its own hash.** Find each pixel's block on the
   painter's own running-bond grid (`aqBlock`: courses 4 px tall with 9 px bricks above the
   arcade, 5 by 11 below, every other course offset 5 px, arch voussoirs by 10° sector). A block
   goes if its centre is above `line(x) + (hash(id) - .5)·2·.55·courseHeight`. That ±.55-course
   jitter makes the edge step irregularly, a block missing here, a block left standing there,
   instead of a clean staircase.
3. **A half arch.** Keep the first 60° of voussoirs of the broken arch from the surviving pier,
   plus the inner half of the 60–70° sector, so the rib springs from the pier and snaps off in
   mid-air with a jagged tip. Nothing tells "collapse" faster.
4. **Holes near the break, not on it.** Knock out 1–3 blocks 10–30 px from the break line. A
   single missing block is a clean rectangle and reads as a window, so take a second block beside
   or above it (`[x, y, dx, dy]`), then bite the rim: neighbours of the hole lose pixels with
   p .45, hashed on `x >> 1` so the bites come in 2 px runs, never 1 px noise.
5. **Nothing floats.** Flood-fill from the piers' feet (the row at the waterline) and delete
   everything not connected. Run it again after the next pass.
6. **Chipped corners.** An exposed top corner loses its pixel with p .42, only where the block is at
   least 3 px wide there (or the chip leaves a 1 px spike).
7. **Stair-step cracks** run along the mortar, never through a block: down a head joint to the
   next bed joint, along it to the next head joint, 3–4 steps, start pixel at tone .02, the rest
   `t - .24`.
8. **Decoration on the broken tops:** moss pixels on 20% of exposed top pixels (6% also one
   above), 2–3 weed tufts lifted as bottom-fixed sway strips (amp 2, sp 1.05–1.4) where
   `restOn(x)` finds the first solid row.
9. **Rubble below.** A low mound, not a stack: silhouette
   `top(x) = base - H·(1 - u²)^1.4·(.85 + .3·hash(x >> 2))`, H 21, half-widths 34 and 24 (the
   heap leans toward the cliff side). Fill it with a near-black crevice tone (t .03), then scatter
   ~52 stones (3–7 by 2–4 px) inside it and paint them sorted by their bottom row: base t .3, lit
   top row +.38, face toward the moon +.18, the other face −.12, top corners chipped half the
   time, a wet line one row above the waterline (+.16), darker under it (×.55). With a crevice at
   .1 and a top at +.28 the mound read at 1:1 but vanished at full frame. Stacking blocks by a heightmap drop
   built a tower; rolling them to the lowest spot built a flat pile of planks.
10. **Loose blocks and water.** A few blocks resting on ledges (`restOn`) and two in the canal with
    ripple pixels. If the structure carried water, cut the channel at both ends of the break and
    let it pour: derive each pour's lip x from the plate (step inward until the 4 px above are
    solid) or the anchor check reports a floating source. Draw the pour as a sheet, not drops
    (`references/weather.md`, section 6).

Check it at the lightning peak: the flash is when the jagged silhouette must read against the
sky. Also give the lightning its own random stream (`mulberry32(seed·977 + 40)`): adding one leak
shifted the shared stream and moved the bolt behind a tower.

## 4. Loading a painted plate instead

Draw the PNG into the plate's canvas and pull its pixels. There is no material buffer, so masks
come from colour keys and from rectangles you mark by hand in the alive table:

```js
async function plateFromImage(url) {
  const img = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = url; });
  const P = new Plate(img.width, img.height);
  P.g.drawImage(img, 0, 0);
  P.img = P.g.getImageData(0, 0, P.w, P.h); P.d = P.img.data;
  // classify what you can by colour; leave the rest NONE
  for (let i = 0; i < P.w * P.h; i++) {
    const r = P.d[i*4], g = P.d[i*4+1], b = P.d[i*4+2], l = .3*r + .59*g + .11*b;
    if (b > r && l > 82) P.m[i] = M.SKY;          // the painting's sky
  }
  return P;
}
```

The starter has no external files so it runs anywhere. In your own project, a painted plate
is usually better than a procedural one. Every technique below works the same on both.

## 5. The sky mask

The sky mask is a canvas, white where the painting shows sky. Clouds are drawn into a sky canvas and
then `destination-in` this mask, so architecture always stays in front.

```js
// procedural: from materials
function skyMaskOf(P, rows) {
  const c = canvas(P.w, rows), g = c.getContext('2d'), o = g.createImageData(P.w, rows);
  for (let i = 0; i < P.w * rows; i++)
    if (P.m[i] === M.SKY || P.m[i] === M.MOON) o.data.fill(255, i * 4, i * 4 + 4);
  g.putImageData(o, 0, 0); return c;
}

// painted: a soft colour key. Blue-dominant and brighter than the stone; the soft
// edge lets cloud feather into the silhouette instead of stopping at a hard line.
function skyMaskFromColour(P, x0, y0, w, h) {
  const c = canvas(w, h), g = c.getContext('2d'), o = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = ((y0 + y) * P.w + x0 + x) * 4, r = P.d[k], gg = P.d[k+1], b = P.d[k+2];
    const l = .3*r + .59*gg + .11*b, a = b > r ? clamp((l - 82) / 46, 0, 1) : 0;
    const q = (y * w + x) * 4; o.data[q] = o.data[q+1] = o.data[q+2] = 255; o.data[q+3] = a * 255;
  }
  g.putImageData(o, 0, 0); return c;
}
```

Cut the mask only over the region where sky actually moves (a 560x150 window over a
painting's upper middle is typical). The rest of the painted sky can stay still.

**Warm skies break the colour key.** At dusk the sky and the hills are both purples and
oranges, and `b > r` is false for half the sky. Mark the skyline instead: a polyline in plate
pixels (one point every 6 px is plenty), filled above:

```js
function skyMaskFromLine(top /* Float32Array of skyline y per plate x */) {
  const c = canvas(BW, ROWS), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0);
  for (let x = 0; x <= BW; x += 6) g.lineTo(x, top[Math.min(BW - 1, x)] - .5);
  g.lineTo(BW, 0); g.closePath(); g.fill();
  return c;
}
```

## 6. Clouds

### Pixel clouds: tileable strips of pixel cumulus

Pre-render each deck once as a strip that tiles horizontally, then scroll it. Build the clouds
from **shapes, not a noise field**. A thresholded fbm, stretched 3:1 and dithered, read at
full frame as horizontal scanline bands; the review called it out. Each cloud is a heap of round
puffs, each with its own flat bottom. The strip wraps in x, so a puff that crosses the edge reappears on the other side.

```js
// tones: the light's direction lives here, not in code
const CLOUD_HIGH = { rim: '#6879a6', top: '#465783', body: '#2d3a60', belly: '#222c4e', bellyRows: 4 };   // moon above: belly in shade
const CLOUD_SCUD = { rim: '#1f2944', top: '#161e37', body: '#0e1529', belly: '#171b33', bellyRows: 3 };   // near black, belly warmed a step by the town
const CLOUD_DUSK = { rim: '#8a4868', top: '#6c3a62', body: '#52305a', belly: '#d07a6c', bellyRows: 4 };   // sun below: the belly glows

function cloudStrip(seed, y0, y1, n, size, tones, even) { // bases in y0..y1, n clouds per 900 px, size ~ length
  const w = 900, h = SKY_ROWS, cover = new Float32Array(w * h), r = mulberry32(seed), wrap = x => ((x % w) + w) % w, clouds = [];
  for (let k = 0; k < n; k++) {
    const base = Math.round(y0 + r() * (y1 - y0)), len = size * (.55 + r() * .9), rx = r();
    const cx = even ? (k + .5 + (rx - .5) * .5) * w / n : rx * w;   // even: one cloud per slot, so gaps are bounded
    const m = 2 + Math.round(len / 16), puffs = [];          // few big puffs: many small ones read as fish scales
    for (let p = 0; p < m; p++) {
      const u = p / (m - 1), px = cx + (u - .5) * len + (r() - .5) * 5;
      const rad = Math.max(4, size * .19 * (.5 + .9 * Math.sin(Math.PI * (.12 + .76 * u))) * (.75 + .5 * r()));   // tallest mid-cloud
      puffs.push({ px, py: base - rad * (.3 + .35 * r()), rad, bot: base - Math.floor(hash2(k * 31 + p, seed) * 3) });   // own flat bottom
    }
    clouds.push({ base, puffs });
  }
  clouds.sort((a, b) => a.base - b.base);                   // highest cloud first: a lower one lays its lit top over it
  // per cloud: its own coverage (ellipses squashed 1.2 in y, nothing below each puff's bot), then per column
  //   d = rows of this cloud above the pixel, e = rows below it
  //   d < 2 -> rim,  d < max(4, .07·size) -> top,  else body;  body with e < bellyRows -> belly
  //   a connected run of body under 40 px -> top (a sliver is noise, not a valley)
  // paint it over the strip and mark cover. No per-puff arcs, no 1-row underside: every band is 2+ rows.
  return { c, cover, w };                                   // cover: tells you when the moon is covered, and where a bolt starts
}

CLA = cloudStrip(31, 26, 150, 13, 84, CLOUD_HIGH);          // high deck: 13 clouds per 900 px, sky between them
CLB = cloudStrip(87, 64, 96, 10, 60, CLOUD_SCUD, true);    // scud, banded across the moon's rows, one cloud per 90 px slot
```

**Light only the cloud's exposed top.** Three versions failed before this one: a flat lit band
across each puff's top 22% left flat-topped wedges between puffs (small inverted steps); a
crescent following each puff's arc repeated the same arc puff after puff (fish scales); and one
lit row along the whole underside ran as a straight hairline across the sky, on the dark scud
well past the body you could see. Bands measured from the cloud's own outline, each at least two
rows, fix all three.

No dither anywhere in a cloud: flat bands are what make the edges read as clean pixel clusters.
The full function is in the starter's section 4.

**Through an opening, a cloud must still read as a cloud.** A dark scud seen through a breach
in a wall, with a dark sky behind it, reads as a hole or a smudge. Three things fix it:
- a belly band (3–4 rows, a step lighter on the scud), never a 1-row lit underside
- a faint town glow low in the sky (`+ .16·smooth(110, 230, y)` on the sky ramp), so the sky behind an opening is lighter than the cloud
- high-deck clouds low enough to show through the openings

Per frame, into the sky canvas (plate resolution), then scaled onto the backdrop:

```js
function drawSky(bx) {
  const x = skyCtx; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, BW, ROWS);
  tile(HIGH_DECK, offA);                       // offA += dt * 3       (moonlit, slow)
  tile(SCUD, offB);                            // offB += dt * (6 + 3.5 * gust)
  x.globalCompositeOperation = 'source-atop';  // silver edges near the moon, only on cloud pixels
  radial(x, MOONX, MOONY, 120, [[0, 'rgba(200,212,245,.55)'], [.45, 'rgba(150,170,225,.16)'], [1, 'transparent']]);
  if (LG > .02) radial(x, ...boltSource, 46, [[0, `rgba(225,234,255,${.8 * LG})`], [.5, `rgba(180,198,250,${.3 * LG})`], [1, 'transparent']]);   // the cloud it leaves glows
  x.globalCompositeOperation = 'source-over';
  if (bolt && LG_phase > .5) drawBoltPixels(x); // one depth: in front of both decks, from a cloud's underside down past the skyline
  if (LG > 0) { x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(205,218,255,${Math.min(.5, LG * .42)})`; x.fillRect(0, 0, BW, ROWS); }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(SKY_MASK, 0, 0);
  ctx.drawImage(skyCanvas, bx, 0, BW * S, ROWS * S);
}
```

**Check that clouds actually cross the moon.** Measure the decks' coverage per row and make sure it is
around 20–40% at the moon's row (`cover` arrays, no GPU readback). With shaped clouds, sample
`moonVis` over 10 minutes (`moon.mjs`, same maths as the update): with clouds at random x, 8 scud
clouds left the moon bare for 61.5 s at a time. Spacing the scud evenly (`even`: one cloud per
`900/n` px slot, centre jittered ±25% of the slot) with 10 clouds over rows 64–96 brought the
longest bare run to 13 s, mean 5.7 s. Then pick the deck's start offset so the moment that
matters (a still, the lightning) has the moon out. The starter's first moon
sat above both decks and was never covered, so the shafts never breathed. Moving the moon down
12 rows fixed it. Read cover at the moon to get `moonVis` (`1 - max(.9·scud, .6·high)`),
and multiply the shafts and water bars by it.

### Painterly clouds: radial blobs (for smooth painted plates)

Ten soft blobs, each with its own speed, every third one lit, squashed vertically:

```js
for (let k = 0; k < 10; k++) {
  const r = 70 + (k * 37) % 80, sp = 10 + (k * 7) % 19;
  const X = ((k * 131 + t * sp) % (w + 2 * r)) - r;
  const Y = 14 + (k * 53) % (h - 24) + Math.sin(t * .2 + k) * 6;
  const lit = k % 3 === 0;
  const col = lit ? `rgba(200,214,246,${.34 + LG * .5})` : 'rgba(9,13,28,.74)';
  // radial: col at 0, col at .6 (alpha .4 of it for lit), 0 at 1; ctx.scale(1, .5) around Y
}
// lightning: fill rgba(225,235,255,min(.65, LG*.55)); then destination-in the colour-keyed mask; draw smoothed
```

## 7. Lifting sway strips

Plants, cloth and hanging things painted into the plate are lifted out as strips, the hole
behind them is filled, and each strip row is redrawn with a sideways offset.

```js
// test(r, g, b, material): which pixels belong to the plant. Painted plates key by colour;
// procedural plates can use the material (a lawn and its blades share a ramp, so colour can't split them).
//   leaves:        g > r + 6 && g > b + 2
//   vines (paint): lum > 56 && g >= r - 2 && g > b - 4
//   grass (paint): lum > 84 && g > b + 14 && r > b
function lift(P, x, y, w, h, test, amp, sp, ph, fixed = 'top') {
  const d = P.d, m = new Uint8Array(w * h), m2 = new Uint8Array(w * h);
  // 1. key
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = ((y + j) * P.w + x + i) * 4;
    if (d[k + 3] && test(d[k], d[k + 1], d[k + 2], P.m[(y + j) * P.w + x + i])) m[j * w + i] = 1;
  }
  // 2. dilate one pixel, so the anti-aliased or dark outline comes along with the leaves
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = j * w + i;
    m2[q] = m[q] || (i > 0 && m[q-1]) || (i < w-1 && m[q+1]) || (j > 0 && m[q-w]) || (j < h-1 && m[q+w]) ? 1 : 0;
  }
  // 3. the fixing stays painted: the top 2 rows for things that hang, the bottom 2 for things that stand
  if (fixed === 'top') for (let i = 0; i < w * 2; i++) m2[i] = 0;
  else for (let i = w * (h - 2); i < w * h; i++) m2[i] = 0;
  // 4. copy the lifted pixels into the strip
  const c = canvas(w, h), g = c.getContext('2d'), o = g.createImageData(w, h), rows = new Uint8Array(h);
  for (let q = 0; q < w * h; q++) if (m2[q]) {
    const j = q / w | 0, i = q % w, s = ((y + j) * P.w + x + i) * 4;
    o.data.set(d.subarray(s, s + 4), q * 4); rows[j] = 1;
  }
  g.putImageData(o, 0, 0);
  // 5. fill the hole row by row from the nearest unlifted pixel, so nothing shows when the strip moves
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!m2[j * w + i]) continue;
    let l = i, r = i; while (l >= 0 && m2[j*w + l]) l--; while (r < w && m2[j*w + r]) r++;
    const src = l >= 0 && (r >= w || i - l <= r - i) ? l : r < w ? r : -1;
    if (src >= 0) { const a = ((y+j)*P.w + x + src) * 4, b = ((y+j)*P.w + x + i) * 4; d.copyWithin(b, a, a + 4); }
  }
  return { c, x, y, w, h, amp, sp, ph, rows, fixed };
}
```

Lift **before** `plate.done()` (the hole fill writes into the plate's pixels). For a painted
plate whose hole fill shows smears, a mirrored copy of the neighbouring pixels works too.

Draw each strip one plate row at a time. `u` is 0 at the fixing and 1 at the free end:

```js
function drawStrip(s, layerX) {
  const gu = 1 + .5 * gust + kick * 3;
  for (let j = 0; j < s.h; j++) {
    if (!s.rows[j]) continue;                                  // skip empty rows: big saving
    const u = s.fixed === 'bottom' ? 1 - j / s.h : j / s.h;      // 0 at the fixing, 1 at the free end
    const dx = Math.round(s.amp * Math.pow(u, 1.3) * gu *
      (Math.sin(time * s.sp + s.ph - u * 1.6) + .35 * Math.sin(time * s.sp * 2.3 + s.ph * 2 - u * 3)));
    ctx.drawImage(s.c, 0, j, s.w, 1, layerX + s.x * S + dx, (s.y + j) * S, s.w * S, S);
  }
}
```

The numbers: amplitude 3–7 plate px for ivy, 4–5 for a hanging banner, 1–2 for stiff reeds;
speed .7–1.15; phases spread (`i * 1.9`). A variant for painted strands in a game level is
`dx = sg * amp * u^1.5 * gust * (.65 sin(1.5t + ph + 2.2u) + .35 sin(3.3t + 1.7ph + 4u) + .35)`
with `gust = .55 + .45 sin(.37t) sin(.23t + 1)`. The `+ .35` leans the plant with the wind
instead of swinging it about a fixed centre.

For **grass** fixed at the bottom, use `fixed: 'bottom'`, and `drawStrip` takes `u = 1 - j/h`.
The strip must **end at the roots**. If blades root at several rows, paint them on a few
root rows and lift one 24-row band per root row. Otherwise a blade rooted halfway up its strip
swings at its base and slides off the ground.

### Anchors come from the plate

Never guess where something hangs from. Scan for it, and check it at load:

```js
// the lowest solid row in column x (hang a frond from a canopy's real edge)
function anchorBelow(x, solid, y0 = 0, y1 = 200) { let last = -1; for (let y = y0; y < y1; y++) if (solid(x, y)) last = y; return last < 0 ? y0 : last; }

// warn when a pour or leak has nothing painted in the 4 rows above it (it would float)
function checkAnchors() {
  for (const s of [...POURS, ...LEAKS]) {
    const P = s.z === ZB ? BACK.P : STAGE.P, x = Math.round(s.x); let ok = false;
    for (let y = Math.round(s.y) - 4; y < Math.round(s.y); y++) {
      const m = P.mat(x, y), a = P.d[(y * P.w + x) * 4 + 3];
      if (a && m !== M.SKY && m !== M.MOON) ok = true;
    }
    if (!ok) console.warn('floating source: nothing painted above', JSON.stringify(s));
  }
}
```

The capture harness reports console warnings, so a floating source shows up in the first
capture. That is where the self-test's waterfall, placed 8 px left of its cliff, was caught.

## 8. Rim maps and flash copies

Lightning should backlight the scene, not flood it. Two prebuilt canvases do that:

```js
// tops that border open air (or open sky): a flash from behind catches exactly these
function rimOf(P, open) {
  const A = (x, y) => x >= 0 && y >= 0 && x < P.w && y < P.h && !open(x, y);
  /* for each solid pixel: alpha 1 if the pixel above is open, .45 if two above is open, else 0;
     colour 170,190,255. Tops only: lit sides on long straight walls draw a frame round the plate. */
}
STAGE.rim = rimOf(stage, (x, y) => stage.d[(y * stage.w + x) * 4 + 3] === 0);        // transparent = open
BACK.rim  = rimOf(back,  (x, y) => back.m[y * back.w + x] === M.SKY);                 // sky = open

// a cool-tinted copy of the plate, drawn 'lighter' during the flash
function tinted(src, col) {
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0);   // keep the plate's alpha
  return c;
}
BACK.flash = tinted(back.c, '#7f98e0'); STAGE.flash = tinted(stage.c, '#5d70a8');
```

## 9. Surface masks

One row-strip mask per reflecting surface, in plate pixels, alpha = how mirror-like:

```js
function maskRows(P, y0, n, alphaOf) { /* alpha = alphaOf(x, y, material) for rows y0..y0+n */ }
BACK.water  = maskRows(back,  WATER_Y, rows, (x, y, m) => m === M.WATER ? .45 + .55 * smooth(.32, .66, fbm(x*.03, y*.9)) : 0);
STAGE.floor = maskRows(stage, QUAY_Y,  rows, (x, y, m) => m === M.PUDDLE ? 1 : m === M.FLOOR ? .5 : m === M.COPING ? .3 : 0);
```

In a game level whose floor scrolls, use a tiled puddle mask instead: a 960x50 canvas filled
`rgba(255,255,255,.42)` with 26 puddle ellipses at full alpha snapped to 4 px, scrolled with
the camera.

## 10. The debug view

Make the alive table visible: sky mask tinted cyan at .28, strip rects in magenta, catch lines
in yellow, landing bands labelled, pour sources in red, leak sites in white, a ruin's break line in
orange. You will find every misplaced source in seconds, and you need it again whenever the plate changes. The
starter's `debugView()` is 10 lines; keep the labels at 12 px.
