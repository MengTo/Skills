# Architecture: grid, layers, loop, camera

## Contents
1. Choosing the grid
2. The layer stack
3. Snapping rules
4. The composite (Canvas 2D)
5. When to move to WebGL
6. The loop: fixed step, hitstop, slow motion
7. Two clocks
8. Input buffer
9. Camera
10. File layout for a single-file game

## 1. Choosing the grid

Pick the scene size and the art pixel size once. Everything else (sprite scales, speeds, hitbox sizes, particle sizes) is measured in scene pixels and will be wrong if you change these later.

| Scene | PX | Art grid | Use |
|---|---|---|---|
| 1920×1080 | 3 | 640×360 | default: characters ~40 art px tall, detailed enough for readable poses |
| 1920×1080 | 4 | 480×270 | chunkier, closer to 16-bit |
| 1920×1080 | 2 | 960×540 | dense hi-bit look; effects cost 2.25× more fill |
| 1280×720 | 2 | 640×360 | same art grid, smaller backing store for weak devices |

Characters in a side-scroller read best at 11–13 % of screen height (about 120–140 px of a 1080 scene). Shorter and poses blur into one silhouette; taller and the room feels cramped.

## 2. The layer stack

```js
const W = 1920, H = 1080, PX = 3;

function makeCanvas(w, h, cpuReadback = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  // willReadFrequently keeps a canvas on the CPU, which is right for one we getImageData every frame
  const ctx = c.getContext('2d', cpuReadback ? { willReadFrequently: true } : undefined);
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

const [scene,  sctx] = makeCanvas(W, H);               // world art and sprites; gets lit
const [fxC,    fctx] = makeCanvas(W / PX, H / PX, true); // effects on the art grid; unlit; dithered
const [lightC, lctx] = makeCanvas(W / 4, H / 4);       // light map, 128 grey = as painted
const [glowC,  gctx] = makeCanvas(W / 4, H / 4);       // emissive halo, black = none
const [hudC,   hctx] = makeCanvas(W, H);               // HUD, menus, world text; unlit, crisp
```

Why each resolution:

- **Light at ¼**: lights are radial gradients. At quarter resolution they are blurred for free when scaled up with smoothing, and a 480×270 fill is cheap enough for dozens of lights.
- **Effects at ⅓ (the art grid)**: a spark that is 1 fx pixel is exactly 1 art pixel. Drawing effects on the 1920 scene would let them land between art pixels and look like vector overlays.
- **HUD at full**: text and thin bar outlines need full resolution, and the HUD must never be darkened by the light map.

Each frame, clear them like this:

```js
sctx.fillStyle = '#05070c'; sctx.fillRect(0, 0, W, H);
fctx.clearRect(0, 0, fxC.width, fxC.height);
hctx.clearRect(0, 0, W, H);

gctx.globalCompositeOperation = 'source-over';
gctx.fillStyle = '#000'; gctx.fillRect(0, 0, W / 4, H / 4);
gctx.globalCompositeOperation = 'lighter';           // halos add

lctx.globalCompositeOperation = 'source-over';
lctx.fillStyle = level.ambient;                       // e.g. 'rgb(72,80,108)': a cool, dim room
lctx.fillRect(0, 0, W / 4, H / 4);
lctx.globalCompositeOperation = 'lighter';           // lights add on top of ambient
```

Adding a light (world coordinates in, quarter-res gradient out):

```js
function lightAdd(x, y, radius, rgba, strength = 1) {
  const X = (x - camX) / 4, Y = (y - camY) / 4, R = radius / 4;
  const g = lctx.createRadialGradient(X, Y, 0, X, Y, R);
  g.addColorStop(0, rgba);
  g.addColorStop(0.5, withAlpha(rgba, 0.32));   // a fast falloff reads as a real point light
  g.addColorStop(1, withAlpha(rgba, 0));
  lctx.globalAlpha = Math.min(1, strength * 0.8);
  lctx.fillStyle = g;
  lctx.fillRect(X - R, Y - R, R * 2, R * 2);
  lctx.globalAlpha = 1;
}
```

**Light budget.** The ×2 composite clips at a light-map value of 128 × 2 = 255 per channel. Ambient plus every overlapping light must stay under about 230 where characters stand, or they turn white. Indoors (ambient around 75) there is room for a strong fire and a hit light on top. Outdoors at dusk (ambient around 115–125) there is almost none: scale every light by `lightScale` .5–.6 for that room and keep hit lights for the dark rooms. Check by reading the light layer under a character during a hit (testing.md section 8). The starter also enforces a hard ceiling (`LIGHT_MAX`, section 4), so a budget mistake flattens a highlight instead of whiting out the fighters.

**Emissive art.** Anything that should glow whatever the light (lit windows, lantern flames, runes, eyes) goes on the effects layer, which is composited after the light multiply, plus a `glowDot` for its halo. Bake the emissive pixels as a separate small canvas per room and draw it into the effects layer each frame at the room's parallax. Painted onto the scene, a lit window is darkened by the ambient indoors and blown out by its own light outdoors.

