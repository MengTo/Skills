---
name: cobejs
description: Use when adding a lightweight interactive globe with cobe (canvas setup, markers, interaction, performance, integration with React/Next.js).
---

# cobe.js — Lightweight WebGL Globe Skill

## When to use
- A “spinning globe” / location markers in hero or about pages
- You want a small, focused globe lib (not full three.js)
- Decorative + interactive (markers, rotation) with minimal setup

## Key APIs/patterns
This targets cobe 2.x, the current `npm i cobe`. cobe 0.6 used `onRender` and `globe.toggle()`, which 2.x removed. Pin `cobe@0.6` only for code that still needs them.

- Core:
  - `import createGlobe from "cobe"`
  - `const globe = createGlobe(canvas, { ...options })` draws one frame.
  - `globe.update({ phi, theta, markers, width, height, ... })` changes any option and redraws.
- Important options (common):
  - `devicePixelRatio`, `width`, `height` (CSS pixels; cobe sizes the canvas buffer as `width * devicePixelRatio`)
  - `phi`, `theta` (rotation angles)
  - `scale`, `dark`, `diffuse`
  - `baseColor`, `markerColor`, `glowColor`
  - `markers: [{ location: [lat, lon], size, color? }]`
- Lifecycle:
  - cobe 2 runs no animation loop. Rotate with your own `requestAnimationFrame` that calls `globe.update({ phi })`, and cancel it to pause.
  - `globe.destroy()` frees the WebGL resources.

## Common pitfalls
- Canvas sizing mismatch
  - Size the canvas with CSS and pass that CSS size as `width/height`. Passing `width * dpr` doubles the buffer again on 2x screens.
- Not updating on resize
  - Call `globe.update({ width, height })` with the new CSS size.
- Spinning when nobody sees it
  - Stop the loop while the canvas is offscreen and under `prefers-reduced-motion`.
- Too high DPR on mobile
  - Clamp DPR to 1–2.

## Quick recipe: responsive globe with markers
```js
import createGlobe from "cobe";

const canvas = document.getElementById("cobe");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let phi = 0;
let frame = 0;
let onScreen = false;

// CSS pixels; cobe multiplies by devicePixelRatio for the buffer.
function cssSize() {
  const { width, height } = canvas.getBoundingClientRect();
  return { width, height };
}

const globe = createGlobe(canvas, {
  devicePixelRatio: Math.min(window.devicePixelRatio, 2),
  ...cssSize(),
  phi: 0,
  theta: 0.2,
  dark: 0,
  diffuse: 1.2,
  scale: 1,
  mapSamples: 16000,
  mapBrightness: 6,
  baseColor: [0.2, 0.2, 0.25],
  glowColor: [1, 1, 1],
  markerColor: [0.8, 0.5, 1],
  markers: [{ location: [1.3521, 103.8198], size: 0.08 }],
});

function tick() {
  phi += 0.01;
  globe.update({ phi });
  frame = requestAnimationFrame(tick);
}

// Spin only while visible and motion is allowed.
function sync() {
  if (onScreen && !reducedMotion.matches) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  sync();
}).observe(canvas);
reducedMotion.addEventListener("change", sync);
window.addEventListener("resize", () => globe.update(cssSize()));
```

## What to ask the user
- Globe size and placement (hero, section, card)?
- Marker locations + colors (brand-aligned)?
- Interaction needs (drag to rotate vs. ambient spin)?
