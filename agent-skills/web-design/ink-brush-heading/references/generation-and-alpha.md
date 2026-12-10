# Brush Calligraphy Generation & Optical Alpha Extraction

## 1. Prompting Rules for a Clean Dry-Brush Master Plate

Always generate calligraphy as **deep black sumi ink on pure uniform `#FFFFFF` white** rather than asking an image model for transparency or pre-colored letters on dark backgrounds. Pure black-on-white gives the maximum dynamic range for optical alpha recovery and preserves micro dry-brush bristle streaks (*kasure*).

### Prompt Template
> Hand-painted expressive horsehair calligraphy brush lettering reading exact two-line text:
> Line 1: `"<Line One>"`
> Line 2: `"<Line Two>"`
> Rendered in rich jet-black Japanese sumi ink on a 100% pure flat white (`#FFFFFF`) background. Organic hand-brushed stroke weight variation, expressive dry-brush bristle texture (*kasure*) at stroke endings, balanced left-aligned editorial composition, crisp high contrast. Strictly NO paper texture, NO borders, NO seals, NO drop shadows, NO background gradients, NO extra words or watermarks.

### Visual QA Before Extraction
- Verify exact spelling, punctuation, and capitalization of every letter.
- Verify line spacing is tight enough (`~0.9–1.05` line-height feel) that the two lines lock together as one sculptural hero mark.
- Reject plates with speckled paper backgrounds (gray specks turn into stray semi-transparent dust after alpha inversion).

## 2. Why Optical Alpha Inversion Beats Chroma-Key / Thresholding

A binary cutout destroys the magic of ink lettering — the half-opaque dry-brush edges where horsehair splits across paper. Instead, treat luminance as an inverted optical density matte:

1. Compute perceptual luminance $L = 0.299R + 0.587G + 0.114B \in [0, 1]$.
2. Map $L$ linearly between `--black-ceil` (`0.14`, full opaque ink) and `--white-floor` (`0.94`, clean paper clipped to `alpha = 0`), then apply `--gamma 0.88` to preserve delicate dry-brush streaks.
3. Replace RGB **completely** with clean target ink pigment (solid color or subtle vertical ivory-to-gold gradient `#fffdf7 → #ebd39c`). Because RGB carries pure pigment with zero residual white paper color baked in, there is **zero white or gray fringe halo** over dark wood, glass, or sunlit 3D backgrounds!

## 3. Export Format & Size Targets

- **Preferred:** **lossy/near-lossless WebP with alpha** (`quality=92, method=6`) at `~900–1200 px` width (`~70–120 KB`, razor-sharp at 2× Retina for a `420–560 px` display heading).
- **Color variants:**
  - Over warm dark/midtone architectural scenes: `#fffdf7` (top) → `#ebd39c` (bottom warm gold).
  - Over light parchment / archival pages: `#1c1815` (top charcoal sumi) → `#383029` (bottom warm graphite).
