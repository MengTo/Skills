// post.js: a WebGL2 post chain for 2D canvas games and pixel UIs.
//
//   bright pass (scene x light map, thresholded) + emissive layer + a trace of the effect layers
//     -> separable 5-tap blur at 1/4 res ("bloom", tight) and again down to 1/8 res ("bloom2", wide)
//     -> one composite pass: UV displacement (rings, lenses, heat, wet floor), chromatic aberration,
//        light-map multiply, pixel-grid fog, dithered unlit effect layers, bloom add, grade, vignette,
//        grain, unlit HUD on top, flash and fade.
//
// Classic script on purpose: <script src="post.js"> works from file:// (an ES module would be
// blocked by CORS there). In a module project, add `export` in front of createPost and drop the
// globalThis line at the bottom.
//
// Coordinates in this API are game-friendly: x, y in 0..1 of the screen, measured from the TOP-LEFT.
// The flip to GL's bottom-left origin happens in here, once, so callers never think about it.

(function () {
  'use strict';

  // ── shaders ─────────────────────────────────────────────────────────────────────────────────
  // One oversized triangle covers the screen; uv is 0..1 with (0,0) at the bottom-left.
  const VS = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  // Bright pass: what is lit AND bright enough blooms. The emissive layer always blooms.
  const BRIGHT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D scene, glow, light, fx, fx2;
uniform float thr;
void main() {
  // the scene as it will be lit (light map: 0.5 grey = as painted, capped at 1.6x)
  vec3 c = texture(scene, uv).rgb * min(texture(light, uv).rgb * 2.0, vec3(1.6));
  float l = max(c.r, max(c.g, c.b));                       // max channel, so saturated flames count
  vec4 f = texture(fx, uv), g = texture(fx2, uv);
  o = vec4(c * smoothstep(thr, thr + 0.18, l) * 0.55        // only the hottest highlights
         + texture(glow, uv).rgb                            // deliberate emissive halos
         + f.rgb * f.a * 0.1 + g.rgb * g.a * 0.1, 1.0);    // effects get a faint halo of their own
}`;

  // Separable Gaussian: 9 taps folded into 5 linear fetches. d = one destination texel along an axis.
  const BLUR = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D t; uniform vec2 d;
void main() {
  vec3 c = texture(t, uv).rgb * 0.227;
  c += (texture(t, uv + d * 1.385).rgb + texture(t, uv - d * 1.385).rgb) * 0.316;
  c += (texture(t, uv + d * 3.231).rgb + texture(t, uv - d * 3.231).rgb) * 0.0703;
  o = vec4(c, 1.0);
}`;

  const FINAL = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D scene, bloom, bloom2, light, hud, fx, fx2;
uniform float aspect;                 // width / height: rings and lenses stay round on any screen
uniform vec2 lightRes, fxRes, fx2Grid, fogGrid, grainGrid;
uniform float time, ab, bloomAmt, flash, desat, fade, vig, grainA, curve, bypass;
uniform float fogA, floorY, wetA, heatA, camX, ringW;
uniform vec3 tint, flashCol, fogC;
uniform vec4 rings[4];                // x, y (GL space), radius (screen heights), strength (uv)
uniform vec4 lens[4];                 // x, y (GL space), radius (screen heights), strength

float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return vn(p) * 0.5 + vn(p * 2.03 + 7.3) * 0.3 + vn(p * 4.1 + 13.7) * 0.2; }
float bayer(vec2 cell) {              // 4x4 ordered-dither threshold, 0..1, for an integer cell
  ivec2 i = ivec2(mod(cell, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}

void main() {
  vec2 A = vec2(aspect, 1.0);         // multiply into "screen heights" so circles are circles
  vec2 u = uv;                        // the displaced lookup position
  float ring = 0.0;                   // how much ring/lens energy is here (drives extra aberration)

  if (bypass > 0.5) {                 // debug "before": every layer as drawn, plain alpha, no post at all
    vec4 f = texture(fx, uv), g = texture(fx2, uv), h = texture(hud, uv);
    vec3 r = mix(mix(mix(texture(scene, uv).rgb, f.rgb, f.a), g.rgb, g.a), h.rgb, h.a);
    o = vec4(r, 1.0); return;
  }

  // 1. shockwave rings: a Gaussian band of outward push that travels and fades
  for (int i = 0; i < 4; i++) {
    vec4 r = rings[i];
    if (r.w > 0.0005) {
      vec2 e = (uv - r.xy) * A;
      float g = exp(-pow((length(e) - r.z) / ringW, 2.0)) * r.w;
      u += normalize(e + 1e-5) * g / A;   // +1e-5: normalize(0) is NaN at the exact centre
      ring += g;
    }
  }
  // 2. lenses: a spell or orb pulls the room toward itself (magnifies), and shimmers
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
  // 3. heat haze: only where the wide bloom is clearly warm (fire, not candle-white or blue magic)
  vec3 hb = texture(bloom2, uv).rgb;
  float heat = clamp((hb.r - max(hb.g * 1.35, hb.b * 2.2) - 0.06) * 4.0, 0.0, 1.0) * heatA;
  u += vec2(sin(uv.y * 150.0 + time * 7.0), cos(uv.x * 95.0 + time * 5.0)) * 0.0011 * heat;
  // 4. wet floor: below the floor line the reflection never holds still
  float fl = 1.0 - floorY;            // floor line in GL space
  if (wetA > 0.0 && uv.y < fl - 0.006) {
    float dp = fl - uv.y;
    u.x += (sin(uv.y * 310.0 + time * 3.2) + sin(uv.y * 127.0 - time * 1.7))
         * 0.0011 * min(1.0, wetA * 3.0) * min(1.0, dp * 26.0);
  }

  // 5. chromatic aberration: radial from the screen centre; rings and lenses add their own fringe
  vec2 off = (u - 0.5) * (ab + ring * 0.04);
  vec3 c = vec3(texture(scene, u + off).r, texture(scene, u).g, texture(scene, u - off).b);

  // 6. light map: 4 diagonal taps 1.5 texels out, a soft cross-blur; x2 so 0.5 grey = unlit art
  vec2 lt = 1.5 / lightRes;
  vec3 L = (texture(light, u + lt).rgb + texture(light, u - lt).rgb
          + texture(light, u + lt * vec2(1, -1)).rgb + texture(light, u + lt * vec2(-1, 1)).rgb) * 0.5;
  L = min(L, vec3(2.0));
  c *= L;
  vec3 b = texture(bloom, u).rgb * 0.6 + texture(bloom2, u).rgb * 0.7;

  // 7. fog: two fbm sheets, quantised to a pixel grid, posterised with an ordered dither,
  //    visible only where light (light map squared) or bloom reaches it
  if (fogA > 0.0) {
    vec2 cell = floor(u * fogGrid), q = cell / fogGrid;
    float px = q.x * aspect * 1080.0;   // design pixels, so the fog scale is screen-relative
    float n1 = fbm(vec2((px + camX * 0.72) / 560.0 + time * 0.022, q.y * 2.4 + time * 0.012));
    float n2 = fbm(vec2((px + camX * 1.30) / 380.0 - time * 0.035, q.y * 3.1 - time * 0.020) + 31.0);
    float low = 1.0 - smoothstep(0.0, 0.5, abs(q.y - fl));   // thickest along the floor
    float d = smoothstep(0.42, 0.78, n1) * (0.45 + 0.55 * low) + smoothstep(0.5, 0.82, n2) * 0.55 * low;
    d = floor(d * 14.0 + bayer(cell)) / 14.0;
    c += fogC * d * fogA * (L * L * 0.3 + b * 0.9);
  }

  // 8. unlit effect layers with ordered-dither alpha, each on its OWN texel grid
  vec4 f = texture(fx, u);
  float fa = f.a > 0.9 ? 1.0 : step(0.1 + 0.8 * bayer(floor(u * fxRes)), f.a);
  vec4 g = texture(fx2, u);
  float ga = g.a > 0.9 ? 1.0 : step(0.1 + 0.8 * bayer(floor(u * fx2Grid)), g.a);
  c = mix(c, f.rgb, fa);
  c = mix(c, g.rgb, ga);
  c += b * bloomAmt * 0.6 * (1.0 - 0.8 * max(fa, ga));      // less bloom on top of effect pixels

  // 9. grade: cool desaturation, tint, gentle s-curve
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(c, vec3(lum) * vec3(0.82, 0.9, 1.08), desat);
  c = clamp(c * tint, 0.0, 1.0);
  c = mix(c, c * c * (3.0 - 2.0 * c), curve);
  // 10. vignette (on uv, not u: the frame does not ripple)
  float v = smoothstep(1.25, 0.35, length((uv - 0.5) * vec2(1.25, 1.0)) * 1.6);
  c *= mix(1.0, v, vig);
  // 11. grain on a fixed 2x2-pixel grid, new pattern every frame
  c += (hsh(floor(uv * grainGrid) + fract(time * 7.31) * 91.0) - 0.5) * 0.03 * grainA;
  // 12. HUD: unlit, undistorted, after the grade and grain so text stays clean
  vec4 h = texture(hud, uv);
  c = mix(c, h.rgb, h.a);
  // 13. flash adds, fade multiplies: both hit the HUD too (a screen-wide event)
  c += flash * flashCol;
  c *= fade;
  o = vec4(c, 1.0);
}`;

  // ── host ────────────────────────────────────────────────────────────────────────────────────
  // createPost(canvas, { pixel }) -> { upload(name, source), render(u), size, gl } or null without WebGL2.
  //   pixel: the art pixel size in screen px (3 = art drawn at 1/3 res and scaled up). The fog grid
  //          follows it so fog cells land on art pixels. Default 3.
  // Layers (upload only the ones that changed this frame; a never-uploaded layer is transparent,
  // except `light`, which starts neutral 0.5 grey):
  //   scene  W x H     the lit world (multiplied by the light map)
  //   glow   W/4      emissive only, black background, drawn with 'lighter'
  //   light  W/4      light map: 0.5 grey = as painted, darker = unlit room, brighter = lit
  //   fx     W/3      unlit effects on the art pixel grid, soft alpha becomes dither
  //   fx2    W        unlit full-res effect frames, dithered on a 2x2 grid
  //   hud    W        unlit UI, never distorted
  function createPost(canvas, opt) {
    opt = opt || {};
    const W = canvas.width, H = canvas.height, PIX = opt.pixel || 3;
    const LAYERS = {
      scene: [W, H, false], glow: [W / 4, H / 4, true], light: [W / 4, H / 4, true],
      fx: [W / 3, H / 3, false], fx2: [W, H, false], hud: [W, H, false],
    };
    let gl, P, T, A, B, C, D, vao, lost = false;

    function build() {
      gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false,
        premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
      if (!gl) return false;
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const prog = fs => {
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
        return { p, u };
      };
      P = { bright: prog(BRIGHT), blur: prog(BLUR), final: prog(FINAL) };

      // NEAREST for pixel layers (scene, fx, fx2, hud) keeps art pixels square through every
      // displacement; LINEAR for the soft ones (glow, light, bloom targets).
      const tex = (w, h, linear, data) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
        const f = linear ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      };
      T = {};
      for (const k in LAYERS) {
        const [w, h, lin] = LAYERS[k];
        let data = null;
        if (k === 'light') { data = new Uint8Array(w * h * 4).fill(128); for (let i = 3; i < data.length; i += 4) data[i] = 255; }
        T[k] = { t: tex(w, h, lin, data), w, h };
      }
      const fbo = (w, h) => {
        const t = tex(w, h, true), f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        return { f, t, w, h };
      };
      A = fbo(W / 4, H / 4); B = fbo(W / 4, H / 4);   // tight bloom + its scratch
      C = fbo(W / 8, H / 8); D = fbo(W / 8, H / 8);   // wide bloom + its scratch
      vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      // Canvas rows run top-down, GL textures bottom-up: flip on upload so uv matches the screen.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      // Keep straight (non-premultiplied) alpha: the composite mixes by alpha itself.
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      return true;
    }
    if (!build()) return null;

    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { lost = !build(); });

    const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    const pass = target => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // horizontal into tmp, vertical into dst; r is in destination texels
    const blur = (src, tmp, dst, r) => {
      gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.t, 0);
      bind(0, src.t); gl.uniform2f(P.blur.u.d, r / tmp.w, 0); pass(tmp);
      bind(0, tmp.t); gl.uniform2f(P.blur.u.d, 0, r / dst.h); pass(dst);
    };

    // Upload a canvas (or ImageBitmap/video) into a layer. Same size: texSubImage2D (no realloc).
    // A different size re-allocates, so a 640x360 scene canvas works too (the GPU scales it, NEAREST).
    function upload(name, src) {
      if (lost || !T[name] || !src) return;
      const L = T[name]; bind(0, L.t);
      if (src.width !== L.w || src.height !== L.h) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        L.w = src.width; L.h = src.height;
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }

    const RING = new Float32Array(16), LENS = new Float32Array(16);
    function render(u) {
      if (lost) return;
      // bright pass -> A (W/4)
      const b = P.bright; gl.useProgram(b.p);
      bind(0, T.scene.t); bind(1, T.glow.t); bind(2, T.light.t); bind(5, T.fx.t); bind(6, T.fx2.t);
      gl.uniform1i(b.u.scene, 0); gl.uniform1i(b.u.glow, 1); gl.uniform1i(b.u.light, 2);
      gl.uniform1i(b.u.fx, 5); gl.uniform1i(b.u.fx2, 6);
      gl.uniform1f(b.u.thr, u.thr ?? 0.9);
      pass(A);
      // A: blur in place (tight).  C: A blurred down to W/8, then blurred again wider.
      blur(A, B, A, 1.0);
      blur(A, D, C, 1.0);
      blur(C, D, C, 1.6);

      const f = P.final; gl.useProgram(f.p);
      bind(0, T.scene.t); bind(1, A.t); bind(2, C.t); bind(3, T.light.t); bind(4, T.hud.t); bind(5, T.fx.t); bind(6, T.fx2.t);
      gl.uniform1i(f.u.scene, 0); gl.uniform1i(f.u.bloom, 1); gl.uniform1i(f.u.bloom2, 2);
      gl.uniform1i(f.u.light, 3); gl.uniform1i(f.u.hud, 4); gl.uniform1i(f.u.fx, 5); gl.uniform1i(f.u.fx2, 6);
      gl.uniform1f(f.u.aspect, W / H);
      gl.uniform2f(f.u.lightRes, W / 4, H / 4);
      gl.uniform2f(f.u.fxRes, T.fx.w, T.fx.h);                 // dither on the fx layer's own texels
      gl.uniform2f(f.u.fx2Grid, W / 2, H / 2);
      gl.uniform2f(f.u.fogGrid, W / PIX, H / PIX);             // fog cells = art pixels
      gl.uniform2f(f.u.grainGrid, W / 2, H / 2);
      gl.uniform1f(f.u.time, u.time || 0);
      gl.uniform1f(f.u.ab, u.ab ?? 0.006);
      gl.uniform1f(f.u.bloomAmt, u.bloom ?? 0.55);
      gl.uniform1f(f.u.flash, u.flash || 0);
      gl.uniform3fv(f.u.flashCol, u.flashCol || [0.8, 0.9, 1.0]);
      gl.uniform1f(f.u.desat, u.desat ?? 0.16);
      gl.uniform1f(f.u.fade, u.fade ?? 1);
      gl.uniform1f(f.u.vig, u.vig ?? 0.35);
      gl.uniform1f(f.u.grainA, u.grain ?? 1);
      gl.uniform1f(f.u.curve, u.curve ?? 0.25);
      gl.uniform1f(f.u.bypass, u.bypass ? 1 : 0);
      gl.uniform3fv(f.u.tint, u.tint || [1, 1, 1]);
      gl.uniform1f(f.u.fogA, u.fogA || 0);
      gl.uniform3fv(f.u.fogC, u.fog || [0.6, 0.7, 1.0]);
      gl.uniform1f(f.u.floorY, u.floorY ?? 0.85);
      gl.uniform1f(f.u.wetA, u.wet || 0);
      gl.uniform1f(f.u.heatA, u.heat ?? 1);
      gl.uniform1f(f.u.camX, u.camX || 0);
      gl.uniform1f(f.u.ringW, u.ringW || 0.05);
      // rings / lenses: [{x, y, r, s}] in top-left 0..1 screen space -> GL space (flip y here, once)
      RING.fill(0); LENS.fill(0);
      (u.rings || []).slice(-4).forEach((r, i) => RING.set([r.x, 1 - r.y, r.r, r.s], i * 4));
      (u.lens || []).slice(0, 4).forEach((l, i) => LENS.set([l.x, 1 - l.y, l.r, l.s], i * 4));
      gl.uniform4fv(f.u['rings[0]'], RING);
      gl.uniform4fv(f.u['lens[0]'], LENS);
      pass(null);
    }

    // size: the output and each layer's CURRENT texture size (an upload of another size changes it)
    return { upload, render, get gl() { return gl; },
      get size() { const o = { W, H }; for (const k in T) o[k] = [T[k].w, T[k].h]; return o; } };
  }

  globalThis.createPost = createPost;
})();
