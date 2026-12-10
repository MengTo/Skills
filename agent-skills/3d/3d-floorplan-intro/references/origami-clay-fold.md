# Origami Hinge Folding, 3D Clay Shading, Ink Outlines & Growth

## 1. Rigid Architectural Origami Hinges

Never squash/stretch furniture or walls with uneven scale. Place each architectural panel inside a pivot group located directly on its physical floor or wall crease seam:

```js
function makeOrigamiPivot(parent, px, py, pz) {
  const pivot = new THREE.Group();
  pivot.position.set(px, py, pz);
  const content = new THREE.Group();
  content.position.set(-px, -py, -pz);
  pivot.add(content);
  parent.add(pivot);
  return { pivot, content };
}

function easeFold(u) {
  const c = clamp(u, 0, 1);
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  // Crisp paper-fold spring settle (~1.8% tactile crease snap)
  const base = 1 - Math.pow(1 - c, 3.2);
  const snap = Math.sin(c * Math.PI * 1.15) * Math.pow(1 - c, 2.2) * 0.045;
  return clamp(base + snap, 0, 1.015);
}

function setFoldHinge(grp, u, axis, startAng) {
  const p = grp.pivot;
  if (u <= 0.001) { p.visible = false; p.rotation.set(0, 0, 0); return; }
  p.visible = true;
  p.rotation.set(0, 0, 0);
  const f = easeFold(u);
  if (axis === 'x') p.rotation.x = lerp(startAng, 0, f);
  else if (axis === 'z') p.rotation.z = lerp(startAng, 0, f);
}
```

### Recommended Fold Sequencing (`t = 1.28s → 3.45s`)
1. Primary outer walls hinge UP `±90°` from their floor seams (`y = 0`).
2. Interior floor unfolds cleanly once outer walls clear `~60%` vertical (prevents thin edge clipping).
3. Upper mezzanines/balconies hinge DOWN `90°` from upper walls like a pop-up book.
4. Stairs and rigid furniture hinge upright along their floor contact edges.
5. Overhead roof/ceiling hinges into place **only after** the descending crane camera dips below the roofline (prevents foreground roof-clipping).

## 2. True PBR 3D Clay Maquette Shader (`patchIntroMat`)

Avoid flat unlit clay replacement (which looks 2D and loses shadow sculpting). Patch standard/physical materials **before** Three.js lighting runs, keeping real directional cast shadows and smooth vertex normals:

- Set a shared `mat.customProgramCacheKey` suffix (e.g., `'|clayIntroV1'`) so materials reuse compiled WebGL2 programs instead of multiplying shader compiles.
- Compute a world-space organic materialization wavefront:
  ```glsl
  float wDist = dot(vIntroPos - waveOrigin, waveDir);
  float wD = wDist + ripple + capillary;
  float matReveal = 1.0 - smoothstep(uIntroWave - 0.16, uIntroWave + 0.04, wD);
  float introPaperW = clamp(uIntroPaper * (1.0 - matReveal), 0.0, 1.0);
  ```
- Blend material properties inside PBR chunks:
  - `#include <color_fragment>`: mix `diffuseColor.rgb` toward warm limestone/bisque clay (`vec3(0.915, 0.892, 0.842) * heightGrad`) by `introPaperW`.
  - `#include <roughnessmap_fragment>`: mix `roughnessFactor` toward `0.88`.
  - `#include <metalnessmap_fragment>`: multiply `metalnessFactor` by `(1.0 - introPaperW)`.
  - `#include <normal_fragment_maps>`: blend normal `84%` back toward `introBaseNormal` so wood/fabric bump noise doesn't speckle clay planes.
  - `#include <emissivemap_fragment>`: suppress emissive glow while in clay mode.
- Etch crisp anti-aliased pen hatching & wavefront glow in `#include <dithering_fragment>`:
  - Use **`fwidth()`** screen-space analytic 45° and -45° cross-hatching weighted by shaded clay luminance (`smoothstep(0.58, 0.28, clayLuma)` and `smoothstep(0.36, 0.14, clayLuma)`) — **zero pixelation** at any resolution!
  - Layer dark sumi-ink capillary bleed slightly ahead of `uIntroWave` and a glowing molten gold/kintsugi filament right on `uIntroWave`.

## 3. Clean Non-Pixelated Ink Outlines

Combine two crisp techniques and avoid noisy `1px` Sobel over textured surfaces:
1. **Geometric crease lines (`bpEdgeMat`)**: extract `new THREE.EdgesGeometry(mesh.geometry, 42)` (`42°` dihedral threshold preserves sharp architectural edges while ignoring curved cylinder/baluster facet seams), skip tiny sub-14cm micro-props, and bias clip-space depth slightly forward (`gl_Position.z -= 0.00045 * gl_Position.w`) to eliminate z-fighting.
2. **Dual-scale Scharr screen-space ink pass** in post-processing: activate ONLY after the folding floor covers the 2D floorplan text (`t >= 2.26s`), mask strictly to low-chroma clay pixels (`chroma < 0.16`), and sample isotropic Scharr gradients at `0.85` and `0.45` texel offsets for razor-smooth diagonal lines.

## 4. Progressive Detail & Botanical Growth (`Act 4`)

- **Stems, trunks, vines, cables:** build with `THREE.TubeGeometry` and grow cleanly via `mesh.geometry.setDrawRange(0, Math.min(totalIdx, segsNow * radialSegs * 6))` using `easeOutCubic`.
- **Leaf clusters, flowers, canopies:** scale from `0.01 → 1.0` with `easeOutBackBotanical` while uncurling pitch (`rotation.x`) smoothly.
- **Instanced foliage (`InstancedMesh`):** keep `visible = false` until growth starts, then animate per-instance scales with `setMatrixAt` and reset cleanly when `done = true`.
