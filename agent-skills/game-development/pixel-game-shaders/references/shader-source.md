# The post chain: full shader source, commented

Read this when you are writing or changing the GLSL, porting the chain to another engine (three.js,
Pixi, raw WebGL1), or when an effect looks wrong and you need to know exactly what each line does.
The same code ships ready to use in `assets/post.js`; this file explains it.

Contents
1. Pass graph and resolutions
2. Vertex shader
3. Bright pass
4. Blur
5. Composite (final), stage by stage
6. Host code: textures, uploads, the blur chain
7. Where this differs from the game it was distilled from

---

## 1. Pass graph and resolutions

For a 1920x1080 output:

```
scene  1920x1080 NEAREST ─┐
glow    480x270  LINEAR  ─┤
light   480x270  LINEAR  ─┼─> BRIGHT ──> A 480x270 ──blur r1──> A (tight bloom, "bloom")
fx      640x360* NEAREST ─┤                 │
fx2    1920x1080 NEAREST ─┘                 └──blur r1 down──> C 240x135 ──blur r1.6──> C (wide bloom, "bloom2")

FINAL (to the screen, 1920x1080) reads: scene, bloom (A), bloom2 (C), light, hud, fx, fx2
```
\* fx is W/3 by default (an art grid of 3 screen px). Upload a canvas of another size and the
texture follows it; the dither grid follows the texture. Make fx the size of your art grid.

Cost per frame: 3 tiny passes at 1/4 and 1/8 res, 4 blur passes, 1 full-res pass. The GPU side is
well under a millisecond on any laptop. The real cost is uploading canvases (section 6).

## 2. Vertex shader

One triangle that overshoots the screen; no vertex buffer at all (attributes come from gl_VertexID).

```glsl
#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);   // (0,0) (2,0) (0,2)
  uv = p;                                                   // 0..1 on screen, (0,0) bottom-left
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
```
Draw with `gl.drawArrays(gl.TRIANGLES, 0, 3)` and a bound (empty) VAO.

## 3. Bright pass

Renders into A (W/4). Decides what glows.

```glsl
#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D scene, glow, light, fx, fx2;
uniform float thr;                 // 0.88 .. 0.985; lower = more of the lit art blooms
void main() {
  // Light the scene the same way the composite will (0.5 grey = 1.0x), but cap at 1.6x here:
  // a hot light should make highlights bloom, not turn whole walls into glow.
  vec3 c = texture(scene, uv).rgb * min(texture(light, uv).rgb * 2.0, vec3(1.6));
  // Max channel, not luminance: a saturated orange flame (1.0, 0.5, 0.1) counts as bright.
  float l = max(c.r, max(c.g, c.b));
  vec4 f = texture(fx, uv), g = texture(fx2, uv);
  o = vec4(
      c * smoothstep(thr, thr + 0.18, l) * 0.55   // soft knee 0.18 wide, then 55%
    + texture(glow, uv).rgb                        // the emissive layer, at full strength
    + f.rgb * f.a * 0.1 + g.rgb * g.a * 0.1,       // effects: only a faint halo (they are bright already)
    1.0);
}
```
Why a separate emissive layer: thresholding alone blooms whatever happens to be bright (pale stone,
a white shirt) and misses dim-but-glowing things (a violet rune). Draw deliberate halos into `glow`
(radial gradients, additive, on black) and keep `thr` high so the art itself rarely blooms.

Note: `scene` is NEAREST and 4x larger than A, so the bright pass point-samples every 4th pixel.
Thin bright details (a 1 px spark) can flicker in the bloom. If that shows, draw such things into
`glow` as well, or bind a LINEAR sampler object for this pass (`gl.createSampler`, `gl.bindSampler`).

## 4. Blur

Nine Gaussian taps folded into five LINEAR fetches (each fetch lands between two texels and gets both).

```glsl
#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D t;
uniform vec2 d;                    // one destination texel along the blur axis, times the radius
void main() {
  vec3 c = texture(t, uv).rgb * 0.227;
  c += (texture(t, uv + d * 1.385).rgb + texture(t, uv - d * 1.385).rgb) * 0.316;
  c += (texture(t, uv + d * 3.231).rgb + texture(t, uv - d * 3.231).rgb) * 0.0703;
  o = vec4(c, 1.0);
}
```
Chain (host side): `blur(A, B, A, 1.0)` tight; `blur(A, D, C, 1.0)` down to 1/8; `blur(C, D, C, 1.6)` wide.
`d` is measured in the destination's texels, so when A (480) is read into D (240) with r = 1 the taps
reach 2 texels of A: downsampling and blurring in one go.

