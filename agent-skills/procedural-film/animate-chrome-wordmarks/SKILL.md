---
name: animate-chrome-wordmarks
description: Animate a retro liquid-chrome logo or game trailer end card with shaders. Use when a supplied transparent wordmark should grow from beads of metal, resolve into its exact lettering and hold for a readable finish.
---

# Animate a liquid-chrome wordmark

![The finished Tideworks chrome wordmark above the night skyline](assets/tideworks.webp)

Keep the supplied lettering as the final silhouette. In the Tideworks trailer three pools of mercury join, the letter counters open, a reflection sweeps across the bevel, and the finished mark holds over the skyline. The original was rendered in Metal. The portable [WebGL 2 preview](assets/preview.html) uses the same distance-field technique on a sample wordmark.

## Run the working example

From this skill's directory, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/assets/preview.html`. Click **Replay**. The preview shows the finished mark initially when reduced motion is enabled.

To use your own artwork, export an RGBA PNG with transparent space around the letters and real holes in the counters. Choose a resolution that captures the thinnest stroke. Rebuild the sample atlas with the supplied [baker](scripts/bake_field.py) and reload the preview.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install pillow numpy scipy
.venv/bin/python scripts/bake_field.py your-transparent-logo.png assets/field.png
```

## Shape the reveal

1. Derive a signed distance from the alpha mask. Positive values lie inside the letters. Bake a second field from a lightly blurred mask. This gives the liquid a softened edge while it settles into the original artwork. Give the field padding so bevels can extend around the first and last letters.
2. Draw a sweep through the main gesture of the wordmark. Store each pixel's distance to that curve and its nearest position in cumulative arc length. Place three beads at different positions along it. Increase radius and arc coverage until they touch. The example uses a double bend. Change the curve in the baker for a tall crest or sharply angled script.
3. Blend the ribbon distance into the rounded letter field, then settle onto the exact field. Fade in small secondary type as a separate layer once the main letters can be read. A thin subtitle usually loses its counters if included in the mercury pass.

| Time in the Tideworks end card | Action |
| --- | --- |
| 0.08–1.59 s | The beads grow and begin to touch. |
| 0.94–3.16 s | Liquid travels through the bends. Rounded strokes settle into the original letter edges. |
| About 3.1–4.1 s | The subtitle arrives and highlights pass across the face. |
| About 4.1–6.7 s | Hold the finished title long enough to read it. |
| 6.68–7.18 s | Fade the plate into the final cut. |

## Light the metal

The [fragment shader](assets/chrome.frag) estimates a bevel normal from neighboring distance samples. Use the reflected direction to sample a studio environment or bands representing the sky, a dark horizon and a warm ground. Set the darkest horizon **between** two bright bands so the stroke reads as metal. Move the reflection a little during the hold. Mask the glint to the letters to keep the counters open.

The preview's RGB atlas has two equal-height panels. The upper stores exact signed distance, softened signed distance and unsigned ribbon distance. The lower red channel stores normalized arc length. Read it as linear **data**, with bilinear filtering and clamped UVs. The shader decodes signed distances over ±32% of the unstacked field height. Keep the preview's top-left UV convention or flip the upload and UV together. If fine strokes band in a 4K master, bake the same fields in half-float and match the decoder.

For the film's wet finish, render the dry chrome first. Place a few beads just inside the strokes, anchored in logo coordinates. Use a small droplet height field to refract the dry pass and detach drops at actual lower edges. Keep the maximum distortion smaller than the thinnest readable stroke.

## Review at delivery size

Inspect a bead before merging, the frame where a counter first opens, the final mark alongside the source alpha and a mobile-size still during the hold. Check aspect ratio, transparent edges over light and dark backdrops, and that replay starts cleanly. For a film export, drive time from frame index divided by frame rate so repeated renders land on the same cut.
