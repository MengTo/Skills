---
name: 3d-floorplan-intro
description: >-
  Turn any Three.js 3D architectural or spatial scene into a floorplan-first loading intro that begins as a 1:1 drafted archival plan with animated ink/watercolor reveal and tactile 3D relief props, folds upward into shaded clay-and-ink geometry, sweeps into photoreal materials, and organically grows flora or details. Use when the user asks to start a 3D site as a floorplan/blueprint/parchment drawing, animate a 3D room folding up from a plan, or build a cinematic architectural 3D loader.
---

# 3D Floorplan Intro

Orchestrate a 4-act architectural intro sequence that transforms a flat 1:1 floorplan directly into a living Three.js / WebGL2 scene without hard cuts or black loading voids.

## Reference Modules

Read only the references relevant to the stage you are implementing:

| Stage / Concern | Reference |
| :--- | :--- |
| 1:1 world-to-canvas floorplan drafting, painted margin border compositing & animated watercolor/ink + sunlight GLSL floor shader | [blueprint-plan-canvas.md](references/blueprint-plan-canvas.md) |
| Origami hinge pivots (`makeOrigamiPivot`), physically-based clay shading with `fwidth()` cross-hatching, Scharr ink outlines, golden/ink wavefront & detail growth | [origami-clay-fold.md](references/origami-clay-fold.md) |
| Tactile 3D perimeter relief props, `ShadowMaterial` plane, dynamic shadow frustum widening/restore, and 60 fps / fast-load guardrails | [relief-props-and-perf.md](references/relief-props-and-perf.md) |

## Four-Act Timeline Architecture

Keep the entire sequence driven by a single normalized timeline function `applyIntro(t)` (`t ∈ [0, INTRO_DURATION]`, typically `6.8–7.5s`) paired with a continuous `getIntroCamera(t)` Catmull-Rom crane descent from overhead plan view into the hero camera.

1. **Act 1 · Archival Plan (`0.00s → 1.25s`)**
   - Render a `1:1` world-coordinate procedural floorplan canvas (`bpFloorPlane` at `y = -0.004`) matching the exact footprint of the 3D scene walls and furniture.
   - Reveal the sheet diagonally via an organic fBM wet ink / *tarashikomi* watercolor capillary sweep shader (`uDraw`, `uTime`), bathed in animated diagonal afternoon sunlight (`komorebi`) and swaying canopy shadows.
   - Optionally frame the monochrome architectural plan with painted/watercolor margin art and real full-color 3D perimeter studio props (`loaderAtelierGroup`) that pop in behind the wet sweep and cast real directional shadows onto a `THREE.ShadowMaterial` receiver (`bpShadowPlane`).
2. **Act 2 · Ink & Clay Fold (`1.25s → 3.15s`)**
   - Retire perimeter 3D props cleanly (`t = 1.35s → 1.90s`) and restore the tight interior directional shadow frustum.
   - Hinge walls, floors, stairs, mezzanine/upper tiers, and furniture upright along their real floor/wall seams using `makeOrigamiPivot()` and `easeFold()`.
   - Render all folding geometry via `patchIntroMat()` as smooth physically-lit architectural clay with real shadows, `fwidth()` 45°/-45° pen cross-hatching in shadow zones, `42°`-filtered crisp crease lines (`bpEdgeMat`), and low-chroma Scharr screen-space ink contours.
   - Optionally fade in 3D spatial AR dimension lines and architectural callout cards once primary walls lock vertical.
3. **Act 3 · Ink & Materialization Wavefront (`3.12s → 4.35s`)**
   - Sweep a world-space organic wavefront (`uIntroWave`) diagonally across the room, preceded by a dark sumi-ink capillary bleed and glowing metallic/gold hairline (`uIntroWaveGlow`), converting clay smoothly into full PBR materials while ramping mood lighting, window glow, and volumetrics (`realW: 0 → 1`).
4. **Act 4 · Living Detail / Botanical Growth (`4.35s → 7.20s`)**
   - Grow stems, trunks, cables, or vines progressively using `TubeGeometry.setDrawRange(0, count)`.
   - Bloom leaf sprays, canopies, and instanced foliage (`InstancedMesh`) with `easeOutBackBotanical()`.
   - Fade out the bottom progress pill (`01 · ARCHIVAL PLAN` → `04 · GROWTH`, with a `Skip` button) and smoothly reveal hero typography and UI once `t >= 6.25s`, ending on the **exact** position, target, and FOV of the site's hero shot (`0°` FOV handoff mismatch).

## Workflow

1. **Audit scene bounds & hero camera**
   - Record the exact `(x, z)` bounding box of the 3D walls/rooms and the hero camera's `pos`, `target`, and `fov`.
   - Compute the overhead plan camera (`y ≈ 12–15 m`, looking down at plan center) and size `BP_W × BP_H` large enough to fill 16:9 without showing plane edges.
2. **Build the 1:1 floorplan & animated floor shader**
   - Follow [blueprint-plan-canvas.md](references/blueprint-plan-canvas.md) so every drafted wall aligns pixel-for-pixel under its 3D wall hinge.
3. **Wrap scene geometry in origami pivots & clay shader**
   - Group walls, floors, balconies, roof, and furniture into hinged pivots (`makeOrigamiPivot`) and patch their materials via `patchIntroMat` (never patch the 3D loader relief props so they stay full-color during Act 1). Follow [origami-clay-fold.md](references/origami-clay-fold.md).
4. **Add 3D relief props & shadow choreography**
   - Follow [relief-props-and-perf.md](references/relief-props-and-perf.md) to ensure `ShadowMaterial` shadows align with the shader sunbeam, every invisible interior shadow blocker is disabled (`castShadow = false`) until the roof closes, and Act 1 skips GTAO via `gtaoPass.enabled = false` (never early-return inside a swapping pass).
5. **Wire UX controls & deterministic scrubbing**
   - Provide a subtle bottom progress pill with phase label + `Skip` button, a `Replay` trigger, wheel-to-finish support after `0.6s`, and `?skipIntro=1` URL override.
   - Expose `window.__sceneDebug.setIntroTime(sec)` so you can deterministically capture and audit every act.

## Verification Checklist

- Check syntax with `node --check` and confirm zero console, page, or network errors.
- Capture and visually inspect screenshots at 5 checkpoints:
  1. **Mid watercolor/ink sweep (`t ≈ 0.60s`)**: confirm organic wet meniscus, zero rogue interior blocker shadows on blank paper, and 3D props popping in only behind the sweep.
  2. **Full archival plan (`t ≈ 1.22s`)**: confirm crisp monochrome house plan, zero overlap between margin flora/props and callout figures or top-left brand, and aligned diagonal shadows.
  3. **Mid fold (`t ≈ 1.85s`)**: confirm perimeter 3D props have retired cleanly and walls hinge from their exact drafted floor lines.
  4. **Clay + ink + AR (`t ≈ 3.10s`)**: confirm smooth 3D clay shading, clean non-pixelated outlines, and restored tight interior shadow frustum.
  5. **Wavefront & Hero finale (`t ≈ 3.70s` and `t = INTRO_DURATION`)**: confirm zero camera/FOV jump at handoff and identical final hero lighting.
- Confirm cold load completes quickly (`< 3–4s`) and Act 1 renders well under `16.6 ms/frame`.
