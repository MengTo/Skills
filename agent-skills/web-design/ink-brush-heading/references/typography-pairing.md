# Responsive Accessible Markup & Editorial Typography Pairing

## 1. Accessible Hero `<h1>` Pattern

Never replace semantic text with an inaccessible bare `<img>` or CSS `background-image`. Keep screen-reader and SEO text intact inside `<h1>` with explicit intrinsic dimensions to prevent Cumulative Layout Shift (CLS):

```html
<h1 class="hero-title">
  <img
    class="hero-title-img"
    src="assets/hero_title_brush.webp"
    alt="Quiet Kyoto tea-loft"
    width="1028"
    height="470"
    decoding="async"
  />
  <span class="sr-only">Quiet Kyoto tea-loft</span>
</h1>
```

```css
.sr-only {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}

.hero-title {
  margin: 0 0 18px;
  line-height: 0;
}

.hero-title-img {
  display: block;
  width: clamp(290px, 34vw, 520px);
  height: auto;
  max-width: 100%;
  /* Soft ambient optical separation over sunlit 3D without dark boxes */
  filter:
    drop-shadow(0 4px 14px rgba(10, 8, 6, 0.34))
    drop-shadow(0 14px 34px rgba(8, 6, 4, 0.26));
  user-select: none;
  pointer-events: none;
}
```

## 2. Cohesive 3-Tier Editorial Typography Stack

Pair the bespoke painted hero title with lightweight webfonts so secondary sections echo the brush energy while body copy and architectural metrics stay razor-clean:

| Role | Recommended Font | Usage |
| :--- | :--- | :--- |
| **Hero `<h1>`** | Bespoke transparent WebP (`extract_ink_alpha.py`) | Primary emotional focal mark over hero scene |
| **Chapter `<h2>`** | `Kaushan Script` (or expressive brush serif) | Hand-brushed warmth for scrolling chapter cards (`font-size: clamp(26px, 2.6vw, 38px)`) |
| **Body & UI** | `Geist` / `Inter` (`300–500`) | Effortless legibility for paragraphs and glass pill CTAs |
| **Specs & Eyebrows** | `Geist Mono` (`400–500`, `letter-spacing: 0.14em`) | Architectural coordinates, chapter counters (`01 / 06`), material tags |

### Font Request Budget Hygiene
Avoid loading heavy multi-thousand-glyph CJK display webfonts (e.g., `Yuji Boku`) if you only render a few decorative characters — they trigger 40+ `.woff2` unicode-range fetches and bloat page load. Prefer system serif fallbacks (`"Shippori Mincho", "Hiragino Mincho ProN", serif`) or subset only the exact characters needed (`&text=...`).

## 3. Soft Scrim Legibility Over Busy 3D Backdrops

Instead of wrapping the hero title in a heavy card, layer a subtle edge-anchored radial gradient scrim behind the left hero text column (`pointer-events: none`) that fades cleanly to `opacity: 0` as soon as the user scrolls past the hero (`clamp(1 - scrollProgress * 6.2, 0, 1)`).
