# Pitfalls, symptoms, fixes, and how to verify

Read this when something looks wrong, before you ship, and whenever you set up captures.

Contents
1. Symptom -> cause -> fix table
2. The pitfalls in more depth
3. Verifying headlessly (deterministic stills, close-ups, toggle diffs, frame-exact motion clips)

---

## 1. Symptom -> cause -> fix

| Symptom | Cause | Fix |
|---|---|---|
| Rings are ovals, wider than tall | distance measured in uv on a 16:9 screen | multiply the offset by `vec2(aspect, 1)` before `length`, divide the push by it after |
| Ripple starts from the mirrored height (click top, ring bottom) | y not flipped; canvas is top-down, GL bottom-up | `UNPACK_FLIP_Y_WEBGL = true` on upload and `1 - y` for every position uniform, in one place |
| Whole scene upside down | forgot `UNPACK_FLIP_Y_WEBGL` | set it once after creating the context |
| A black dot at a ring's centre; sometimes the whole frame goes black | `normalize(vec2(0))` is NaN; a NaN in a pass that feeds the blur spreads to everything | `normalize(e + 1e-5)`; never divide by a radius that can be 0; scan a render target for NaN with `readPixels` on a float target when in doubt |
| Scene is black | light layer uploaded as transparent black (0 = 0x light) | fill the light canvas with the ambient colour every frame; 128 grey = as painted |
| Dark fringes around soft effects | premultiplied upload: rgb already scaled by alpha, then mixed by alpha again | keep `UNPACK_PREMULTIPLY_ALPHA_WEBGL` false (default) |
| Dither speckle finer than the art pixels, or crawling during a ripple | Bayer cell taken from screen pixels or from undisplaced `uv` | cell = `floor(u * layerTexelSize)` with the DISPLACED `u` and the layer's own size |
| Tiny bright particles turn into RGB confetti | aberration splits the scene texture: a 1-art-px mote becomes separate R, G, B dots | fewer and dimmer motes in the scene, or draw sparks in fx (fx is not split) |
| Effect bloom flickers on thin sparks | bright pass point-samples a NEAREST scene at 1/4 res | put sparks in fx/glow, or use a LINEAR sampler object for the bright pass |
| Light map shows blocky 4x4 steps | sampled once with NEAREST | LINEAR light texture plus the 4-tap cross (1.5 texels) |
| Heat haze never appears | the wide bloom over the fire is not orange enough: needs r > 1.35 g + 0.06 and r > 2.2 b + 0.06 | a large saturated orange glow under the fire (e.g. rgb 255,104,28 at alpha ~1, radius 40+ art px) |
| Fog invisible | fog is multiplied by light squared + bloom | it only shows in light: that is the point; check fogA > 0 and that lights exist |
| Flash turns the frame grey | flash is additive; 0.3+ lifts every black | 0.05..0.12 for hits, 0.25 for once-a-scene moments |
| HUD wobbles with the ripple, or gets graded | HUD sampled at `u`, or composited before the grade | sample at `uv`, composite after grain, before flash and fade |
| Effects decay faster on a 144 Hz screen | decay in `render()` with real dt, or per frame | decay inside the fixed 1/60 step |
| Effects keep fading through hitstop | decay before the hitstop check | hitstop `continue` before the decay lines |
| Frame time spikes every frame | re-uploading 3 full-res canvases (25 MB) per frame | upload on change; `texSubImage2D`; low-res scene option (below) |
| `toDataURL` of the GL canvas is blank | drawing buffer cleared after compositing | `preserveDrawingBuffer: true` (debug only) or read in the same task as render; page screenshots work regardless |
| Script fails from file:// | ES module script blocked by CORS on file:// | classic script (post.js is one), or serve over http |
| Output is soft or shimmers when scaled | browser bilinear on the canvas element | `image-rendering: pixelated`; integer CSS scale where possible |
| A ripple tears: pixels duplicated in a band | ring too strong (0.05+) near its origin | UI ticks 0.011..0.02; a full-screen choice up to 0.03 with `ringW` 0.07; more only for big impacts |
| The chosen figure squeezes thin for a frame or two when selected | a ring born on it: at r ~ 0 the band covers its own centre and pulls the figure inward | ease each ring in: pass `s * min(1, r / 0.08)` to `render` |
| The selection ripple barely reads | 0.018 over a dark, low-contrast wall bends little that the eye can follow | 0.03 with `ringW` 0.07, and judge it in a 60 fps clip, not a still |
| The chosen item is only slightly brighter than the others | contrast built by brightening the chosen one alone (it clips before it wins) | multiply the light down inside the others, warm the chosen floor pool, keep its key low |
| Pit lips, wall feet or anything standing on the floor wobble | wet shimmer has no mask: it moves EVERYTHING below `floorY` | end vertical things at the floor line, set `wet: 0` in areas with pits, or add a mask (below) |
| Black strips at the screen edges during a hit | shake moved the world and exposed the void | draw the plate unshifted under the shaken one, or draw it larger than the screen |
| Two captures of the "same" frame differ | live rAF ran between load and pause, or draw consumes randomness / accumulates | open with `?still`; choose random offsets in the fixed step; run the re-render check |
| Hitstop never shows in captures | the loop has hitstop but `__step` calls `update()` directly | one `tick()` (hitstop check, then update and decay) called by both |

