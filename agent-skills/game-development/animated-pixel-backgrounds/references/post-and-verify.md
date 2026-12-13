# The minimal post pass, and verifying a living plate

## Contents
1. What the minimal post does, and where it stops
2. The shaders
3. Driving it from JS
4. Without WebGL
5. Deterministic hooks
6. The headless capture harness
7. What to capture
8. Judging the stills
9. Performance budget
10. A 4K motion clip

---

## 1. What the minimal post does

Four things, at the end of every frame:
- **Bloom:** from a bright pass of the scene plus the emissive glow layer, blurred at 1/4
  and 1/8 resolution
- **Aberration:** a little chromatic aberration that grows toward the corners (none inside the
  middle 30%), plus decaying event kicks. It splits only the blurred, low-frequency part of the
  image and the bloom, never the full-resolution pixels, so fine detail stays one colour
- **Grade:** a cool desaturation, a mild s-curve and a vignette
- **Grain:** on a 2x2 cell grid, re-rolled every frame

That is all a living plate needs. Shockwaves, lens bends, heat haze, light-map multiply,
Bayer-dithered pixel fog and flashes are the `pixel-game-shaders` skill's chain. Use that
chain instead of this one when the scene is part of a game.

## 2. The shaders (WebGL2)

```glsl
// fullscreen triangle, no buffers
#version 300 es
out vec2 uv;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0, 1); }
```

```glsl
// BRIGHT: what blooms = scene above a threshold (soft knee) + the emissive layer
#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D scene, glow; uniform float thr;
void main(){
  vec3 c = textureLod(scene, uv, 0.).rgb;                          // the scene is mipmapped (for FINAL): read level 0
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(thr, thr + .18, l) * .55 + texture(glow, uv).rgb, 1.);
}
```

```glsl
// BLUR: 5-tap separable gaussian using linear filtering (9 taps' worth)
#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 d;
void main(){
  vec3 c = texture(t, uv).rgb * .227;
  c += (texture(t, uv + d * 1.385).rgb + texture(t, uv - d * 1.385).rgb) * .316;
  c += (texture(t, uv + d * 3.231).rgb + texture(t, uv - d * 3.231).rgb) * .0703;
  o = vec4(c, 1.);
}
```

```glsl
// FINAL
#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D scene, bloom, bloom2;
uniform float ab, bloomAmt, desat, vig, grain, time, curve, clean, lod;   // ab: px at the corner; clean .3; lod 4
uniform vec2 res;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 d = (uv - .5) * vec2(res.x / res.y, 1.);
  float rr = length(d) / length(vec2(.5 * res.x / res.y, .5));     // 0 at the centre, 1 in the corners
  float k = max(0., (rr - clean) / (1. - clean));                  // a clean middle, then r^2
  vec2 off = normalize(d + 1e-6) * ab * k * k / res;
  // split only the low-pass: the full-res pixel plus the shifted difference of the 16x-blurred mip.
  // Edges get a soft warm/cool lean; a 1 px rain streak or mullion has no energy at lod 4 and stays white
  vec3 c = texture(scene, uv).rgb, lo = textureLod(scene, uv, lod).rgb;
  c.r += textureLod(scene, uv + off, lod).r - lo.r;
  c.b += textureLod(scene, uv - off, lod).b - lo.b;
  vec3 b = texture(bloom, uv).rgb * .6 + texture(bloom2, uv).rgb * .7;
  c += b * bloomAmt * .6;
  vec3 bs = vec3(texture(bloom, uv + off * 2.).r, 0., texture(bloom, uv - off * 2.).b) * .6
          + vec3(texture(bloom2, uv + off * 2.).r, 0., texture(bloom2, uv - off * 2.).b) * .7;
  c.rb += (bs.rb - b.rb) * bloomAmt * .6;                          // the halos split twice as far: that is the lens character
  float l = dot(c, vec3(.3, .59, .11));
  c = mix(c, vec3(l) * vec3(.82, .9, 1.08), desat);               // drain toward a cool grey, not a neutral one
  c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), curve);
  float v = smoothstep(1.25, .35, length((uv - .5) * vec2(1.25, 1.)) * 1.6);
  c *= mix(1., v, vig);
  c += (hsh(floor(uv * vec2(960., 540.)) + fract(time * 7.31) * 91.) - .5) * .03 * grain;   // grain per 2x2 cell
  o = vec4(c, 1.);
}
```

