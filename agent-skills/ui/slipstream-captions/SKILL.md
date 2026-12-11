---
name: slipstream-captions
description: Recreate the Slipstream cyberpunk caption UI for video lower thirds, Blender breakdowns, or compact web annotations. Use for JetBrains Mono captions with an acid-yellow section label, clipped dark plate, subtle wear, and a short typewriter reveal.
---

# Slipstream captions

Match the [approved frame](references/causeway.png). The [transparent HTML overlay](assets/overlay/index.html) is ready to composite over footage. Replace its PNG and APNG with your own cue and update its alt text. For a narrow screen, render a wrapped cue and use that image in the narrow breakpoint. Keep the caption small enough for the viewer to see the surface it describes. Use the first line for context, such as `BLENDER  /  CAUSEWAY`, and the second for one observable change: “The wet road reflects more sharply than the facades.”

## Render the original treatment

The [renderer](scripts/render_caption.py) needs Python and Pillow. It uses the bundled JetBrains Mono Regular font and writes transparency around the panel. Run from the skill directory.

```sh
python3 scripts/render_caption.py causeway.apng --label 'Blender / Causeway' \
  --text 'The wet road reflects more sharply than the facades.'
```

Use a `.png` filename for a still. The defaults match a 4K frame at 24 fps. Use `--scale 0.5` at 1080p, `--seconds` for the cue length and `--max-width` for wrapping, expressed in 4K design pixels. Position the transparent overlay around 2.2% from the left and 6% above the bottom in a 16:9 film. Move it when it covers the demonstration. For Blender's Sequencer, decode the APNG into RGBA frames and add the sequence above the film with Alpha Over.

```sh
ffmpeg -i causeway.apng -vf fps=24 -pix_fmt rgba 'cue-%04d.png'
```

## Translate it to a live UI

- At 1080p, use a 13 px uppercase label in `#e4ed40`, a 20 px regular body in `#e8ede6`, and roughly 16 px of inset from the panel edge. Size the panel to the completed sentence before revealing the first glyph. On narrow views wrap at words and grow the plate vertically.
- Cut the upper-left and lower-right corners. Step the upper-right edge down near the end. Give the left edge a short acid-yellow stroke and the upper-right three tiny diagonal ticks, mint, mint and oxide red. Follow the outline with an offset soft shadow.
- Use a nearly opaque `#0c1215` face. At 1080p add a fine horizontal line every 4 px. Seed tiny scratches along the top and bottom margins once per cue so the wear stays fixed. Draw the glyphs last.
- At 24 fps the reference line types on over about 13 frames. A narrow mint caret follows the latest character. Use two one-frame red/cyan offsets near the start, then hold clean text for reading. The complete label is visible immediately.
- Keep the full sentence available to assistive technology. Animate only the visual copy. Use the completed state for reduced motion and still exports. Check the held frame on a bright and dark shot and the longest cue at the smallest display size.