## 2. In more depth

### Aspect correction, both ways
`e = (uv - c) * vec2(aspect, 1)` makes distance isotropic (in screen heights). The push direction
`normalize(e)` is also in those units, so convert it back with `/ vec2(aspect, 1)` before adding to
uv. Skip the second step and the push is 1.78x stronger sideways than up and down: rings look
squashed even though their outline is round.

### Flipped Y
`UNPACK_FLIP_Y_WEBGL` makes texture row 0 the canvas's bottom row, so uv (0,0) is bottom-left like
the framebuffer. Game code thinks top-left. Pick one place to convert (post.js converts rings and
lenses, and takes `floorY` from the top) and never convert at call sites; mixed conventions are how
a ring ends up mirrored only in one code path.

### Upload cost per layer
A 1920x1080 RGBA canvas is 8.3 MB. Scene + HUD + fx2 every frame is ~25 MB, ~1.5 GB/s at 60 fps,
which on an integrated GPU is a large part of the frame. In Chrome, `texImage2D(canvas)` from an
accelerated 2D canvas stays on the GPU, but it is still a copy and a sync point. Rules:
- upload only layers that changed this frame (HUD on events, fx2 only when non-empty);
- reuse storage with `texSubImage2D` (post.js does when the size matches);
- the light, glow and fx layers are 1/16 .. 1/9 the size: cheap, upload every frame;
- the scene can be uploaded at the art resolution (e.g. 480x270) instead of 1920x1080: 16x less
  data. The trade: NEAREST sampling then snaps every ripple and lens to whole art pixels (a
  stepped, crunchy wave) instead of the smooth screen-pixel wave over pixel art. Both are valid
  looks; the full-res scene is the smoother, more "premium" one.

### NaN from normalize(0)
In GLSL `normalize(vec2(0))` is 0/0. One NaN fragment is a single black pixel, but the moment it is
in a texture that gets blurred, every tap that touches it becomes NaN, then the next blur, and the
bloom of a NaN is NaN everywhere it lands: a growing black blot or a black frame. Same for
`length(e) / l.z` with `l.z == 0` and `pow` of a negative base. The `+ 1e-5` costs nothing.

### Dithering vs the pixel grid
Ordered dither only looks like pixel art when each dither cell IS an art pixel:
- the fx layer is drawn at the art grid, so its dither uses `fxRes` (its texture size);
- fog uses the art grid too, so fog arrives in art pixels and its posterise steps are dithered;
- grain intentionally uses a finer 2x2 screen grid: it is film, not art.
Compute the cell from the displaced `u`. With `uv` the pattern stays still while the effect under
it ripples, and the dither visibly crawls through the effect.

### Masking the wet shimmer
The shimmer is a band: every pixel below `floorY` moves. That is right for a flat floor with a
reflection in it, wrong for a pit lip, a column base or lava that crosses the line. Cheapest fix:
design so only floor sits below the line. If you need a mask, add one more sampler (`wetMask`,
art grid, R channel = wet), sample it at `uv`, and multiply the shimmer by it; draw the mask once
per area (floor tiles white, everything else black). Never key it off the scene's colour.

### Aberration only splits the scene
R and B are offset reads of the scene texture. fx, fx2 and the HUD are read once at `u`. So a spark
drawn in fx stays a clean pixel while the wall behind it fringes. Use this: anything that must stay
crisp (UI, sparks, projectiles) goes in an unsplit layer.

When the fine detail must live in the scene (rain over a whole background, window mullions, a
candle), moving it out is not an option: split only the low-pass instead. Mipmap the scene texture
and add the shifted difference of mip 4 to the full-res read,
`c.r = texture(scene,u).r + textureLod(scene,u+off,4.).r - textureLod(scene,u,4.).r` (blue the other
way), with a clean centre and r² growth. A 1–3 px line has no energy at mip 4, so it stays one
colour while big edges and bloom halos still lean warm and cool. Rounding the offset to whole art
pixels does not fix it when rain is drawn at screen resolution. The `animated-pixel-backgrounds`
skill's post uses this (its lightning still went from 123,124 hairline-fringe pixels to none).

## 3. Verifying headlessly