## 3. Driving it

```js
// textures: scene (W x H, MAG NEAREST to keep the pixels sharp, MIN LINEAR_MIPMAP_LINEAR, generateMipmap after
//           every upload: FINAL reads mip 4 for the aberration), glow (W/4, LINEAR)
// FBOs: A, B at W/4; C, D at W/8 (LINEAR)
upload(sceneTex, sceneCanvas); upload(glowTex, glowCanvas);        // texImage2D from the canvases, UNPACK_FLIP_Y
run(BRIGHT -> A);
blur(A, B, A, 1);      // horizontal into B, vertical back into A   (1/4 res)
blur(A, D, C, 1);      // down to 1/8
blur(C, D, C, 1.6);    // wider again
run(FINAL -> screen, { scene, bloom: A, bloom2: C, ...uniforms });
```

Uniforms that look right for a night scene:

| uniform | value | note |
|---|---|---|
| `thr` | .9 | only lamps, the moon and lit glass bloom; .88–.985 in game levels |
| `bloomAmt` | .55 | .24–.55 |
| `ab` | 4 px + kicks, cap 16 | px of split at the corner; lightning kick +12, decaying by `exp(-6dt)`; `clean` .3, `lod` 4 |
| `desat` | .14 | .16 on a painterly title |
| `curve` | .25 | |
| `vig` | .35 | .16–.4 |
| `grain` | 1 (amplitude .03) | |

Getting the context: `canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })`.
`preserveDrawingBuffer` lets headless screenshots read the canvas between frames. Compile errors
throw. Catch them, log them with `console.error`, and fall back to 2D.

Event kicks: `ab = max(ab, kick)`, decaying by `exp(-6dt)`, and pass `min(cap, rest + ab)`.

**Aberration must never split fine detail.** The old pass shifted the full-resolution red and blue
channels by `(uv - .5)·ab`. A 1–3 px bright line (a rain streak, a window mullion, a candle, a lamp,
a far window) is narrower than the shift, so it came apart into a red line and a cyan line: in the
lightning still, rain all over the frame turned into red/cyan pairs and the candle window got
rainbow mullions. What was tried:
- **Whole art-pixel offsets** (round the shift to 3 px): the plate's pixels stay square, but rain
  and rings are drawn at screen resolution, so they still split, now by 3 px.
- **Capping the kick, radial falloff alone:** fewer fringes, but every streak in the outer half still
  splits; a clean centre only moves the problem.
- **Split only the low-pass and the bloom (the starter):** at mip level 4 (16x16 px) a thin line has
  almost no energy, so it stays white, while big light/dark edges (a lit window in a dark wall, the
  moon, the sky against a silhouette) lean warm on one side and cool on the other. Mip 3 still left
  soft red/cyan bands beside the mullions; 4 removed them. The bloom halos, split twice as far, carry
  the lens character in the flash.

**Measure it.** Render the same frame with and without aberration (`fringe.mjs`: `post.render()`
with `ab: 0`) and count pixels where `|Δ(R−B)| > 24/255`, and of those the hairlines: where the
difference map changes by more than 20 from its 5x5 box mean. On the lightning peak (frame 305) the
old pass gave 199,732 fringe pixels, 123,124 of them hairlines, max |Δ(R−B)| 340; the starter gives
1,635, no hairlines, max 37. The calm frame went from 65,412 to 0.

## 4. Without WebGL

Draw the scene canvas onto the visible canvas, then the glow canvas scaled up in `lighter` at
.6, then a radial vignette. The plate stays alive; only the soft bloom is lost.

