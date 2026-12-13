# Driving the chain from the game

Read this when you wire effects to events (hits, spells, menus, doors), choose strengths, draw into
the light/glow/fx layers, or need per-area settings. Every number here shipped in a finished game,
except the select-screen ripple default and the selection light (section 10), which are the
starter's tuning; that game used the quiet 0.018 ring.

Contents
1. The model: a few numbers, kicked by events, decayed by the loop
2. State and decay code
3. Event table: what each kind of moment kicks
4. Rings: the shockwave function and its history
5. Lenses: per-frame, owned by whatever is on screen
6. Drawing into the layers (light, glow, fx, hud)
7. Camera, shake and coordinates
8. Per-area settings
9. Player settings and comfort
10. Character / menu select recipe

---

## 1. The model

Do not script effect timelines. Keep a handful of scalars (`ab`, `flash`, `fade`), a short list of
rings and a per-frame list of lenses. Events raise them (`Math.max`, so a small event never cancels
a big one in flight); the fixed-step loop decays them exponentially. Everything overlapping just
works: three hits in a row stack into one strong fringe that fades smoothly.

Why exponential: it never overshoots, needs no end time, and reads as a physical impulse. Why in the
fixed step: identical on 60 Hz and 144 Hz screens, and it freezes with hitstop (below).

## 2. State and decay code

```js
let ab = 0, flash = 0, fade = 1, shake = 0;
let rings = [];                 // [{x, y, r, s}] x,y in 0..1 of the screen from the top-left
let lens = [];                  // rebuilt every frame

const STEP = 1 / 60;
function frame(now) {
  // ... accumulate real time into acc ...
  while (acc >= STEP && n++ < 4) {
    acc -= STEP;
    if (hitstop > 0) { hitstop -= STEP; continue; }    // a hit freezes the world AND its effects
    update(STEP);
    shake *= Math.exp(-9 * STEP);                      // half-life 0.08 s
    flash *= Math.exp(-7 * STEP);                      // half-life 0.10 s
    ab    *= Math.exp(-6 * STEP);                      // half-life 0.12 s
    for (const r of rings) { r.r += STEP * 1.5;        // 1.5 screen-heights per second
                             r.s *= Math.exp(-3.2 * STEP); }   // half-life 0.22 s
    rings = rings.filter(r => r.s > 0.0005);
  }
  lens.length = 0;                                     // owners push again while drawing
  render();                                            // draws layers, pushes lenses
  post.upload('scene', scene); /* ...changed layers only... */
  post.render({ time, ab: 0.006 + ab, flash, fade, rings, lens, /* area settings */ });
}
```
Because decay sits after the hitstop `continue`, a 0.09 s hitstop holds the flash, the fringe and
the ring at their peak: the impact frame lands, then everything releases. Keep that ordering.

Feel of the constants: a ring of strength 0.03 (a selection that must read) reaches r = 0.75
screen heights in 0.5 s, by then at 20% strength (0.006, still about 6 px of push); a quiet 0.018
ring is down to 4 px there and mostly gone. From the centre of a 16:9 screen it meets the side edges (0.89
screen heights away) after 0.6 s. A 0.05 ring (a boss death) still pushes about 8 px when it gets there.

## 3. Event table

`max(x, v)` means raise to at least v; `= v` means set. Strength of a ring is in uv units of push
(0.018 = 19 px at 1080p at the crest, 0.03 = 32 px).

| Moment | Ring | ab | flash | Other |
|---|---|---|---|---|
| Menu: move selection (only when it changes) | 0.03 at the item, `ringW` .07 (quiet: 0.018, .05) | max .014 | | sound tick |
| Menu: confirm / begin | 0.03 at the item (optional) | = .03 | = .25 | fade out, start |
| Title menu choose | | max .02 | max .12 | |
| Equip an item / spend a point | 0.014 at the slot | max .012 / .016 | | |
| Player takes a hit | | = .012 | = .12 | shake 14, hitstop .09 |
| Critical hit | | | max .10 | hitstop .14, shake 13 |
| Small spell impact | 0.011 | | | |
| Charged heavy attack | 0.016 ahead of the hero | | max .05 | shake 10 |
| Spell burst / crystal shatter / orb pops | 0.018 x k (k 1 .. 1.6) | optional max .012 | max .06 | light flash at the point |
| Enemy ground slam | 0.022 at the impact | | | shake 18, pixel ring |
| Door / portal opens | 0.02 per door | | = .18 | shake 8 |
| Weapon art quake | 0.03 (heavy 0.055) | | .05 .. .10 | hitstop .1, shake 18..28 |
| Wide wave spell fires | 0.045 | | max .06 | |
| Boss core explodes | 0.05 | | = .30 | shake 22, slow-mo |
| Ambient lightning (no player cause) | | max .016 | | light map flash |
| Death | | +.004 while dead | | desat .16 + 0.6 * t, up to .85 |

