# Continuous Time-of-Day Morphing, DoF Bokeh & 60 FPS Scroll Rules

## 1. Scroll-Driven Continuous Time-of-Day Interpolation (`applyMoodBlend`)

Instead of snapping lighting abruptly at chapter boundaries, define piecewise smooth mood segments across `scrollProgress ∈ [0, 1]`:

```js
function getScrollMoodBlend(p) {
  const cp = clamp(p, 0, 1);
  const ss = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
  if (cp <= 0.20) return ['afternoon', 'sunset',  ss(cp / 0.20) * 0.56];            // 01 -> 02 Golden Late-Afternoon
  if (cp <= 0.40) return ['afternoon', 'sunset',  lerp(0.56, 1.0, ss((cp - 0.20) / 0.20))]; // 02 -> 03 Sunset
  if (cp <= 0.60) return ['sunset',    'night',   ss((cp - 0.40) / 0.20)];          // 03 -> 04 Moonlit Night
  if (cp <= 0.80) return ['night',     'storm',   ss((cp - 0.60) / 0.20)];          // 04 -> 05 Rainstorm
  return ['storm', 'sunrise', ss((cp - 0.80) / 0.20)];                              // 05 -> 06 Rose-Gold Sunrise
}
```

### What `applyMoodBlend(moodA, moodB, u)` Must Interpolate
- `scene.background`, `scene.fog.color`, `scene.fog.density`
- Directional sun position, color, and intensity + hemisphere fill & bounce lights
- Interior practical lamps/lanterns (both light intensities AND emissive intensities — read from a shared live `activeMoodState` inside `update(t)` so flickering animations don't overwrite blended intensities!)
- Exterior courtyard/sky backdrop shader (`mix(dayTex, duskTex, uDuskMix)` + `uTint`, `uBright`, `uNightSky` so day↔night skies crossfade with zero texture swap pop!)
- Volumetric shafts, dust mote colors/opacity, window translucency, and weather/rain opacity (`stormW`)
- Post-processing grading (`exposure`, `gtao.intensity`, `bloom`, `saturation`, `contrast`, `warmth`, `vignette`, `godRay`)

### Respecting Manual Mood Selection
When a user clicks any mood button manually, set `userLockedMood = true` to pause scroll-driven mood overrides; reset `userLockedMood = false` on intro replay or "Auto Cycle".

## 2. Zero-Stall 60 FPS Scroll Checklist (Critical!)

1. **Pre-warm all mood PMREM envMaps off the critical load path:** never run `pmremGenerator.fromScene()` synchronously on first scroll into Sunset/Night (causes a `200–700 ms` frame freeze!). Stagger-build inactive mood envMaps via `setTimeout` during initial idle/intro slices.
2. **Never rebuild `shadowMap` on every scroll event:** sun position drifts gradually during scroll; let the main render loop refresh shadows on a steady cadence (`shadowTick % 10 === 0`) instead of setting `renderer.shadowMap.needsUpdate = true` inside `syncScrollMood()`.
3. **Never call `scene.traverse()` or `room.traverse()` during scroll:** cache tiny arrays (`rainGlassPanes`, `lowerWinPanes`, `gtaoFxList`, `dofMeshList`) once at scene initialization.
4. **Guard `gtaoPass.updateGtaoMaterial()`:** only call it when AO `radius` changes meaningfully (`> 0.003`), never on every blended frame.

## 3. Shallow-Focus Circular Bokeh (`CinematicDoFShader`) + Depth Pass Guard

- Render `dofDepthRT` at `0.50×` CSS resolution using a cached `dofMeshList`, assigning `alphaTest`-aware `MeshDepthMaterial` clones to cutout foliage so blurry foreground leaves keep razor-accurate leaf silhouettes.
- **CRITICAL SHADOW GUARD:** Always disable `renderer.shadowMap.enabled = false` before `renderer.render(scene, camera)` into `dofDepthRT` and restore it inside `finally`. Because `renderDofDepth` temporarily hides `colorWrite === false` shadow blockers, leaving shadows enabled during the depth pass corrupts the main shadow map!
- **Static camera depth throttling:** skip re-rendering `dofDepthRT` on static camera frames except every 4th frame (to follow gentle wind sway), refreshing immediately whenever camera `pos`, `target`, or `fov` moves.
- Use a 16-tap Vogel golden-angle disk (`GOLDEN = 2.39996323`) with a foreground/background CoC bleed guard (`bgGuard`) and subtle specular highlight bokeh boost (`bokehBoost`) for crisp cinematic circular bokeh.