## 5. Deterministic hooks

Separate `update(dt)` (everything that moves, all randomness, fixed 1/60 s step) from `draw()`
(no randomness, no state changes except scratch canvases). Then:

```js
window.__step = (n = 1) => { paused = true; for (let i = 0; i < n; i++) update(1 / 60); frame(); return +time.toFixed(3); };
window.__strike = () => strike();
window.__info = () => ({ time, cam, rain: rain.length, fall: fall.length, beads: beads.length, rings: rings.length, LG, moonVis });
window.__on = ON;                     // layer toggles, so a probe can switch layers off
// ?paused starts paused, so captures don't depend on how many rAF frames ran before the first __step
// ?seed=N reseeds the runtime generator; ?ui=0 hides the panel
```

The page's own randomness must come from one seeded generator (`mulberry32`), never from
`Math.random()`, or two captures of the same step differ.

## 6. The headless capture harness

Headless Chrome only: no visible browser, no screen recording. Resolve `playwright-core`
from the global modules (`npm root -g`), and point it at an installed Chromium or Chrome for
Testing.

```js
// capture.mjs: node capture.mjs <file> <outPrefix> <step,step,...> [strikeAtStep] [query]
import { createRequire } from 'module';
import { execSync } from 'child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright-core');
const exe = process.env.CHROME;                      // path to Chrome for Testing / Chromium
const [,, file, prefix, stepsArg, strikeAt = '-1', query = 'ui=0&paused'] = process.argv;
const b = await chromium.launch({ executablePath: exe, headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });   // drop --use-angle=metal off macOS
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });   // 3840x2160 stills
const errs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
p.on('pageerror', e => errs.push(String(e)));
await p.goto('file://' + file + '?' + query);
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
let done = 0;
for (const s of stepsArg.split(',').map(Number)) {
  if (+strikeAt >= 0 && done <= +strikeAt && s > +strikeAt) {
    await p.evaluate(k => window.__step(k), +strikeAt - done); await p.evaluate(() => window.__strike()); done = +strikeAt;
  }
  await p.evaluate(k => window.__step(k), s - done); done = s;
  await p.screenshot({ path: `${prefix}-${s}.png` });
  console.log(s, JSON.stringify(await p.evaluate(() => window.__info())));
}
const ms = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 30; i++) window.__step(1); return (performance.now() - t) / 30; });
console.log('ms per update+frame:', ms.toFixed(2), '| console:', errs.length ? errs : 'clean');
await b.close();
```

A **probe** is the same page with layers switched off (`window.__on.rain = 0` and so on) at
deviceScaleFactor 1. Use one when a layer looks wrong, because mist, rain and post hide what is
underneath. Every big fix in the starter was found with a probe: the invisible lamp bars, the
reflection landing off-screen, the mist hazing the canal.

Crops at 1:1 with ImageMagick: `magick shot.png -crop 1600x900+1500+1260 +repage crop.png`.
Downscale for a whole-frame look: `magick shot.png -resize 50% small.png`.

## 7. What to capture

- A normal frame a few seconds in (`300` steps), and one much later (`900`, `4400`): the camera
  has drifted and the clouds have moved.
- A lightning frame: strike, then 6 steps (`LG` at its peak, about 1.04).
- A frame with the moon or sun covered (find one by sampling `__info().moonVis` every 120 steps).
- 1:1 crops of the busiest areas: splashes and rings, the floor under the main light, the
  foreground silhouettes, the brightest window.
- Coverage numbers, not just pictures: sample `moonVis`, bead and ring counts over 80 s, and check
  that nothing saturates its cap and the sky actually changes.

## 8. Judging the stills

Look at each still as someone who has never seen it and is asked to find faults. Go through:

1. Can you tell the depths apart? (Rain behind the near walls, mist between the layers, the
   foreground clearly in front.)