Patterns worth keeping:
- Rings belong to physical force (impacts, bursts, doors, selections that "land"). Aberration
  belongs to shock to the viewer (getting hit, a choice, thunder). Flash belongs to light (a burst,
  a hit, a confirm). Most moments use one or two, rarely all three.
- Small UI ticks (hover, equip, toggle): ring 0.011 .. 0.018 and ab 0.012 .. 0.016. A full-screen
  choice (character, chapter, world) may go to 0.026 .. 0.03 with a wider band (`ringW` 0.07) and
  the birth ease below; past 0.03, or on small widgets, a UI ripple looks like an error.
- Flash above 0.3 washes the frame grey (it is additive). Reserve 0.25+ for once-a-scene moments.

## 4. Rings

```js
// x, y in screen px (subtract the camera first); s = push strength in uv
function shockwave(x, y, s = 0.03) {
  rings.push({ x: x / W, y: y / H, r: 0, s });
  if (rings.length > 4) rings.shift();     // the shader reads 4; the oldest is the weakest
}
```
The shader sums all rings, so two crossing rings add their push where they meet: that interference
is part of the charm. Keep 4: more costs nothing visible, fewer drops rings mid-travel when a
player mashes a menu.

## 5. Lenses

A lens exists only while its owner is on screen, so it is rebuilt every frame: clear the list at the
start of render, and let each orb, charged spell or projectile push itself while it draws.

Projectiles need no ease-out: on impact the lens simply stops being pushed and the burst ring
starts the same frame, which reads as the bend snapping outward. Ease out only owners that fade
on their own (an orb with a fixed life, a charge that is released):
```js
// inside the orb's draw:
const env = Math.min(1, t / 0.25) * Math.min(1, (life - t) / 0.15);   // ease in, snap out
if (lens.length < 4) lens.push({ x: (o.x - cam.x) / W, y: (o.y - cam.y) / H, r: 0.08, s: 0.42 * env });
```

| Owner | r (screen heights) | s |
|---|---|---|
| Spell being charged (k = 0..1 charge) | 0.05 + 0.05 k | 0.5 k |
| Spell cast flare | 0.05 + 0.05 k | 0.45 k |
| Projectile in flight | 0.07 | 0.3 |
| Wide wave projectile | 0.09 | 0.3 |
| Orb (starter) | 0.08 | 0.42 |

Keep s at or below 0.5. The shimmer term multiplies s by up to 1.35, and once s x 1.35 passes 1
(s > 0.74) the centre folds over itself and reads as a glitch. Pair every
lens with a light (`lightAdd`) and an emissive dot (`glow`): a bend with no source looks like a bug.
End a lens with a ring (burst) so it does not just vanish.

## 6. Drawing into the layers

Clear at the top of every render:
```js
gctx.globalCompositeOperation = 'source-over'; gctx.fillStyle = '#000'; gctx.fillRect(0, 0, gw, gh);
gctx.globalCompositeOperation = 'lighter';                   // glow: black + additive
lctx.globalCompositeOperation = 'source-over'; lctx.fillStyle = AMBIENT; lctx.fillRect(0, 0, lw, lh);
lctx.globalCompositeOperation = 'lighter';                   // light: ambient + additive lights
fctx.clearRect(0, 0, fw, fh); hctx.clearRect(0, 0, W, H);    // fx, hud: transparent
```

Ambient (the light map fill; 128 = the art as painted):

| Area | Ambient | Reads as |
|---|---|---|
| Dungeon | rgb(76, 84, 108) | dim and cold, ~0.6..0.85x |
| Machine hall | rgb(96, 100, 116) | |
| Arena | rgb(100, 106, 120) | |
| Ruins under open sky | rgb(112, 116, 130) | |
| Outdoors / menus | rgb(128, 128, 128) | neutral: no lighting change |
| Starter select room | rgb(50, 52, 70) | dark, so lights carve it |

