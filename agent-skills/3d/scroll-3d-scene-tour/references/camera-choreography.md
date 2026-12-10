# Scroll Camera Choreography & Free Orbit Handoff

## 1. Authoring `SCROLL_KEYFRAMES`

Pair every chapter with its own photographic focal length (`fov`), shallow-focus `aperture`, and `focusOffset`:

```js
const SCROLL_KEYFRAMES = [
  // 01 · Wide Establishing Hero (38mm cinema standard)
  { name: 'hero',      pos: new THREE.Vector3(-2.45, 1.58, 8.78), target: new THREE.Vector3( 0.06, 1.56, -0.35), fov: 40.0, aperture: 0.48, focusOffset: -1.6 },
  // 02 · Intimate Foreground Detail (55mm shallow portrait DoF)
  { name: 'detailA',   pos: new THREE.Vector3(-1.58, 0.96, 4.42), target: new THREE.Vector3(-0.82, 0.34,  2.74), fov: 34.0, aperture: 0.92, focusOffset:  0.0 },
  // 03 · Wall Art & Window Light (50mm framing)
  { name: 'detailB',   pos: new THREE.Vector3(-1.82, 1.66, 2.34), target: new THREE.Vector3(-2.42, 1.70, -0.04), fov: 41.0, aperture: 0.74, focusOffset:  0.0 },
  // 04 · Recessed Focal Alcove (58mm compressed architectural lens)
  { name: 'alcove',    pos: new THREE.Vector3(-0.78, 1.84, 3.24), target: new THREE.Vector3( 0.44, 2.04, -1.35), fov: 35.0, aperture: 0.84, focusOffset: -0.4 },
  // 05 · Materials / Botanicals Canopy (48mm depth)
  { name: 'canopy',    pos: new THREE.Vector3(-1.42, 1.44, 6.28), target: new THREE.Vector3( 1.02, 1.72,  2.58), fov: 38.0, aperture: 0.78, focusOffset: -0.5 },
  // 06 · Elevated Gallery Panorama (35mm wide overview)
  { name: 'finale',    pos: new THREE.Vector3(-2.68, 2.18, 9.05), target: new THREE.Vector3(-0.12, 1.66,  0.15), fov: 41.0, aperture: 0.42, focusOffset: -1.4 }
];
```

## 2. Exact Chapter-Center Scroll Progress + Blended Spline Sampling

Pure `CatmullRomCurve3` sampling drifts slightly off waypoints due to arc-length parameterization, while pure linear lerping feels robotic. Combine both so chapter stops land **exact** while transitions curve organically:

```js
const _swPosCurve = new THREE.CatmullRomCurve3(SCROLL_KEYFRAMES.map(k => k.pos), false, 'centripetal', 0.45);
const _swTargetCurve = new THREE.CatmullRomCurve3(SCROLL_KEYFRAMES.map(k => k.target), false, 'centripetal', 0.45);

function getChapterScrollCenter(idx) {
  const sec = swChapters[idx];
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (idx === 0) return 0;
  if (idx === swChapters.length - 1) return maxScroll;
  return clamp(sec.offsetTop + (sec.offsetHeight - window.innerHeight) * 0.5, 0, maxScroll);
}

function readScrollProgress() {
  const sy = window.scrollY;
  const centers = swChapters.map((_, i) => getChapterScrollCenter(i));
  const lastIdx = centers.length - 1;
  if (sy <= centers[0]) return 0;
  if (sy >= centers[lastIdx]) return 1;
  for (let i = 0; i < lastIdx; i++) {
    if (sy >= centers[i] && sy <= centers[i + 1]) {
      const localT = clamp((sy - centers[i]) / Math.max(1, centers[i + 1] - centers[i]), 0, 1);
      const eased = localT * localT * (3 - 2 * localT);
      return (i + lerp(localT, eased, 0.35)) / lastIdx;
    }
  }
  return 0;
}

function sampleScrollCamera(p, outPos, outTarget) {
  const cp = clamp(p, 0, 1);
  const segCount = SCROLL_KEYFRAMES.length - 1;
  const scaled = cp * segCount;
  const i0 = Math.min(segCount - 1, Math.floor(scaled));
  const i1 = Math.min(segCount, i0 + 1);
  const lt = scaled - i0;
  const smoothT = lt * lt * (3 - 2 * lt);

  const curvePos = _swPosCurve.getPoint(cp);
  const linPos   = new THREE.Vector3().lerpVectors(SCROLL_KEYFRAMES[i0].pos, SCROLL_KEYFRAMES[i1].pos, smoothT);
  const curveTgt = _swTargetCurve.getPoint(cp);
  const linTgt   = new THREE.Vector3().lerpVectors(SCROLL_KEYFRAMES[i0].target, SCROLL_KEYFRAMES[i1].target, smoothT);

  const arcWeight = Math.sin(lt * Math.PI) * 0.65; // 0 at waypoints -> exact framing, curved between!
  outPos.lerpVectors(linPos, curvePos, arcWeight);
  outTarget.lerpVectors(linTgt, curveTgt, arcWeight);
  _swGoalAp = lerp(SCROLL_KEYFRAMES[i0].aperture, SCROLL_KEYFRAMES[i1].aperture, smoothT);
  _swGoalFocusOff = lerp(SCROLL_KEYFRAMES[i0].focusOffset, SCROLL_KEYFRAMES[i1].focusOffset, smoothT);
  return lerp(SCROLL_KEYFRAMES[i0].fov, SCROLL_KEYFRAMES[i1].fov, smoothT);
}
```

## 3. Subtle Pointer Parallax, Room Clamping & Free Orbit Mode

- **Pointer parallax:** offset spherical azimuth (`±0.085 rad`) and polar angle (`±0.045 rad`) softly from damped normalized mouse coordinates around `_swCurTarget`.
- **Hard interior boundary clamp (`clampInterior(pos, target)`):** clamp `pos` and `target` strictly inside the interior walls/floor/ceiling on every frame of both hover parallax and `OrbitControls` so users never clip outside plaster walls.
- **Seamless Free Orbit switch:** toggling `setMode('orbit')` adds `body.free-orbit` (hiding chapter cards), enables `OrbitControls` from the exact current camera position/target, and toggling back to `'scroll'` snaps smoothly back to the active scroll waypoint.
