---
name: pixel-game-shaders
description: "Build a WebGL2 post-processing chain for 2D canvas games and pixel-art UIs: shockwave ripples from a hit or a menu choice (with a ripple history so rings overlap), lens bends around spells, chromatic aberration (resting base plus event kicks), bloom from a bright pass and an emissive layer, a light map for pixel art, heat haze over fires, wet-floor shimmer, pixel-grid dithered fog, dithered effect alpha, grade, vignette, grain, flash and fade, driven by game events and decayed in a fixed-step loop. Ships a drop-in post.js, a character-select starter and a headless capture harness. Use when someone wants a canvas or pixel game to feel juicy, premium or alive: 'add post processing to my canvas game', 'ripple shader when I select a character', 'screen distortion on hit', 'chromatic aberration', 'bloom for pixel art', 'light map', 'heat haze', 'dithered fog', 'screen flash', 'lens distortion', even if they name only one effect."
---

# Pixel game shaders: the post chain

![The starter: choosing a class sends a ripple across the stone wall and lights its alcove](assets/preview.webp)

One WebGL2 chain sits between a 2D canvas game and the screen. The game keeps drawing with the
Canvas 2D API into a few layers; the chain lights them, makes them glow, bends them, splits their
colour and grades them, in under a millisecond of GPU time. Effects are driven by a handful of
numbers that game events kick and the fixed-step loop decays, so overlapping events always blend.

Neighbouring skills: building the game itself (loop, camera, shake, hitstop, particles, sprites) is
`pixel-game`; living painted backgrounds (rain, parallax, reflections, swaying strips) is
`animated-pixel-backgrounds`. This skill is the shader chain and how events drive it.

## What is in this folder