## 5. Composite (final)

```glsl
#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D scene, bloom, bloom2, light, hud, fx, fx2;
uniform float aspect;                         // W / H
uniform vec2 lightRes, fxRes, fx2Grid, fogGrid, grainGrid;
uniform float time, ab, bloomAmt, flash, desat, fade, vig, grainA, curve, bypass;
uniform float fogA, floorY, wetA, heatA, camX, ringW;
uniform vec3 tint, flashCol, fogC;
uniform vec4 rings[4];                        // x, y (GL space), radius, strength
uniform vec4 lens[4];                         // x, y (GL space), radius, strength
```

Helpers: a sine hash, value noise, 3-octave fbm, and a 4x4 Bayer threshold.

```glsl
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return vn(p) * 0.5 + vn(p * 2.03 + 7.3) * 0.3 + vn(p * 4.1 + 13.7) * 0.2; }
float bayer(vec2 cell) {                      // cell = integer texel coordinate on the grid you dither
  ivec2 i = ivec2(mod(cell, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}
```

### 5.1 Displacement: everything that moves the lookup `u`

All distortions add into one displaced coordinate `u` before any texture is read for colour, so the
scene, light map, bloom, fog and effect layers all move together (they stay registered). The HUD,
vignette and grain use the undisplaced `uv`: the frame and the UI never ripple.

```glsl
void main() {
  vec2 A = vec2(aspect, 1.0);
  vec2 u = uv;
  float ring = 0.0;                           // ring + lens energy here; adds aberration later
  if (bypass > 0.5) {                          // debug "before": every layer as drawn, plain alpha
    vec4 f = texture(fx, uv), g = texture(fx2, uv), h = texture(hud, uv);
    o = vec4(mix(mix(mix(texture(scene, uv).rgb, f.rgb, f.a), g.rgb, g.a), h.rgb, h.a), 1.0); return;
  }

  // Shockwave rings. e is measured in screen heights (x scaled by aspect) so the ring is a circle.
  // Gaussian band around radius r.z, width ringW (0.05 = about 54 px at 1080p; the starter's select
  // screen passes 0.07), height r.w (the JS side eases r.w in over r < 0.08 so a new ring cannot pinch).
  // Push the lookup OUTWARD along the radius; divide by A to turn the push back into uv units,
  // so the push is the same number of pixels horizontally and vertically.
  for (int i = 0; i < 4; i++) {
    vec4 r = rings[i];
    if (r.w > 0.0005) {
      vec2 e = (uv - r.xy) * A;
      float g = exp(-pow((length(e) - r.z) / ringW, 2.0)) * r.w;
      u += normalize(e + 1e-5) * g / A;     // never normalize(0): NaN, and bloom spreads it
      ring += g;
    }
  }

  // Lenses. Inside radius l.z the lookup is pulled toward the centre (u -= e ...), which magnifies
  // what is behind: the room bulges around the spell. exp(-q*q*2.2) gives a soft edge at q = 1.
  // The (1 + 0.35 sin(22t - 9q)) term makes the bulge shimmer outward at 3.5 Hz.
  for (int i = 0; i < 4; i++) {
    vec4 l = lens[i];
    if (l.w > 0.001) {
      vec2 e = (uv - l.xy) * A;
      float q = length(e) / l.z;
      float k = exp(-q * q * 2.2);
      u -= e / A * k * l.w * (1.0 + 0.35 * sin(time * 22.0 - q * 9.0));
      ring += k * l.w * 0.06;
    }
  }

  // Heat haze, keyed off the WIDE bloom: shimmer only where that bloom is clearly orange-red.
  // r must beat 1.35 g and 2.2 b by 0.06; a white candle or a violet spell never qualifies.
  // Amplitude 0.0011 uv = 2 px at 1080p; fast enough (7 and 5 rad/s) to read as hot air.
  vec3 hb = texture(bloom2, uv).rgb;
  float heat = clamp((hb.r - max(hb.g * 1.35, hb.b * 2.2) - 0.06) * 4.0, 0.0, 1.0) * heatA;
  u += vec2(sin(uv.y * 150.0 + time * 7.0), cos(uv.x * 95.0 + time * 5.0)) * 0.0011 * heat;

  // Wet floor: below the floor line (floorY is measured from the TOP, so flip it), shift x by two
  // beating sines of the row. Ramps in over 1/26 of the screen below the line so the floor edge
  // itself stays put, and the 0.006 gap keeps the lip crisp.
  float fl = 1.0 - floorY;
  if (wetA > 0.0 && uv.y < fl - 0.006) {
    float dp = fl - uv.y;
    u.x += (sin(uv.y * 310.0 + time * 3.2) + sin(uv.y * 127.0 - time * 1.7))
         * 0.0011 * min(1.0, wetA * 3.0) * min(1.0, dp * 26.0);
  }
```