Flicker a fire light with two sines, not noise: `fl = .85 + .1*sin(t*9 + seed) + .06*sin(t*23 + seed*.3)`. Noise flicker strobes at 60 Hz; two sines breathe.

## 3. Snapping rules

1. Smoothing off on every canvas, on and only on when scaling the light and glow layers up.
2. Sprites: `ctx.translate(Math.round(x), Math.round(y)); ctx.scale(flip ? -PX : PX, PX)` then draw the frame at `(-ax, -ay)`. The sprite's own pixels are on its own grid at ×3.
3. Backdrop layers: bake them at art resolution, draw at ×3, and round their parallax offset to a multiple of PX: `-Math.round(camX * .22 / PX) * PX`.
4. Camera: `Math.round(cam.x)`. Shake: `snap(rand(-shake, shake))` so the whole frame jumps by whole art pixels.
5. Effects: convert to fx pixels with `Math.round((x - camX) / PX)` and draw with integer `fillRect`s.
6. Polygons for art (scanline fill, whole pixels), never `ctx.fill()` with antialiasing, when baking sprites.

The camera rounds to 1 screen pixel, not 3. Rounding it to PX makes slow pans judder visibly at 60 Hz; 1 px moves are invisible as sub-pixel error but keep motion smooth.

## 4. The composite (Canvas 2D)

This is the starter's `composite()`. It reproduces the WebGL chain closely enough to design against.

```js
const LIGHT_MAX = 'rgb(214,214,214)';   // light-map ceiling: ×2 tops out at ×1.68
const FLASH_MAX = .05;                    // screen-flash ceiling

function composite() {
  // 0. ceiling on the light map: min(light, 214) per channel. Stacked impact lights can't white out an area
  lctx.globalCompositeOperation = 'darken';
  lctx.fillStyle = LIGHT_MAX;
  lctx.fillRect(0, 0, W / 4, H / 4);

  // 1. lit = scene × light map. Smoothing ON for the light: it is a soft layer.
  litx.globalCompositeOperation = 'copy';
  litx.drawImage(scene, 0, 0);
  litx.globalCompositeOperation = 'multiply';
  litx.imageSmoothingEnabled = true;
  litx.drawImage(lightC, 0, 0, W, H);

  // 2. ×2, so 128 grey in the light map means "as painted" and brighter lights can lift the art
  vctx.globalCompositeOperation = 'copy';    vctx.drawImage(litC, 0, 0);
  vctx.globalCompositeOperation = 'lighter'; vctx.drawImage(litC, 0, 0);

  // 3. effects: dither soft alpha to whole pixels, then ×3 nearest, unlit
  ditherFx();
  vctx.globalCompositeOperation = 'source-over';
  vctx.imageSmoothingEnabled = false;
  vctx.drawImage(fxC, 0, 0, W, H);

  // 4. halo: glow layer (already fed by glowDot() and by the hot effects) plus a wider copy
  g2ctx.globalCompositeOperation = 'copy';
  g2ctx.imageSmoothingEnabled = true;
  g2ctx.drawImage(glowC, 0, 0, W / 8, H / 8);
  vctx.globalCompositeOperation = 'lighter';
  vctx.imageSmoothingEnabled = true;
  vctx.drawImage(glowC, 0, 0, W, H);
  vctx.globalAlpha = 0.8; vctx.drawImage(glow2C, 0, 0, W, H); vctx.globalAlpha = 1;

  // 5. a cached vignette, the screen flash, then the HUD on top of everything
  vctx.globalCompositeOperation = 'source-over';
  vctx.drawImage(VIGNETTE, 0, 0);
  if (flash > 0.004) {
    vctx.globalCompositeOperation = 'lighter';
    vctx.fillStyle = `rgba(200,225,255,${Math.min(FLASH_MAX, flash)})`;   // .05 adds ~12/255; .5 washed out every outline
    vctx.fillRect(0, 0, W, H);
  }
  vctx.globalCompositeOperation = 'source-over';
  vctx.imageSmoothingEnabled = false;
  vctx.drawImage(hudC, 0, 0);
}
```

The ordered dither on the effects layer:

```js
// 4×4 Bayer thresholds, scaled into .1..9 of full alpha
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  .map(v => (0.1 + 0.8 * (v + 0.5) / 16) * 255);

function ditherFx() {
  const w = fxC.width, img = fctx.getImageData(0, 0, w, fxC.height), d = img.data;
  for (let i = 3, p = 0; i < d.length; i += 4, p++) {
    const a = d[i];
    if (a === 0 || a === 255) continue;
    const x = p % w, y = (p / w) | 0;
    d[i] = (a > 229 || a > BAYER[(y & 3) * 4 + (x & 3)]) ? 255 : 0;
  }
  fctx.putImageData(img, 0, 0);
}
```

A 640×360 readback costs about 1 ms. The halo is fed from the effects layer (hot effects only, drawn before dust) at alpha .22 into the quarter-res glow canvas; that is the 2D stand-in for a bloom threshold. At .3 the contact area of a heavy hit bloomed over both fighters.

Cost guard: a full-screen `multiply` and two full-screen `lighter` passes are the expensive part. Keep the scene canvas at 1920×1080 even on a 4K display; CSS scales it.