A light: radial gradient, full colour at the centre, 32% at half radius, 0 at the edge. The same
helper draws glows (on the glow canvas, without tint). This is the starter's `radial()`:
```js
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;      // c = [r, g, b]
function radial(c, x, y, r, col, a, sy = 1, tint = 0) {             // c = lctx or gctx, in layer px
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.scale(1, sy);                       // sy < 1: a flattened pool on a floor
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.5, rgba(col, 0.32)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  if (tint) {               // paint OVER the ambient first, pulling the room toward the light's colour
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, a * tint);
    c.fillRect(-r, -r, r * 2, r * 2); c.globalCompositeOperation = 'lighter';
  }
  c.globalAlpha = Math.min(1, a) * (1 - tint * 0.6);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
const lightAdd = (x, y, r, col, a, sy, tint) => radial(lctx, x / 4, y / 4, r / 4, col, a, sy, tint); // screen px in
```
Shipped values (screen px; the light canvas is 1/4, so divide by 4 inside it):

| Light | r | a | sy | tint |
|---|---|---|---|---|
| Fire on the floor | 380 | 0.3 + 0.15 x beat | 1 | 0.5 |
| Lava / burning strip | w x 3 | 0.2 + 0.08 sin(2.3 t) | 0.25 | 0.4 |
| Small warm lamp | 130 | 0.1 + 0.07 sin(2.6 t) | 1 | 0.3 |
| Glowing pool on a floor | 240 + 40 k | 0.08 + 0.1 k | 0.28 | 0.35 |
| Enemy's own glow | 1.3..1.5 x height | 0.34..0.55, slow sine | 1 | 0.35..0.4 |
| Spell being charged | 160 + 280 k | 0.6 + 0.6 k | 0.45 | 0.3 |
| Impact flash (particle, life 0.18..0.35 s, a x a falloff) | 420..560 | 1 | 1 | 0.45..0.8 |
| Explosion (life 0.22 s) | 700 | 1.5 | 1 | 0.85 |

Tint 0.3..0.5 is what makes a fire turn the room orange rather than just brighter.
These alphas assume an ambient around 0.6..0.85x (rgb 76..112 fill). On a night or select-room
ambient at or below 0.5x (rgb 50..64), lights need about double the alpha (0.5..0.9) and tint
0.4..0.5, or their pools barely register.
Flicker the radius AND the alpha: `f = 0.82 + 0.1 sin(11t + k) + 0.08 sin(23t + 2.3k)`.

Glow (emissive): same radial helper on `gctx`, smaller radius, only for things that emit: flames,
gems, runes, the lit shaft (at 0.15..0.25), spell cores. A fire needs a big, saturated orange halo
(r 44 art px, alpha ~1) if you want heat haze over it (the haze keys off warm wide bloom).

fx (unlit, dithered): flames, sparks, embers, slashes, rings of pixels, projectiles. Use soft alpha
freely: the shader turns it into an ordered dither on the fx grid. Snap positions to the grid.

Feed effects back into the light: after drawing fx, `lctx.globalAlpha = 0.12; lctx.drawImage(fx, ...)`
(additive). A blade swing or spell then lights the wall it passes for free.

Lit vs unlit for small things: dust motes and pollen go into the LIT scene, so they appear only
inside light shafts and lamp pools. Embers and sparks go into fx (unlit): they glow in the dark.

## 7. Camera, shake and coordinates

- Rings and lenses take SCREEN fractions: `(worldX - cam.x) / W`, `(worldY - cam.y) / H`.
- Apply the same camera and shake to every layer with `setTransform`, scaled by the layer:
  scene `(1,0,0,1,-camX,sy)`, glow/light `(.25,0,0,.25,-camX/4,sy/4)`, fx `(1/3,0,0,1/3,-camX/3,sy/3)`.
  A layer that misses the shake offset makes lights swim off their lamps during every hit.