2. Is every moving thing fixed to something? (Pours start at an edge, leaks at a crown, chains at
   the top of the frame, shafts at the light.)
3. Does the water read as water and the floor as wet? (Dark base, only lit things reflected,
   broken bars, rings only where wet.)
4. Is light only where it should be? (Motes, warm rain and pools inside the lights; darkness elsewhere.)
5. In the lightning still: is the architecture backlit (bright sky, dark mass, lit tops), and no
   flat daylight, no outline of the plate's rectangle?
6. At 1:1: no rotated or smoothed pixel art, no rope-dithered posts, no checkerboard walls, no
   red/cyan pairs on rain, mullions or lamps in the lightning still, nothing smaller than 11 px in
   the UI.
7. Is there anything you would remove? (When in doubt, remove it: a decoration nobody can name is noise.)
8. **At full frame, downscaled to half:** does any thin bright line run a long way? Chains, broken edges and
   lit stalactites that are fine at 1:1 read as glitch lines or bolts at full frame. Does any dark
   shape sit inside an opening with nothing lit in it (a hole)? Do the clouds read as shapes or as bands?
9. **Count the hairlines in the sky.** A cloud's lit underside drawn one art cell tall read as a
   straight scratch across the sky. Capture the frame at 1920x1080 plus the sky mask in screen
   space (`BACK.sky` drawn at the frame's `bx`, minus the stage plate drawn `destination-out`), then
   flag a pixel when it is brighter by more than 10 (0–255 luma) than the pixels one cell (3 px)
   above and below, all three inside the mask, and count runs of 24+ px in a row (`skylines.py`).
   The lit edge of a 2+ row band never trips it. The starter scores 0 in the calm and the
   lightning still (the first ruin version: 91 and 50 runs, the longest 295 px).

## 9. Performance budget

The starter costs 1–2 ms per update+frame in headless Chrome on Apple silicon at 1920x1080,
with 640 drops, about 400 beads, 150 rings and two reflections. Where the time goes:

- the two `reflect()` calls (full-width row copies): about 35%
- radial gradients (mist, glows, puffs): keep mist to 7 blobs per sheet and 3 sheets
- strokes: batch rain into `Path2D`, one stroke per band

If a scene grows past about 4 ms, halve the reflection resolution (copy rows at half width and scale)
before cutting any living layer.

## 10. A 4K motion clip

Stills don't show what moves. For a clip, step the page deterministically and pipe frames to ffmpeg:

```js
// clip.mjs <page.html> <out.mp4> [seconds=10] [strikeAtSeconds=5] [startStep=330]
await page.goto(`file://${file}?ui=0&paused&seed=7`);           // fixed seed, no panel, clock stopped
await page.evaluate(n => window.__step(n), startStep);           // start past the scheduled first bolt (t 4.5 s)
for (let f = 0; f < seconds * 60; f++) {
  if (f === strikeAt * 60) await page.evaluate(() => window.__strike());
  await page.evaluate(() => window.__step(1));
  ffmpeg.stdin.write(await page.screenshot({ type: 'png' }));   // 1920x1080, deviceScaleFactor 1
}
// ffmpeg -f image2pipe -framerate 60 -i - -vf scale=3840:2160:flags=neighbor
//        -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart out.mp4
```

- Capture at the plate's own scale (1920x1080), then scale 2x **nearest-neighbour**. A 4K
  browser capture smooths the pixels; nearest keeps them square.
- Start where only your strike will fire. The starter schedules its first bolt at 4.5 s and the next
  7–13 s after any strike, so a clip from t 6 s with `__strike()` at 5 s holds exactly one.
- Over 10 s the drift moves the stage about 25 px and the foreground about 55 px. That is enough to
  see the parallax; push the pointer (`ptr.tx`) only if the brief wants a pan.
- About 600 screenshots take a minute or two headless. Check the console log at the end, as for stills.
- Pull the stills from the same frames (`magick f0120.png -filter point -resize 200% calm.png`),
  so the stills and the clip agree.