Never trust real-time screenshots of animated effects: a ring travels 1.5 screen heights per
second, so 100 ms of screenshot latency moves it 160 px and fades it 27%. Make frames exact:
```js
let paused = new URLSearchParams(location.search).has('still');   // capture.mjs appends ?still
function tick(dt) {                       // the ONE step function, used by rAF and by __step
  if (hitstop > 0) { hitstop -= dt; return; }
  update(dt);                             // movement, decay, and any random choice (shake offset...)
}
window.__step = n => { paused = true; for (let i = 0; i < n; i++) tick(STEP); present(); };
window.__pause = p => { paused = p !== false; };
window.__fx = { pick, hit, shockwave, lens, set, get state() { /* rings, lens, ab, flash, hitstop */ } };
```
Use a seeded RNG for anything visual, and never consume randomness inside draw: then `__step(0)`
re-renders the same frame pixel for pixel. Checklist:
1. open with `?still` (capture.mjs does it);
2. `{"rerender": "x"}` must print `identical`; if not, something accumulates between draws (a
   canvas not cleared, a background pixel left transparent, `Math.random()` in draw);
3. ripple frames: 8..14 steps after the event read best (r = 0.2..0.35 screen heights); at 2..3
   steps the ring is only 50..80 px out and often hidden behind its own source;
4. land on an event frame with `{"until": "__fx.state.something", "max": 600}`, not a guessed count.

Then `assets/capture.mjs` (headless Chrome, GPU flags, 1920x1080 at deviceScaleFactor 2 =
3840x2160 stills, prints console errors and the WebGL renderer):
```bash
export CHROME="/path/to/Google Chrome for Testing"
node capture.mjs "file://$PWD/index.html" shots '[
  {"step":2},{"shot":"base"},{"rerender":"base"},
  {"key":"ArrowRight"},{"step":8},{"shot":"ripple-08"},{"step":3},{"shot":"ripple-11"},
  {"step":3},{"shot":"ripple-14"},{"log":"__fx.state.rings"},
  {"js":"__fx.lens(1100,380)"},{"step":40},{"crop":"lens-close","x":880,"y":180,"w":440,"h":400},
  {"key":"KeyE"},{"step":1},{"shot":"hit-ab-flash"},{"js":"__fx.set({raw:true})"},{"step":0},{"shot":"bypass"}
]'
```
`{"js": ...}` runs statements in the page (global indirect eval), so top-level `const` knobs can
be changed between shots: `{"js":"RIPPLE.select = .018; RIPPLE.width = .05"}`. Measure a ring
by shooting a frame, emptying the ring list (`window.__r = S.rings; S.rings = []`), `{"step":0}`,
shooting again and counting changed pixels, then putting the rings back.

For motion (rings and selection are judged in motion), step every frame and pipe screenshots to
ffmpeg; a real-time recording drops frames and differs every run:
```js
const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-',
  '-vf', 'scale=3840:2160:flags=neighbor', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-r', '60', '-movflags', '+faststart', 'clip.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < 480; f++) {                       // viewport 1920x1080, deviceScaleFactor 1
  if (SCRIPT[f]) await page.keyboard.press(SCRIPT[f]); // real keys: the input path is recorded too
  await page.evaluate(() => __step(1));
  const png = await page.screenshot({ type: 'png' });
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
```
About 0.35 s a frame on an M-series GPU (8 s of 60 fps in under 3 minutes). Grain is new every
frame, so expect ~85 Mbit/s at CRF 18 in 4K.

What to look for:
- Ripple frames: an arc of bent straight lines (brick joints, pillar edges, the floor line) moving
  outward frame to frame, fringed at the crest. A soft blur instead of bent lines means the ring
  width or the push is wrong.
- Lens: things behind the orb magnified, edge soft, no fold or inversion at the centre.
- Aberration: R/B split growing toward the corners, none at the centre; HUD text unsplit.
- Close-ups of the busiest area (crops are saved at the still's scale: one 1080p canvas pixel is
  2x2 pixels in the crop, exactly as in the 3840x2160 still): dither cells the size of art pixels,
  no black dots at ring centres, light pools smooth, no 4x4 light-map blocks.
- Console: clean, and the renderer string is the real GPU, not SwiftShader.

Prove a subtle effect exists by diffing the same frame with it off (`__fx.set({heat: 0})`, then
`__step(0)` to re-render without advancing time):
```python
from PIL import Image, ImageChops
a, b = Image.open('on.png').convert('RGB'), Image.open('off.png').convert('RGB')
d = ImageChops.difference(a, b).convert('L')
print(sum(d.histogram()[7:]), d.point(lambda v: 255 if v > 6 else 0).getbbox())
```
Expected: the bounding box tells you where. Heat: only above fires (thousands to tens of
thousands of pixels at 4K, scaling with the fire's size). Fog: a broad band near the floor and
around lights (the largest count). Wet: only below the floor line. A count near zero means the
effect is not reaching the screen (a missing upload, a zero uniform, or a key that is not met).
