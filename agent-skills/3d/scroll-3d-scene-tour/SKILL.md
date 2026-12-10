---
name: scroll-3d-scene-tour
description: >-
  Turn any Three.js 3D scene into an editorial scroll-driven multi-chapter tour where scrolling smoothly glides the camera through distinct parts of the scene with per-chapter focal lengths, shallow-focus depth-of-field, continuous time-of-day mood morphing, alternating frosted glass cards, vertical chapter rail, and instant Free Orbit handoff. Use when the user asks to scroll through different parts of a 3D site, add scrollytelling camera chapters to a 3D scene, or shift lighting/time-of-day as you scroll.
---

# Scroll 3D Scene Tour

Transform a 3D Three.js canvas into a guided, cinema-paced scroll tour where every section highlights a different spatial focal point, focal length, and atmosphere while allowing seamless switching to interactive Free Orbit.

## Reference Modules

Read only the reference files needed for your task:

| Area | Reference |
| :--- | :--- |
| `SCROLL_KEYFRAMES` schema, Catmull-Rom + hermite blended camera path, interior wall clamping, hover micro-orbit & Free Orbit toggle | [camera-choreography.md](references/camera-choreography.md) |
| Continuous scroll-linked Time-of-Day mood blending (`applyMoodBlend`), pre-warmed PMREM cache, half-res DoF depth cache & 60 fps scroll rules | [mood-and-dof-transitions.md](references/mood-and-dof-transitions.md) |
| Sticky canvas + full-viewport chapter DOM, alternating glass cards (`backdrop-filter` safe animation), vertical chapter rail & keyboard UX | [chapters-and-ui.md](references/chapters-and-ui.md) |

## Architecture Overview

1. **Fixed WebGL Canvas + Native Document Scroll**
   - Keep the Three.js `<canvas>` locked at `position: fixed; inset: 0;`.
   - Stack `N` full-viewport `<section class="sw-chapter">` elements (`min-height: 100vh–120vh`) in normal document flow on top (`pointer-events: none` on wrappers, `pointer-events: auto` only on interactive cards/buttons).
   - Map `window.scrollY` across exact chapter DOM centers (`getChapterScrollCenter(i)`) into normalized `scrollProgress ∈ [0, 1]`. Native scrolling gives real macOS momentum, trackpad inertia, scrollbar/anchor navigation, and accessibility for free.
2. **Authored Waypoints + Organic Curved Transitions (`SCROLL_KEYFRAMES`)**
   - Define `5–7` authored camera compositions (`pos`, `target`, `fov`, `aperture`, `focusOffset`) framing distinct highlights of the 3D scene (e.g., wide establishing hero → tight `55mm` tabletop hero detail → wall artwork/window → focal alcove → botanical/material detail → elevated `35mm` panorama).
   - Blend a centripetal `THREE.CatmullRomCurve3` with hermite-eased segment interpolation (`arcWeight = Math.sin(lt * Math.PI) * 0.65`) so transitions arc cinematically through the room while landing **exact** on every authored chapter shot.
   - Smoothly damp (`1 - Math.exp(-dt * 6.8)`) with an instant `snap = true` option for programmatic jumps and deterministic video capture.
3. **Continuous Time-of-Day / Atmosphere Morphing on Scroll**
   - Map chapter intervals along `scrollProgress` to smoothly interpolate lighting, sun vector, sky/fog, window translucency, lantern glow, rain/weather, and post-processing color grade via `applyMoodBlend(moodA, moodB, u)` (e.g., Afternoon → Golden Hour → Sunset → Moonlit Night → Rainstorm → Sunrise).
   - If the user manually picks a mood in the Atmosphere control, set `userLockedMood = true` so their choice sticks until reset.
4. **Shallow-Focus Camera Lens & Seamless Free Orbit**
   - Interpolate `fov`, `aperture`, and `focusOffset` between chapters so close-up chapters naturally gain soft circular foreground/background bokeh while wide panoramas stay deep and expansive.
   - Offer an instant **Free Orbit** toggle (`OrbitControls` enabled, chapters hidden, interior bounding box clamped so the user never clips outside walls) and a **Return to Scroll Tour** toggle.

## Workflow

1. **Map scene focal points**
   - Pick 5–6 distinct zones inside the 3D scene, verify sightlines from every `pos → target` so foreground lamps, columns, or walls never obstruct the subject, and author `SCROLL_KEYFRAMES` following [camera-choreography.md](references/camera-choreography.md).
2. **Build chapter DOM, rail & glass cards**
   - Follow [chapters-and-ui.md](references/chapters-and-ui.md) to alternate card alignment (`align-tl`, `align-br`, `align-bl`, `align-tl`, finale) opposite each chapter's 3D subject, wire `#sw-rail` jump buttons, and keep top-left cards padded clear of the fixed top navbar.
3. **Wire smooth time-of-day blending & DoF**
   - Follow [mood-and-dof-transitions.md](references/mood-and-dof-transitions.md): pre-warm all mood PMREM envMaps off the critical load path, avoid per-frame `scene.traverse()` and per-frame shadow-map rebakes on scroll, and guard `renderer.shadowMap.enabled = false` during the DoF depth prepass.
4. **Visual & 60 fps audit**
   - Scroll to every chapter center (`01` through `06`) and visually inspect screenshots for:
     - Zero navbar/card collisions (especially `align-tl` cards).
     - Zero dangling foreground objects cropping across camera lenses.
     - Crisp legibility of glass cards across both bright daylight and dark night moods.
     - Smooth 60 fps scroll with zero PMREM/shadow-map stalls and zero console errors.
