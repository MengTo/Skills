---
name: ink-brush-heading
description: >-
  Create authentic hand-painted dry-brush ink and calligraphy headings for websites, combining bespoke generated horsehair brush artwork optically extracted into zero-halo transparent WebP/PNG assets with accessible HTML markup and cohesive brush/editorial typography pairing. Use when the user asks for a painting-style heading, hand-brushed calligraphy title, custom ink typography, or sumi-e / watercolor display lettering over photography or 3D scenes.
---

# Ink Brush Heading

Build display headings that feel genuinely hand-painted with a real horsehair brush — never generic system cursives or hard-edged raster cutouts with white fringe halos.

## Reference Modules & Scripts

| Need | Resource |
| :--- | :--- |
| Prompting dry-brush calligraphy plates, optical alpha math, gradient tinting & WebP compression | [generation-and-alpha.md](references/generation-and-alpha.md) |
| Accessible responsive `<h1>` markup, legible shadows over bright/dark 3D scenes & secondary brush/sans/mono font pairing | [typography-pairing.md](references/typography-pairing.md) |
| Executable zero-halo optical alpha extraction + tint gradient + auto-trim + WebP/PNG export | [extract_ink_alpha.py](scripts/extract_ink_alpha.py) |

## Workflow

1. **Choose the right tier**
   - **Hero `<h1>` centerpiece (recommended):** generate a dedicated hand-painted dry-brush calligraphy plate (`black sumi ink on pure flat #FFFFFF background`) and extract true bristle-level transparency using [extract_ink_alpha.py](scripts/extract_ink_alpha.py).
   - **Secondary chapter `<h2>` headings & dynamic copy:** pair the hero artwork with a lightweight expressive brush webfont (e.g., `Kaushan Script`) for live HTML text, anchored by a crisp geometric sans (`Geist` / `Inter`) for body text and a technical monospace (`Geist Mono`) for specs/labels.
2. **Generate a clean dry-brush master plate**
   - Follow the prompting template in [generation-and-alpha.md](references/generation-and-alpha.md): enforce **pitch-black sumi ink on pure uniform `#FFFFFF`**, zero paper grain, zero drop shadows, zero decorations, and intentional line breaks (e.g. two stacked lines).
   - Inspect the generated image visually before extraction to verify every letter is spelled accurately and brush ends taper naturally with dry-brush bristle streaks (*kasure*).
3. **Extract zero-halo optical alpha & export crisp WebP**
   - Never use crude luminance thresholding (which destroys delicate dry-brush bristles and leaves ugly white/dark fringes). Run:
     ```bash
     python3 scripts/extract_ink_alpha.py input_plate.jpg assets/hero_title_brush.webp \
       --top-color "#fffdf7" --bottom-color "#ebd39c" --gamma 0.88 --quality 92
     ```
   - Inspect the output on both dark and sunlit backgrounds (or via a checkerboard preview) to confirm zero fringe halos and intact dry-brush taper.
4. **Integrate with accessible responsive HTML & subtle optical legibility**
   - Follow [typography-pairing.md](references/typography-pairing.md): place the `<img>` inside `<h1>` alongside `<span class="sr-only">Exact Title</span>`, set explicit `width` and `height` attributes for zero CLS, size responsively with `clamp()`, and apply soft layered `filter: drop-shadow(...)` so warm ivory-gold ink stays effortlessly readable over sunlit 3D interiors or photography without boxing it in an opaque card.
5. **Verify visually & measure weight**
   - Confirm the transparent WebP is lightweight (`~60–130 KB`, typically `4–6×` smaller than PNG) and visually verify the live rendered heading across desktop and narrow viewports.
