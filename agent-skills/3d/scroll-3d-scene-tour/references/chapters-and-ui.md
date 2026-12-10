# Chapter DOM Layout, Frosted Glass Cards & Scroll UX

## 1. Sticky Canvas + Alternating Editorial Chapters

Layer scrollable chapter sections over a fixed full-viewport WebGL canvas so native scroll momentum works effortlessly while 3D clicks pass through unused space:

```html
<div id="viewport"><!-- Three.js WebGL2 canvas (position: fixed; inset: 0) --></div>

<main id="scroll-world">
  <section class="sw-chapter sw-hero" id="ch-hero" data-chapter="0">...</section>
  <section class="sw-chapter align-tl" id="ch-02" data-chapter="1"><article class="sw-card">...</article></section>
  <section class="sw-chapter align-br" id="ch-03" data-chapter="2"><article class="sw-card">...</article></section>
  <section class="sw-chapter align-bl" id="ch-04" data-chapter="3"><article class="sw-card">...</article></section>
  <section class="sw-chapter align-tl" id="ch-05" data-chapter="4"><article class="sw-card">...</article></section>
  <section class="sw-chapter sw-finale" id="ch-06" data-chapter="5"><article class="sw-card">...</article></section>
</main>

<nav id="sw-rail" aria-label="Scene Chapters">
  <!-- Vertical numbered chapter pills (01..06) with hover tooltips -->
</nav>
```

### Key Layout Guardrails
- **Clear fixed top navigation on `align-tl` cards:** set `.sw-chapter.align-tl { padding-top: clamp(98px, 11.5vh, 122px); }` so top-left cards NEVER collide with the fixed brand navbar.
- **Place cards opposite each chapter's 3D focal subject:** e.g., when the camera looks at a right-side wall or bamboo grove, use `align-tl` / `align-bl`; when looking at a left-side painting/window, use `align-br`.
- **Keep bottom chapters clear of viewport edges:** use `padding-bottom: clamp(110px, 13vh, 150px)` on `align-bl` / `align-br` so cards breathe cleanly.

## 2. Animating Chapter Cards Without Breaking `backdrop-filter` / Liquid Glass

**CRITICAL CSS PITFALL:** Applying `opacity < 1` or `transform` to an ancestor container of elements with `backdrop-filter` creates an isolated stacking context that breaks real canvas refraction!
- For hero CTAs inside `.sw-hero-inner`, animate `opacity` and `transform` on the **individual child elements** (`.sw-eyebrow`, `.sw-hero-title`, `.sw-btn-primary`, etc.) rather than the parent wrapper — and clear inline `opacity: ''` / `transform: ''` completely when at rest (`vis >= 0.995`).
- For `.sw-card` chapter cards, drive smooth continuous visibility directly from chapter distance:
  ```js
  const dist = Math.abs(p * segCount - idx);
  const vis = clamp(1.0 - Math.max(0, dist - 0.16) * 1.85, 0.08, 1.0);
  const dy  = clamp((p * segCount - idx) * -14, -18, 18);
  ```

## 3. Navigation, Accessibility & Deterministic Scrubbing

- **Vertical chapter rail (`#sw-rail`):** highlight the nearest chapter pill (`Math.round(p * segCount)`) and smooth-scroll directly to `getChapterScrollCenter(idx)` on click (`goToChapter(idx)`).
- **Hero CTA buttons:** `"Explore tour"` calls `goToChapter(1)`; `"Free orbit"` calls `setMode('orbit')`; finale `"Top"` calls `goToChapter(0)`.
- **Scroll cue (`SCROLL TO EXPLORE`):** fade out cleanly over the first ~8% of scroll (`clamp(1 - p * 12, 0, 1)`).
- **Keyboard shortcuts:** `O` toggles Scroll Tour / Free Orbit, `C` cycles camera lens presets (`Cinema Auto`, `85mm Portrait`, `28mm Wide`, `Deep Focus`), `H` hides/restores HUD for pure gallery viewing, `R` resets to Hero.