### 5.2 Aberration, light, bloom

```glsl
  // Radial chromatic aberration: R sampled outward, B inward, G straight. Zero at the centre,
  // strongest in the corners. ab = 0.006 at rest (about 6 px of split at a 1080p corner),
  // event kicks add 0.012 .. 0.03 on top. Rings and lenses add their own fringe (ring * 0.04).
  vec2 off = (u - 0.5) * (ab + ring * 0.04);
  vec3 c = vec3(texture(scene, u + off).r, texture(scene, u).g, texture(scene, u - off).b);

  // Light map. 4 diagonal taps, 1.5 light texels out: a cheap soft cross-blur that hides the
  // 4x upscale of the 1/4-res light canvas. Sum of 4 taps * 0.5 = average * 2, so 128 grey -> 1.0.
  // Cap at 2.0: a light can double the painted value, no more (keeps hues; no blown-out white).
  vec2 lt = 1.5 / lightRes;
  vec3 L = (texture(light, u + lt).rgb + texture(light, u - lt).rgb
          + texture(light, u + lt * vec2(1, -1)).rgb + texture(light, u + lt * vec2(-1, 1)).rgb) * 0.5;
  L = min(L, vec3(2.0));
  c *= L;

  // Bloom: tight and wide mixed. It is added later, after the effect layers.
  vec3 b = texture(bloom, u).rgb * 0.6 + texture(bloom2, u).rgb * 0.7;
```

### 5.3 Fog on the pixel grid

```glsl
  // Two fbm sheets drifting at different speeds and parallax (camX * 0.72 and * 1.3), sampled on a
  // coarse grid (fogGrid = the art grid) so fog comes in whole art pixels, thickest along the floor,
  // posterised to 14 levels with an ordered dither, and lit: it only shows where the light map
  // (squared, so only real light) or bloom reaches. Fog in the dark stays invisible, like real air.
  if (fogA > 0.0) {
    vec2 cell = floor(u * fogGrid), q = cell / fogGrid;
    float px = q.x * aspect * 1080.0;                     // design pixels: screen-relative scale
    float n1 = fbm(vec2((px + camX * 0.72) / 560.0 + time * 0.022, q.y * 2.4 + time * 0.012));
    float n2 = fbm(vec2((px + camX * 1.30) / 380.0 - time * 0.035, q.y * 3.1 - time * 0.020) + 31.0);
    float low = 1.0 - smoothstep(0.0, 0.5, abs(q.y - fl));
    float d = smoothstep(0.42, 0.78, n1) * (0.45 + 0.55 * low) + smoothstep(0.5, 0.82, n2) * 0.55 * low;
    d = floor(d * 14.0 + bayer(cell)) / 14.0;
    c += fogC * d * fogA * (L * L * 0.3 + b * 0.9);
  }
```

### 5.4 Unlit effect layers with dithered alpha

```glsl
  // Effects are pixel art too: no half-transparent pixels. Alpha above 0.9 is solid; below, each
  // texel is on or off against a Bayer threshold between 0.1 and 0.9 (alpha 0.1 = gone).
  // The dither cell is floor(u * fxRes): the fx layer's OWN texels, in DISPLACED space, so the
  // pattern sits exactly on the effect's pixels and moves with them through every ripple.
  vec4 f = texture(fx, u);
  float fa = f.a > 0.9 ? 1.0 : step(0.1 + 0.8 * bayer(floor(u * fxRes)), f.a);
  vec4 g = texture(fx2, u);
  float ga = g.a > 0.9 ? 1.0 : step(0.1 + 0.8 * bayer(floor(u * fx2Grid)), g.a);
  c = mix(c, f.rgb, fa);                      // unlit: replaces the lit colour outright
  c = mix(c, g.rgb, ga);
  c += b * bloomAmt * 0.6 * (1.0 - 0.8 * max(fa, ga));   // bloom mostly around effects, not on them
```
`f.rgb` must be straight (non-premultiplied) colour: keep `UNPACK_PREMULTIPLY_ALPHA_WEBGL` false
(the default) and the browser hands you canvas pixels un-premultiplied.

### 5.5 Grade, frame, HUD, flash, fade