- Shake numbers (14, 18, 22...) are an amplitude in screen px: each tick pick a random offset in
  `+-shake` horizontally and `+-0.6 shake` vertically, snap it to whole art pixels, decay
  `shake *= exp(-9 dt)`. Choose the offset in the fixed step (not in draw) so re-rendering a frame is
  exact, and overscan: the shifted world exposes up to `shake` px of nothing at the edges, so draw
  the plate unshifted underneath (the starter does) or draw it a little larger than the screen.
  The HUD does not shake.
- `camX` uniform (world px) drives fog parallax: fog sheets drift at 0.72x and 1.3x the camera.
- `floorY` is the floor line as a fraction from the TOP (`floorPx / H`); wet shimmer is below it.

## 8. Per-area settings

| Uniform | Range used | Notes |
|---|---|---|
| thr | 0.88 .. 0.985 | 0.9 typical; 0.97+ for bright outdoor areas |
| bloom | 0.42 .. 0.62 | x 0.6 inside the shader |
| vig | 0.16 .. 0.42 | menus darker (0.4), play lighter (0.2..0.36) |
| tint | [1.02, 1.02, 1.06] cool .. [1.04, 1.0, 0.96] warm | keep within +-6% |
| desat | 0.16 | toward cool grey |
| curve | 0.25 | |
| fog | [.5, .62, .95] cold .. [1, .84, .8] warm .. [.8, .96, .62] swamp | |
| fogA | 0.42 .. 0.62 | 0 in menus unless the menu is a room |
| wet | 0.17 .. 0.45 | 0 on dry floors |
| heat | 1 | the warm-bloom key already limits it |

## 9. Player settings and comfort

Scale, never hard-code: `ab * [0, 0.5, 1][opt]`, `bloom * [0, 0.55, 1][opt]`, grain on/off,
fog on/off, shake on/half/full. Offer a reduced-flash option that caps `flash` at 0.1 and skips
rings above 0.03. Flash and aberration are the two effects people turn off first.

## 10. Character / menu select recipe

```js
const ITEMS_X = [W * 0.25, W * 0.5, W * 0.75];
const RIPPLE = { select: 0.03, width: 0.07 };  // THE knob. Quiet option: { select: 0.018, width: 0.05 }
let sel = 0, lit = [1, 0, 0];
function pick(i) {
  if (i === sel) return;                       // re-choosing the same item does nothing visible
  sel = i;
  ab = Math.max(ab, 0.014);
  shockwave(ITEMS_X[i], H * 0.5, RIPPLE.select);   // from the item's centre, not the click point
}
// when rendering: ringW: RIPPLE.width, and ease rings in so the ring does not pinch the figure it
// is born on: rings.map(r => ({ ...r, s: r.s * Math.min(1, r.r / 0.08) }))
function confirm() { flash = 0.25; ab = 0.03; fadeOut(); }
// per fixed step: ease the light toward the choice (exp 7: settles in ~0.4 s)
for (let i = 0; i < 3; i++) lit[i] += ((i === sel ? 1 : 0) - lit[i]) * (1 - Math.exp(-7 * dt));
```
Let `lit[i]` drive everything about the item: its light-map light and shafts, its glow, its text
colour, a 2 px lift of its label. The ripple says "something happened"; the light says "this one".

Make "this one" read at a glance through contrast, not brightness. The starter's values
(`SELECT_LIGHT = { dim: .7, key: .2, shaft: .5, haze: .075, pool: .55 }`, light canvas in art px):

| Part | How | Value |
|---|---|---|
| Others sink | `'multiply'` on the light map, after fires and candles, radial r 40 x 1.4 tall, rgb(40,42,62) | alpha `(1 - lit) * dim`, 0.8 at 60% radius |
| Key on the chosen figure | radial, item tint, r 34 | `0.04 + lit * key` |
| Shafts | 7 trapezoids, light map x `shaft`, glow x `shaft * 0.6`, scene haze alpha `haze +- 0.05` | breathing on their own sines |
| Warm pool | radial on the floor, rgb(255,196,128), r 50, `sy` 0.35, tint 0.3 | `lit * pool`; 40% of it on the plinth face |
| Bloom where beams land | glow, rgb(255,170,90), r 22, `sy` 0.3 | `lit * 0.1` |

Measured on the starter (mean luminance inside each niche, 4K still): chosen 38..50, others 8..10,
about 4..5x (it was 2x when only the chosen niche was brightened). Keep the key low: pale armour
under a 0.32 key clipped 1% of the figure; at 0.2 it holds its highlights.
