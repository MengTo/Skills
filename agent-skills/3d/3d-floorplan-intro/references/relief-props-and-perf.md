# Tactile 3D Perimeter Relief Props, Shadows & 60 FPS Guardrails

## 1. Full-Color 3D Relief Props Around the Drafted Plan

Surrounding the monochrome drafted house plan with real 3D studio props (artisan ceramics, vertex-displaced moss domes, water-worn stones, carved wood joinery, inkstone/brush, arching branches, and drifting leaves) makes Act 1 leap off the screen.

### Placement & Material Rules
- **Decouple materials from `patchIntroMat`:** create dedicated studio PBR materials for `loaderAtelierGroup` so props render in vibrant full color during Act 1 while folding architecture stays white clay.
- **Strict collision margins:** keep all 3D props outside the drafted house footprint, outside any margin detail figures (`FIG.01–08`), clear of top-left brand typography, and clear of the bottom progress pill.
- **Ground every static tabletop prop twice:** pair real directional cast shadows with a subtle soft radial contact shadow disc (`y = 0.0025`, `depthWrite: false`, dark umber opacity `~0.45`) directly underneath bases so vessels and stones never look like they float.
- **Use `InstancedMesh` for repetitive micro-details:** instance individual 3D cupped maple leaves on branches (`30–40` per branch), soil granules (`akadama`), moss micro-tufts, and floating airborne leaves so rich sculptural detail costs only 1 draw call per group.

## 2. Real Directional Shadows on the Paper (`ShadowMaterial` + Dynamic Frustum)

```js
// Transparent shadow receiver right above bpFloorPlane (y = -0.004)
const bpShadowMat = new THREE.ShadowMaterial({ color: '#2b2218', transparent: true, opacity: 0.0, depthWrite: false });
const bpShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(BP_W, BP_H), bpShadowMat);
bpShadowPlane.rotation.x = -Math.PI / 2;
bpShadowPlane.position.set(BP_CX, -0.0012, BP_CZ);
bpShadowPlane.receiveShadow = true;
bpShadowPlane.renderOrder = 1;
scene.add(bpShadowPlane);
```

### Critical Shadow Gotchas (Avoid Both!)
1. **Widen and restore `sun.shadow.camera`:** interior shadow frustums are tight (e.g., `[-6.4, 4.6]`), which clips shadows on outer perimeter props (`x ∈ [-11, +10]`). Smoothly widen `sun.shadow.camera` to cover the entire sheet while `loaderSunW > 0.001` (`t < 2.0s`), and restore exact interior bounds once `loaderSunW === 0`. Only call `updateProjectionMatrix()` when `loaderSunW` actually changes, and throttle `renderer.shadowMap.needsUpdate` to every `3rd` frame during Act 1.
2. **Disable ALL invisible interior shadow blockers during Acts 1–2:** any `colorWrite: false` roof/attic/alcove shadow shield (`atticBlocker`, `rightAlcoveShield`, etc.) MUST have `castShadow = false` until the roof closes (`t > 2.85s`). Otherwise an invisible ceiling blocker will cast a giant sharp geometric shadow across the blank floorplan paper!

## 3. 60 FPS & Fast-Load Performance Guardrails

- **Disable GTAO cleanly during Act 1:** set `gtaoPass.enabled = !(introActive && introTime < 1.24)` before `composer.render()`. Never `return` early inside a patched `gtaoPass.render()` because `GTAOPass` has `needsSwap = true` and skipping its render swaps onto an uninitialized blank buffer!
- **Share compiled shader programs:** always set `mat.customProgramCacheKey` on every material using `onBeforeCompile` (including foliage wind/SSS shaders and `patchIntroMat`) so Three.js shares programs instead of compiling 100+ duplicate Metal/DX12 PSOs.
- **Avoid synchronous full-scene `renderer.compile()` on 100+ programs if load time matters:** let Act 1 compile its lean ~35 programs (`< 200 ms`) for fast startup (`< 3s`), and pre-warm secondary mood `PMREM` envMaps asynchronously during Act 1 idle slices (`setTimeout`).
- **Keep total assets `< 10 MB` and local:** avoid blocking startup on slow multi-megabyte external texture CDNs; localize and compress textures (`1024×1024` progressive JPEG Q80–84 or WebP) and keep `deriveNormal` generation at `512×512`.
- **Interactive DPR & shadows:** use `2048×2048` PCF shadows and `Math.min(devicePixelRatio, 1.5)` with `4×` MSAA in interactive mode (keeping `2.0` DPR + `4096×4096` shadows gated to `?videoMode=1` offline recording).