```glsl
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(c, vec3(lum) * vec3(0.82, 0.9, 1.08), desat);   // 0.16: toward a COOL grey, not neutral
  c = clamp(c * tint, 0.0, 1.0);                          // tint ~ [1.02, 1.02, 1.06]: per-area mood
  c = mix(c, c * c * (3.0 - 2.0 * c), curve);             // 0.25 of a smoothstep s-curve: contrast
  float v = smoothstep(1.25, 0.35, length((uv - 0.5) * vec2(1.25, 1.0)) * 1.6);
  c *= mix(1.0, v, vig);                                  // 0.16 .. 0.42
  c += (hsh(floor(uv * grainGrid) + fract(time * 7.31) * 91.0) - 0.5) * 0.03 * grainA;  // +-1.5%, 2x2 px
  vec4 h = texture(hud, uv);
  c = mix(c, h.rgb, h.a);                                 // HUD: after grade and grain, before flash
  c += flash * flashCol;                                  // (0.8, 0.9, 1.0): a cold white
  c *= fade;
  o = vec4(c, 1.0);
}
```
Order matters: grain before the HUD keeps text clean; flash and fade after the HUD so a big hit or a
scene change takes the whole screen, UI included.

## 6. Host code: textures, uploads, the blur chain

The complete host is `assets/post.js` (about 120 lines of JS). The parts that matter:

- Context: `getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false })`.
  No MSAA (it would smear the pixel grid), opaque canvas.
- `gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)` once: canvas rows run top-down, GL bottom-up.
  After this, uv (0,0) is the bottom-left of the canvas as drawn, and every game-space y you pass
  must be flipped (`1 - y / H`). post.js does that flip for rings and lenses so you never do.
- Textures are allocated once at fixed sizes; uploads use `texSubImage2D` when the size matches
  (no reallocation). A never-uploaded layer is all zeros (transparent), except `light`, which
  post.js fills with 128 grey so an unlit game renders as painted.
- Upload only what changed. Each full-res `texImage2D` from a canvas is a copy of 8 MB at 1080p.
  A HUD that changes on events, not every frame, should upload on events (the starter keeps a
  version counter). An empty fx2 never needs uploading.
- Uniform arrays: look up `rings[0]` and set all 16 floats with one `uniform4fv`.
- Context loss: `preventDefault()` on `webglcontextlost`, rebuild everything on `webglcontextrestored`.

```js
const pass = target => {                       // draw the fullscreen triangle into target (or screen)
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
  gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};
const blur = (src, tmp, dst, r) => {           // horizontal src -> tmp, vertical tmp -> dst
  gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.t, 0);
  bind(0, src.t); gl.uniform2f(P.blur.u.d, r / tmp.w, 0); pass(tmp);
  bind(0, tmp.t); gl.uniform2f(P.blur.u.d, 0, r / dst.h); pass(dst);
};
// per frame: bright -> A; blur(A,B,A,1); blur(A,D,C,1); blur(C,D,C,1.6); final -> screen
```

## 7. Where this differs from the game it was distilled from

The numbers are the shipped ones. The structure was tidied where the original had traps:

| Original | Here | Why |
|---|---|---|
| One live ring (`swR/swS/swC`) + `rip[3]` history | one `rings[4]` array | Same shader cost, one code path. The original's select screen overwrote the live ring, so arrowing quickly dropped the previous ripple mid-travel; pushing into the history lets it finish. |
| `16./9.` and `9./16.` literals | `aspect` uniform | Any canvas shape keeps round rings. |
| Grids hard-coded (480x270 light, 640x360 fx, 960x540 fx2/grain, 480x270 fog) | derived from sizes; fog on the art grid | Change resolution without hunting constants; fog cells land on art pixels. |
| Fog computed a Bayer value and never used it (`floor(d*14.+.5)`) | `floor(d*14. + bayer(cell))` | Ordered dither instead of hard bands. |
| `lensPts.length < 4` on a flat float array (4 floats per lens) | array of `{x,y,r,s}` objects | The flat check let only one lens through some call sites. |
| Rings flipped in the host, lens y flipped at each call site | all flipped in the host | One convention: top-left 0..1 everywhere in game code. |
| No bypass | `bypass` uniform | Instant before/after (`P` in the starter). |
| Heat always on | `heatA` multiplier | Toggle or scale per area. |
| `texImage2D` every layer every frame | `texSubImage2D`, upload on change | Same look, less bandwidth. |
| Ring band fixed at 0.05; select ring 0.018 born at full strength | `ringW` uniform (default 0.05); the starter's select ring is 0.03 at `ringW` 0.07, eased in over r < 0.08 on the JS side | The quiet ring is easy to miss on a dark select screen; at full strength from birth a stronger ring pinches the figure it starts on. |
