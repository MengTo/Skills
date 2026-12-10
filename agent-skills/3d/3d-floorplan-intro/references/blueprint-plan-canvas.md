# 1:1 Archival Floorplan Canvas & Animated Watercolor Shader

## 1. Exact World-to-Canvas Coordinate Mapping

Size the floorplan plane (`BP_W × BP_H`) to cover the entire 16:9 frustum of the overhead Act-1 camera with zero exposed edges, while preserving identical pixel-per-meter density along X and Z (zero stretching).

```js
// Example: overhead camera at (-0.82, 13.65, 7.10) looking at (-0.82, 0.05, 1.95), fov = 50°
const BP_CX = -0.82, BP_CZ = 0.70, BP_W = 28.4, BP_H = 16.8;

function createFloorplanTexture(borderImg = null) {
  // Logical drafting coordinates (~116 px/m in both axes -> exact aspect lock)
  const S_W = 3304, S_H = 1956;
  const TEX_W = 3200, TEX_H = 1894; // Use 4096x2424 for 4K video capture
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const ctx = c.getContext('2d');
  ctx.scale(TEX_W / S_W, TEX_H / S_H);

  const w2p = (wx, wz) => [
    ((wx - BP_CX) / BP_W + 0.5) * S_W,
    ((wz - BP_CZ) / BP_H + 0.5) * S_H
  ];
  const m2p = (m) => (m / BP_W) * S_W;

  // 1. Paper ground matching scene.background seamlessly (#eae6dc)
  ctx.fillStyle = '#eae6dc';
  ctx.fillRect(0, 0, S_W, S_H);

  // 2. Subtle organic cotton/washi fibers (keep count ~3500 for fast startup)
  // 3. Optional aspect-preserving painted/watercolor border on left & right margins
  if (borderImg && borderImg.width > 64) {
    compositeFeatheredBorder(ctx, borderImg, S_W, S_H);
  }

  // 4. Draft exact 1:1 architectural walls, grid axes (A-D / 1-4), dimension chains,
  //    margin detail elevations (FIG.01-08) with accent dashed leaders, title cartouche & seal.
  // Keep architectural ink strictly monochrome charcoal (#221e1a) + vermilion/accent (#c43a2b).

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
```

### Aspect-Preserving Painted Border Compositing
When compositing a square (`1:1`) painted botanical/watercolor border plate (with a blank `#eae6dc` center) onto a widescreen sheet:
1. Draw it twice at `pSz × pSz` (e.g., `1760×1760`) — once left-aligned (`xLeft`), once right-aligned (`S_W - xLeft - pSz`) — so artwork never stretches horizontally.
2. Mask each copy on an offscreen canvas using `globalCompositeOperation = 'destination-in'` with a smooth horizontal alpha feather (`0.00→0.04` outer fade, `0.45→0.55` inner center fade).
3. Composite onto the sheet with `globalCompositeOperation = 'multiply'` so paper fibers show naturally through the paint.
4. Paint a gentle soft radial paper-color breathing pocket (`rgba(234,230,220,0.85 → 0)`) behind top-left brand navigation so logos remain crisp.

## 2. Animated Wet Watercolor Reveal & Komorebi Sunlight Shader (`bpFloorMat`)

Pass `vWorldPos` from the vertex shader so the diagonal reveal, dappled sunlight, and 3D directional shadows align in identical world coordinates:

```glsl
// Fragment shader core for bpFloorMat
vec2 wp = vWorldPos.xz;
float nMacro = inkFbm(wp * 0.42 + vec2(uTime * 0.05, -uTime * 0.07));
float nMid   = inkFbm(wp * 1.18 + vec2(-uTime * 0.08, uTime * 0.11));
float nFine  = inkFbm(wp * 3.85 + vec2(uTime * 0.04, 0.0));

// Diagonal sweep from top-left (-X, -Z) to bottom-right (+X, +Z)
float diagBase = clamp((wp.x + 11.4) / 21.2 * 0.56 + (wp.y + 5.8) / 13.4 * 0.44, -0.18, 1.25);
float d = diagBase + (nMacro - 0.5) * 0.145 + (nMid - 0.5) * 0.052 + (nFine - 0.5) * 0.018;
float sweep = mix(-0.08, 1.18, uDraw);
float reveal = 1.0 - smoothstep(sweep - 0.068, sweep + 0.012, d);

// Multi-layer wet Tarashikomi watercolor capillary front
float activeWin    = smoothstep(0.01, 0.08, uDraw) * (1.0 - smoothstep(0.92, 1.0, uDraw));
float dampLead     = exp(-pow((d - (sweep + 0.042)) * 14.0, 2.0)) * activeWin * (0.5 + 0.6 * nMid);
float waterBackrun = exp(-pow((d - (sweep - 0.022)) * 13.5, 2.0)) * activeWin * (0.45 + 0.85 * nMacro);
float sumiMeniscus = exp(-pow((d - (sweep - 0.005)) * 38.0, 2.0)) * activeWin * (0.45 + 0.72 * nFine);
float roseWash     = exp(-pow((d - (sweep + 0.012)) * 26.0, 2.0)) * activeWin * (0.42 + 0.68 * nMid);

vec3 uninked = blankPaper * (1.0 - dampLead * 0.068);
vec3 col = mix(uninked, tex, reveal);
col = mix(col, vec3(0.54, 0.535, 0.52), clamp(waterBackrun * 0.38, 0.0, 0.42));
col = mix(col, vec3(0.83, 0.47, 0.37),  clamp(roseWash * 0.30, 0.0, 0.34));
col = mix(col, vec3(0.20, 0.185, 0.17), clamp(sumiMeniscus * 0.36, 0.0, 0.40));

// Animated diagonal afternoon sunlight (Komorebi) + swaying tree-leaf shadows on top of paper
vec2 sunDir  = normalize(vec2(0.66, 0.75));
vec2 sunPerp = vec2(-sunDir.y, sunDir.x);
float perpC  = dot(wp - vec2(-0.95, 1.05), sunPerp);
float alongC = dot(wp - vec2(-0.95, 1.05), sunDir);
float beam   = smoothstep(-6.2, -1.9, perpC + sin(uTime * 0.36) * 0.28)
             * (1.0 - smoothstep(2.4, 5.8, perpC + sin(uTime * 0.36) * 0.28));

vec2 sway = vec2(sin(uTime * 0.64 + alongC * 0.14) * 0.26, cos(uTime * 0.50 + perpC * 0.16) * 0.18);
float canopy = inkFbm(vec2(perpC * 0.50, alongC * 0.27) * 1.45 + sway * 0.6);
float houseClear = smoothstep(2.5, 5.5, length((wp - vec2(-0.82, 1.55)) * vec2(0.88, 0.92)));
float leafShadow = smoothstep(0.40, 0.73, canopy) * (0.30 + 0.56 * houseClear);

float lit = clamp(beam * (1.0 - leafShadow * 0.58), 0.0, 1.0);
col *= mix(vec3(0.865, 0.862, 0.882), vec3(1.115, 1.082, 0.992), lit);
col *= (1.0 - leafShadow * (0.048 + 0.068 * beam));
```

## 3. Synchronization Formula for 3D Props
Reuse the exact same `diagBase` formula in JS (`loaderWaveCoord(wx, wz)`) so each 3D perimeter prop blooms with `easeOutBackBotanical` right as the wet watercolor wave crosses its `(x, z)` footprint.