| File | What it is | When to read |
|---|---|---|
| `assets/post.js` | the chain: `createPost(canvas)` -> `upload(layer, canvas)`, `render(uniforms)`. Classic script (works from file://) | copy it into every project |
| `assets/index.html` | character-select starter: three lit alcoves, choosing sends a ripple + aberration kick; keys fire every effect | copy its structure: layers, state, decay, hooks |
| `assets/capture.mjs` | headless Playwright harness: deterministic 3840x2160 stills and 1:1 crops via `__step` | every time you verify |
| `references/shader-source.md` | the full GLSL, commented stage by stage, plus host code | when writing, porting or debugging the shader |
| `references/driving-effects.md` | event table, decay code, lens owners, light/glow drawing, per-area settings | when wiring effects to gameplay or menus |
| `references/pitfalls-and-verification.md` | symptom -> fix table, upload cost, NaN, dither grid, capture recipe | when something looks wrong, and before shipping |

## Workflow

1. **Copy `assets/post.js`** next to the game and load it with a classic `<script src>` before
   the game script. Size the output canvas once (1920x1080 is the reference; keep W and H divisible
   by 24 so W/3, W/4, W/8 are whole). CSS: letterbox it and set `image-rendering: pixelated`.
2. **Split drawing into layers** (table below). Most games need scene, glow, light and HUD on day
   one; add fx when effects should be unlit and dithered.
3. **Add the effect state** (`ab`, `flash`, `fade`, `rings[]`, `lens[]`), the decay lines in the
   fixed step, and `shockwave()` (see "Driving it"). Wire events with the numbers in the table.
4. **Each frame:** clear the layers, draw, push lenses while drawing, `post.upload()` the layers
   that changed, `post.render({...})`. Without WebGL2 `createPost` returns null: draw scene + HUD
   to a 2D context instead so the game still runs.
5. **Make frames exact, then verify** with `assets/capture.mjs` (headless only):
   - one `tick(dt)` (hitstop check, then update + decay) called by BOTH the rAF loop and
     `__step(n)`; start paused on `?still` (capture.mjs appends it); seeded RNG; no randomness
     or accumulation inside draw, so `{"rerender": ...}` prints `identical`;
   - `__fx.*` to fire every effect, `__fx.state` to read rings/lenses, `{"until": ...}` to land
     on event frames instead of guessing step counts;
   - stills at 3840x2160: the ripple 8, 11 and 14 steps after the event (at 2..3 steps it is only
     50..80 px out), the lens, the hit (aberration + flash); close-up crops of the busiest area;
     console clean; diff on/off frames to prove subtle effects (heat, fog, wet). To judge a ring,
     shoot the frame, empty the ring list, `{"step": 0}`, shoot again, and count changed pixels;
   - judge rings and selection in motion, not stills: step every frame with `__step(1)`, screenshot
     at 1920x1080, pipe to ffmpeg (`-f image2pipe -framerate 60`, `scale=3840:2160:flags=neighbor`,
     libx264, CRF 18..20, yuv420p). Frame-exact, never drops a frame, same clip every run;
   - compare against `bypass: true` (the starter's `P`: every layer raw, no post) for each change.
6. **Tune per area** (threshold, bloom, vignette, tint, fog colour, ambient) and expose player
   settings for aberration, bloom, grain, fog and flash.

## The layers

| Layer | Size (1920x1080 out) | Filter | Cleared to | What goes in it | Why separate |
|---|---|---|---|---|---|
| scene | W x H | NEAREST | the art | everything lit: world, characters, props, dust motes | it is multiplied by the light map; NEAREST keeps art pixels square through every bend |
| glow | W/4 | LINEAR | black, then `'lighter'` | deliberate emissive halos: flames, gems, runes, spell cores, faint shaft haze | blooms at full strength regardless of threshold; dim-but-glowing things still glow |
| light | W/4 | LINEAR | ambient colour, then `'lighter'` | radial lights, shafts, pools; 12% of fx | 128 grey = as painted, darker = unlit room, up to 2x lit |
| fx | art grid (W/3 at 3x art, W/4 at 4x) | NEAREST | transparent | unlit effects: sparks, embers, flames, slashes, projectiles | not lit, not split by aberration, soft alpha becomes ordered dither |
| fx2 | W x H | NEAREST | transparent | full-res hand-drawn effect frames | same as fx at screen resolution, dithered on 2x2 cells |
| hud | W x H | NEAREST | transparent | UI and text | never distorted, graded or grained; flash and fade still apply |

Draw art at the art grid (e.g. 480x270) and scale it by an integer into the scene with smoothing
off. Keep the UI on the same pixel size (a 5x7 bitmap font at 4x on a 4x art grid) so UI and art
share one grid.

## The chain

```
bright:  scene x min(light*2, 1.6), smoothstep(thr, thr+.18, maxRGB) x .55  + glow + fx x .1 + fx2 x .1  -> A (W/4)
blur:    A -> A (r 1, tight "bloom")   A -> C (W/8, r 1)   C -> C (r 1.6, wide "bloom2")      5-tap linear Gaussian
final:   rings + lenses + heat + wet  -> displaced u
         aberration (scene R at u+off, G at u, B at u-off)
         x light map (4 taps, x2, cap 2)
         + fog (art grid, 14 levels, dithered, lit)
         mix fx, fx2 (dithered alpha)   + bloom x amount x .6 (less over effects)
         desat -> tint -> s-curve -> vignette -> grain -> HUD -> + flash -> x fade
```
Everything that moves the image moves the lookup `u` first, so all layers stay registered; the
frame (vignette, grain) and the HUD use the undisplaced `uv`.

## Techniques and the numbers that make them look right

### Shockwave rings (the selection ripple)
- Band: `exp(-((dist - r) / ringW)^2) * s`, distance in screen heights (aspect-corrected). `ringW`
  0.05 (the default) is about 54 px at 1080p: thick enough to bend a whole brick, thin enough to
  read as a line; 0.07 bends more wall, so a ring reads at a glance in motion.
- Push: outward along the radius, `normalize(e + 1e-5) * g / vec2(aspect, 1)`. Rings also add
  `ring * 0.04` to the aberration, so the crest fringes.
- Travel 1.5 screen heights per second (`r += 1.5 * dt`); strength decays `s *= exp(-3.2 * dt)`
  (half-life 0.22 s). It leaves a 16:9 screen in ~0.6 s at a fifth of its strength: fast, light.
- Strength `s` is uv push at the crest: 0.011 small hit, 0.014..0.018 a quiet UI tick, 0.022 slam
  or burst, 0.026..0.03 a full-screen choice that must read, 0.03 default impact, 0.045..0.055 big
  spell or quake, 0.05 boss death.
- Ease each ring in over its first 0.08 screen heights (`s * min(1, r / 0.08)` when you hand rings
  to `render`). A ring born on a figure otherwise pinches it for two frames: the band covers its own
  centre and squeezes whatever stands there.
- History: keep up to 4 rings; push each new one and drop the oldest; prune below 0.0005. The
  shader sums them, so a fast player arrowing through a menu gets overlapping rings that cross.
- Character select: on a CHANGE of selection only, `shockwave(itemCentreX, H * 0.5, RIPPLE.select)`
  and `ab = max(ab, 0.014)`. Keep it one named knob, `RIPPLE = { select: 0.03, width: 0.07 }` (width
  goes to `ringW`): that reads at a glance in motion, changing 1.6..2x the pixels of the quiet
  setting. The subtle option is `{ select: 0.018, width: 0.05 }`: elegant on a busy screen,
  easy to miss on a dark one. Confirm: `flash = 0.25`, `ab = 0.03`, then fade out.

### Chromatic aberration
- Radial from the screen centre: `off = (u - 0.5) * (ab + ring * 0.04)`; R at `u + off`, B at `u - off`.
- Resting base 0.006 (about 6 px of split at a 1080p corner, none at the centre) plus kicks:
  0.012 hurt, 0.014 menu choice, 0.016 thunder or level-up, 0.02 title choice, 0.03 confirm.
- Kick with `max`, decay `exp(-6 * dt)` (half-life 0.12 s). Add 0.004 while the player is dead.
- Only the scene is split: fx, fx2 and the HUD stay crisp. Tiny bright scene details become RGB
  confetti; keep them few or move them to fx.

### Lens bends
- Per-frame list (max 4) rebuilt while drawing; each owner pushes `{x, y, r, s}` in screen 0..1.
- `k = exp(-q*q*2.2)`, `u -= e / A * k * s * (1 + 0.35 sin(22 t - 9 q))`: pulls the lookup toward
  the centre, magnifying the room behind, shimmering outward at 3.5 Hz. Adds `k * s * 0.06` fringe.
- r 0.05..0.09 screen heights, s 0.3 (projectile) .. 0.5 (fully charged); keep s <= 0.5 (folds past 0.74).
- Ease in over 0.25 s, out over 0.15 s, and end with a ring. Always pair with a light and a glow
  dot: a bend with no visible source reads as a bug.

### Bloom
- Threshold on the LIT max channel: `thr` 0.88..0.93 (0.97+ outdoors), knee 0.18, gain 0.55.
- The glow layer is where bloom really comes from. Keep `thr` high so painted pale stone does not
  bloom, and draw halos on purpose.
- Two radii: 1/4 res tight (weight 0.6) and 1/8 res wide (0.7), added at `bloom * 0.6` with
  `bloom` 0.42..0.62, reduced 80% on top of effect pixels so effects keep their silhouette.

### Light map
- Fill with the ambient every frame: dungeon rgb(76,84,108), menus 128 grey (neutral), a dark
  select room rgb(50,52,70). Lights are additive radial gradients (centre colour, 32% at half
  radius, 0 at the edge); `tint` 0.3..0.5 first paints the colour over the ambient so a fire turns
  the room orange, not just brighter. Flatten floor pools with `sy` 0.25..0.45.
- Read with 4 diagonal taps 1.5 texels out, x2 so 128 = 1.0, capped at 2.0.
- Light shafts: trapezoids in the light map (they light what they cross, alpha x 0.5), a copy in
  glow (x 0.3, bloom haze), and the visible beam drawn additively into the scene at full res;
  7 shafts, scene alpha 0.075 +- 0.05 each, each breathing on its own sine.
- A selection reads by contrast, not brightness. Multiply the light map DOWN inside the items that
  are not chosen (`'multiply'`, rgb(40,42,62) at `(1 - lit) * 0.7`, after the fires and candles so
  they are shaded too), and warm the chosen one: an amber floor pool (rgb 255,196,128, alpha 0.55,
  tint 0.3, `sy` 0.35) plus a key of only 0.2 on the figure. The chosen item stays below white and
  still wins at a glance; brightening it alone just clips pale armour.
- Feed 12% of the fx layer into the light map so blades and spells light the walls they pass.

### Heat haze
- Keyed off the wide bloom: `heat = clamp((r - max(1.35 g, 2.2 b) - 0.06) * 4, 0, 1)`. Only
  clearly orange-red glow shimmers; candle-white, gold and violet never do. No masks to author.
- `u += (sin(150 uv.y + 7 t), cos(95 uv.x + 5 t)) * 0.0011 * heat`: 2 px at 1080p, fast.
- A fire needs a big saturated halo in glow (rgb 255,104,28 at alpha ~1, radius ~40 art px).

### Wet floor shimmer
- Below the floor line only (`floorY` from the top), x shifts by `sin(310 y + 3.2 t) + sin(127 y - 1.7 t)`
  times 0.0011, ramping in over 1/26 of the screen and skipping the first 0.006 so the lip stays crisp.
- It needs something to move: a flipped, faded copy of the room (or its bright parts) on the floor.
  `wet` 0.17..0.45 per area.
- It has no mask: everything below the line moves, including pit lips and wall feet. Design so
  only floor sits below `floorY`, or add a mask sampler (pitfalls reference).

### Fog on the pixel grid
- Two fbm sheets (feature scales 560 and 380 px, drifting about 12 and 13 px/s in opposite
  directions, parallax 0.72x and 1.3x the camera), thickest at the floor, quantised to the art grid, posterised to 14 levels
  with an ordered dither, multiplied by `light^2 * 0.3 + bloom * 0.9`. Fog only shows where light
  is: shafts and lamp pools become volumetric for free. `fogA` 0.42..0.62.

### Dithered effect alpha
- `a > 0.9` is solid; else `step(0.1 + 0.8 * bayer(cell), a)` with the cell on the layer's own
  texel grid in displaced space. Soft gradients drawn into fx come out as clean pixel dither.

### Grade and frame
- Desaturate 0.16 toward a cool grey `lum * (0.82, 0.9, 1.08)`; tint within +-6%
  ([1.02, 1.02, 1.06] cold, [1.04, 1, 0.96] warm); s-curve 0.25; vignette 0.16..0.42 with
  `smoothstep(1.25, 0.35, length((uv - .5) * (1.25, 1)) * 1.6)`; grain +-1.5% on a 2x2 grid, new
  every frame. HUD after grain. Flash adds `(0.8, 0.9, 1.0) * flash` and decays `exp(-7 dt)`;
  fade multiplies everything.

## Driving it

```js
let ab = 0, flash = 0, fade = 1, rings = [], lens = [];
function shockwave(x, y, s = 0.03) {                     // screen px, camera already removed
  rings.push({ x: x / W, y: y / H, r: 0, s }); if (rings.length > 4) rings.shift();
}
// in the fixed 1/60 step, AFTER the hitstop check (hitstop then freezes the effects at their peak):
flash *= Math.exp(-7 * dt); ab *= Math.exp(-6 * dt);
for (const r of rings) { r.r += 1.5 * dt; r.s *= Math.exp(-3.2 * dt); }
rings = rings.filter(r => r.s > 0.0005);
// each frame:
lens.length = 0; drawEverything();                       // owners push lenses while drawing
post.upload('scene', scene); post.upload('glow', glow); post.upload('light', light); post.upload('fx', fx);
if (hudChanged) post.upload('hud', hud);
post.render({ time, ab: 0.006 + ab, flash, fade, lens, thr: 0.9, bloom: 0.55,
  rings: rings.map(r => ({ ...r, s: r.s * Math.min(1, r.r / 0.08) })),   // eased in at birth
  ringW: 0.05,                                   // 0.07 on a select screen, so the choice reads
  vig: 0.35, tint: [1.02, 1, 1.04], fogA: 0.5, fog: [0.56, 0.62, 0.86], floorY: 0.8, wet: 0.3 });
```
Hitstop and shake belong to the game (see `pixel-game`), but they meet the chain here: decay sits
after the hitstop check so a 0.09 s hitstop holds the flash and fringe at their peak; shake is an
amplitude in screen px (14 for a hit), offset picked per tick, snapped to whole art pixels,
decayed `exp(-9 dt)`, applied to every world layer but not the HUD, with the plate drawn
unshifted underneath so the edges never show the void. The starter's `E` does all of it.

Rules of thumb: rings are physical force (impacts, bursts, doors, a choice that lands);
aberration is shock to the viewer (being hit, a choice, thunder); flash is light (bursts, hits,
confirms). Most moments use one or two of the three. The full event table, lens owners, light
values and per-area settings are in `references/driving-effects.md`.

## The starter (`assets/index.html`)

A character-select room on a 480x270 art grid at 4x: three alcoves with procedural characters,
candles, two braziers, a wet floor. The chosen alcove gets seven breathing shafts, a key light, a
warm floor pool and motes that only show in its light; the other two sink into shadow. The two
knobs at the top, `RIPPLE` and `SELECT_LIGHT`, set how hard a choice lands and how far it stands
out. Choose with arrows, 1-3 or a click: ripple from that alcove plus an aberration kick. Enter:
flash, big ring, fade out and back. Q shockwave at the cursor, W
lens orb that drifts and bursts, E take a hit (flash, aberration, hitstop, shake), H/F/G
heat/fog/wet, P post off (every layer raw). Hooks: `__step(n)`, `__pause()`,
`__fx.{pick, begin, hit, shockwave(x,y,s), lens(x,y), set({...}), state}`; `?still` starts paused.
Reuse its structure (layers, state, `tick`, decay, `present()`), replace the art.

## Pitfalls (details and fixes in references/pitfalls-and-verification.md)

- **Aspect:** measure ring and lens distance in screen heights, and divide the push back, or rings
  are ovals and pushes are 1.78x stronger sideways.
- **Flipped Y:** set `UNPACK_FLIP_Y_WEBGL` once; flip every position uniform in one place.
- **Upload cost:** each 1080p canvas upload is 8.3 MB. Upload on change, reuse storage
  (`texSubImage2D`); the scene can be uploaded at art resolution (16x less) at the cost of
  stepped, art-pixel distortion.
- **NaN:** `normalize(e + 1e-5)`; one NaN in a texture that is blurred becomes a black frame.
- **Dither vs pixel grid:** Bayer cells must be the layer's own texels in displaced `u`, or the
  dither is finer than the art and crawls during ripples. Fog on the art grid.
- **Straight alpha:** leave `UNPACK_PREMULTIPLY_ALPHA_WEBGL` false or effects get dark fringes.
- **Black scene:** the light layer is a multiplier; fill it with the ambient every frame.
- **Decay in the fixed step,** after the hitstop check; never per rendered frame.
- **Captures:** real-time screenshots of a ring are 160 px late; always capture through `__step`.

## Cheap vs premium

| Cheap | Premium |
|---|---|
| Ripple from the click point, strong (0.05), on every hover | ripple from the item's centre, 0.03 (0.018 quiet), eased in, only when the choice changes |
| Selection shown by brightening the chosen item | the others sink (multiply), the chosen gets a warm pool; contrast, never white |
| Aberration always high, or only on events | a quiet 0.006 base that breathes up on events and decays in 0.12 s |
| Bloom from a low threshold: walls glow | high threshold; glow drawn on purpose in an emissive layer |
| Flat light: everything lit equally | ambient carved by lights; fog and motes visible only in light |
| Soft alpha effects (semi-transparent smears) | dithered on the effect's own pixel grid |
| HUD rippling and graded | HUD crisp on top; only flash and fade touch it |
| Lens with no source | lens + light + glow dot, ending in a ring |
| Heat haze painted with a mask everywhere | haze keyed off warm bloom: only over real fire |
| Effects that fade on wall-clock time | exponential decay in the fixed step, frozen by hitstop |
| Flash 0.5 on every hit | 0.05..0.12 for hits, 0.25 once a scene |
| Grain over the UI | grain under the UI, 2x2, +-1.5% |
| No before/after | `bypass` toggle and a still of both for every change |