## 5. When to move to WebGL

Move the composite to a fragment shader when you want any of: real bloom with a threshold, a soft knee instead of the ×2 clip, chromatic aberration, a shockwave, fog, film grain, or the dither on the GPU. Keep the layers exactly as they are and upload them as textures each frame; only `composite()` changes. That is the `pixel-game-shaders` skill. Keep the 2D composite as the fallback when `getContext('webgl2')` fails.

## 6. The loop

```js
const STEP = 1 / 60;
let acc = 0, last = 0, manual = false;

function loop(now) {
  requestAnimationFrame(loop);
  if (manual) return;                                   // a test owns the clock
  const dt = Math.min(0.05, (now - last) / 1000 || 0);  // a tab switch never fast-forwards the world
  last = now; acc += dt;
  let n = 0;
  while (acc >= STEP && n < 4) { acc -= STEP; n++; tick(); }
  render(); composite();
}

function tick() {
  clock += STEP;                       // real simulated time: input buffers, hit flashes
  if (menu) { updateMenu(); return; }
  if (hitstop > 0) { hitstop -= STEP; return; }   // freeze: no update at all
  const dt = STEP * (slowmo > 0 ? 0.3 : 1);
  slowmo = Math.max(0, slowmo - STEP);
  time += dt; frame++;                 // game time: animation, AI timers
  updatePlayer(dt);
  for (const e of enemies) e.update(dt);
  updateParticles(dt);
  updateCamera(dt);
  shake *= Math.exp(-9 * STEP);        // decays use STEP, so they run at the same speed in slow motion
  flash *= Math.exp(-7 * STEP);
}
```

Why skip the update instead of scaling dt: with dt = 0, timers that compare `t` against windows would stall correctly, but any code that integrates with a minimum step, or advances on `frame`, would not. Skipping is simpler and exactly what a shipped game does.

Hitstop values are *max*-combined (`hitstop = Math.max(hitstop, .14)`), never summed: two hits in one step should not freeze twice as long.

## 7. Two clocks

- `time`: frozen in hitstop, ×.3 in slow motion. Use for animation frames, AI timers, sway, flicker.
- `clock`: always +STEP per tick. Use for the input buffer (a press during a freeze is honoured afterwards) and for the hit flash (its two frames must stay two frames even if hitstop is 140 ms; otherwise a frozen foe stays a white ghost on the impact frame).

Never use `performance.now()` inside the simulation: a headless replay through `__step` would differ from the live game.

## 8. Input buffer

```js
const keys = {}, pressed = {};
function onPress(k) { pressed[k] = clock; }
// consume a press made in the last `buf` seconds: one press is one action
function tap(k, buf = 0.14) {
  if (clock - (pressed[k] ?? -1e9) <= buf) { pressed[k] = -1e9; return true; }
  return false;
}
```

- 140 ms buffers jump, roll and attacks; 260 ms for the combo chain (`tap('light', .26)` after the active window).
- Double-tap roll: a second press of the same direction within 260 ms sets `pressed.roll` and the roll direction.
- Mouse: click = light; held ≥ 320 ms = heavy; right button = guard. Suppress the context menu.
- Clear held keys on `blur`, or the character runs forever after an alt-tab.

## 9. Camera

```js
function updateCamera(dt) {
  let tx = player.x - 900 + player.dir * 110;
  const foe = enemies.find(e => !e.dead && e.alert > 0 && Math.abs(e.x - player.x) < 900);
  if (foe) tx = lerp(tx, (player.x + foe.x) / 2 - W / 2, 0.45);   // frame the fight
  cam.x = lerp(cam.x, clamp(tx, 0, level.w - W), 1 - Math.exp(-5 * dt));
}

// in render():
const sx = shake > 0.3 ? snap(randRender(-shake, shake) * shakeOption) : 0;
const sy = shake > 0.3 ? snap(randRender(-shake, shake) * 0.6 * shakeOption) : 0;
const sway = Math.round(Math.sin(time * 0.43) * 3 + Math.sin(time * 0.19 + 1) * 2);
camX = clamp(Math.round(cam.x) + sway, 0, level.w - W) - sx;
camY = -sy;
```

Shake uses `Math.random`, not the seeded simulation RNG: it is render-only, and drawing it from the sim RNG would make a replay depend on how many frames were rendered.

Use a faster rate (2.5–3) when a scripted moment (door, gate, boss intro) needs the camera to arrive, and slower (5 is the default) for play.

## 10. File layout for a single-file game

Sections in this order make a 1000-line file navigable, and every later section only depends on earlier ones:

1. constants, seeded RNG, helpers
2. canvases
3. input
4. sound
5. options and save
6. sprites (load or bake), `drawChar()` (procedural) or `spr()` (painted strips)
7. level data
8. bodies (`moveBody`, `groundAt`)
9. feel state, particles, lights
10. player
11. enemies
12. room drawing
13. camera
14. HUD and menus
15. loop, render, composite
16. test hooks, boot

When it grows past ~2500 lines, split along the same seams into ES modules; keep the test hooks in the entry module.
