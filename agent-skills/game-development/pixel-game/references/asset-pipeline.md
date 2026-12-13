# Asset pipeline: sheets in, strips out

## Contents
1. The strip contract
2. Making source sheets
3. Slicing a character sheet on magenta
4. Effect sheets on black
5. Icon and prop sheets
6. Detecting the art's pixel pitch
7. Loading and baking in the game
8. Points of interest per frame
9. Procedural pixel characters (no art yet)
10. Checklist

## 1. The strip contract

Every animated thing is one horizontal PNG strip plus a JSON sidecar:

```json
{ "fw": 245, "fh": 221, "n": 8, "ax": 89, "ay": 217, "scale": 0.3048 }
```

- `fw, fh`: cell size in the PNG. All cells are the same size.
- `n`: frame count.
- `ax, ay`: the feet anchor inside a cell. `ax` is the median x of the lowest 10 % of opaque rows; `ay` is the lowest opaque row. Drawing at the anchor puts the feet on the floor whatever the pose.
- `scale`: how much the source was scaled to reach the target height. The game multiplies by its own draw scale.

Effects use the same contract with the anchor at the centre, the bottom or the left edge depending on how they attach (a slash at its centre, a ground burst at its bottom, a projectile at its tail).

The draw call never changes, whatever produced the strip. For painted strips it is this; the starter's procedural characters keep the same `{fw, fh, n, ax, ay}` contract but draw through `drawChar`, which composes cloth, outline, rim and flash per pixel (section 9):

```js
function spr(name, f, x, y, sc, flip, alpha = 1, white = 0, rim = 0) {
  const m = META[name], c = sctx;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(flip ? -sc : sc, sc);
  if (rim > 0) {                                   // a cold silhouette one art pixel behind: separates from dark walls
    c.globalAlpha = alpha * rim;
    c.drawImage(RIM[name], f * m.fw, 0, m.fw, m.fh, -m.ax - 1, -m.ay, m.fw, m.fh);
  }
  c.globalAlpha = alpha;
  c.drawImage(IMG[name], f * m.fw, 0, m.fw, m.fh, -m.ax, -m.ay, m.fw, m.fh);
  if (white > 0) {                                 // the hit flash: a warm copy added on top, so the form and hue survive
    c.globalAlpha = alpha * Math.min(.35, white * .6); c.globalCompositeOperation = 'lighter';
    c.drawImage(WHITE[name], f * m.fw, 0, m.fw, m.fh, -m.ax, -m.ay, m.fw, m.fh);
  }
  c.restore();
}
```

## 2. Making source sheets

Whether drawn by hand or generated, ask for:

- one character per sheet, one animation per row or per sheet, frames left to right with clear gaps;
- a flat pure magenta background (`#ff00ff`) for characters and props, pure black for glowing effects;
- the character facing right, full body in every frame, feet on a shared baseline;
- no shadows on the ground, no text, no frame borders.

Magenta is chosen because almost nothing in a character is magenta, and because the keying formula (below) can remove a magenta fringe that a green screen would leave on skin and gold.

## 3. Slicing a character sheet on magenta

```python
#!/usr/bin/env python3
"""slice_strip.py sheet.png out_name --h 120 [--pad 4]
Key magenta, find frames, scale to a target height, write out_name.png + out_name.json."""
import json, sys, argparse
import numpy as np
from PIL import Image

def key_magenta(rgb):
    """Alpha from how magenta a pixel is: min(r, b) - g. Pure magenta → 0, anything else → 1."""
    r, g, b = [rgb[..., i].astype(np.float32) for i in range(3)]
    m = np.minimum(r, b) - g                               # high only where red and blue both beat green
    alpha = np.clip(1 - (m - 40) / 70, 0, 1)               # m < 40: keep; m > 110: gone; between: soft edge
    # despill: pull the magenta cast out of edge pixels so outlines don't glow pink
    spill = np.clip(np.minimum(r, b) - g, 0, None) * (1 - alpha)
    r2 = np.clip(r - spill, 0, 255); b2 = np.clip(b - spill, 0, 255)
    out = np.dstack([r2, g, b2, alpha * 255]).astype(np.uint8)
    return out

def find_frames(alpha, min_gap=3):
    """Column runs of ink, measured on a 4× smaller copy so specks don't split a frame."""
    small = alpha[::4, ::4] > 32
    cols = small.any(axis=0)
    runs, start = [], None
    for x, on in enumerate(list(cols) + [False]):
        if on and start is None: start = x
        if not on and start is not None:
            runs.append([start * 4, x * 4]); start = None
    # merge runs separated by tiny gaps (a sword tip that left the body)
    merged = [runs[0]]
    for a, b in runs[1:]:
        if a - merged[-1][1] < min_gap * 4: merged[-1][1] = b
        else: merged.append([a, b])
    return merged

def split_touching(alpha, run, expected_w):
    """Two poses that touch: cut at the emptiest column near the expected boundary."""
    a, b = run
    if b - a < expected_w * 1.6: return [run]
    cols = (alpha[:, a:b] > 32).sum(axis=0)
    mid = (b - a) // 2
    window = cols[mid - expected_w // 3: mid + expected_w // 3]
    cut = a + mid - expected_w // 3 + int(np.argmin(window))
    return split_touching(alpha, [a, cut], expected_w) + split_touching(alpha, [cut, b], expected_w)

def feet_anchor(alpha):
    ys, xs = np.nonzero(alpha > 128)
    bottom = ys.max()
    low = ys >= bottom - (bottom - ys.min()) * 0.10       # the lowest 10 % of the figure
    return int(np.median(xs[low])), int(bottom)

def scale_premultiplied(img, size):
    """Premultiply before resampling, or transparent pixels bleed their (magenta) colour into the edge."""
    a = np.asarray(img).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:4]
    small = Image.fromarray((a * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    s = np.asarray(small).astype(np.float32) / 255
    s[..., :3] /= np.maximum(s[..., 3:4], 1e-4)
    # harden alpha: pixel art has no half-transparent edges
    s[..., 3] = np.clip((s[..., 3] * 255 - 96) * 3, 0, 255) / 255
    return Image.fromarray((np.clip(s, 0, 1) * 255).astype(np.uint8))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet'); ap.add_argument('out'); ap.add_argument('--h', type=int, default=120)
    ap.add_argument('--pad', type=int, default=4)
    o = ap.parse_args()
    rgba = key_magenta(np.asarray(Image.open(o.sheet).convert('RGB')))
    alpha = rgba[..., 3]
    runs = find_frames(alpha)
    widths = sorted(b - a for a, b in runs)
    typical = widths[len(widths) // 2]
    runs = [r for run in runs for r in split_touching(alpha, run, typical)]

    # one scale for the whole strip, from the tallest frame, so the character never changes size
    ys = np.nonzero(alpha.any(axis=1))[0]
    src_h = ys.max() - ys.min() + 1
    scale = o.h / src_h
    frames = []
    for a, b in runs:
        crop = Image.fromarray(rgba[ys.min():ys.max() + 1, a:b])
        w, h = max(1, round((b - a) * scale)), max(1, round(src_h * scale))
        frames.append(scale_premultiplied(crop, (w, h)))

    fw = max(f.width for f in frames) + o.pad * 2
    fh = max(f.height for f in frames) + o.pad * 2
    # anchor: from the first (idle) frame, so every frame shares the same feet point
    ax0, ay0 = feet_anchor(np.asarray(frames[0])[..., 3])
    strip = Image.new('RGBA', (fw * len(frames), fh))
    for i, f in enumerate(frames):
        fx, _ = feet_anchor(np.asarray(f)[..., 3])
        # align each frame's feet x to the cell's anchor; align all bottoms to the same row
        ox = fw // 2 - fx if i else fw // 2 - ax0
        strip.paste(f, (i * fw + ox, fh - o.pad - f.height), f)
    json.dump({'fw': fw, 'fh': fh, 'n': len(frames), 'ax': fw // 2, 'ay': fh - o.pad - 1, 'scale': round(scale, 4)},
              open(o.out + '.json', 'w'))
    strip.save(o.out + '.png')
    print(o.out, len(frames), 'frames', fw, 'x', fh)

if __name__ == '__main__':
    main()
```

Notes:

- Aligning every frame's own feet x to the anchor is right for idle, run and attacks. For a lunge or a roll, where the body really travels inside the animation, align to frame 0 instead and let the frame's offset carry the motion; then remove that motion from the code's velocity so it isn't applied twice.
- Check the strip at 3× on a mid-grey before using it. Fringes and missing tips are obvious there and invisible on the dark game background.
- `--h` is the height in *art* pixels when you draw at PX; for a 120 px-tall character at PX = 3, slice to 40 and draw at scale 3, or slice to 120 and draw at scale 1 (the starter does the former; it keeps every sprite on the art grid).

## 4. Effect sheets on black

Glows, slashes and bursts are painted additive: brightness *is* alpha.

```python
def luminance_alpha(rgb, threshold=44):
    """On black: alpha from brightness, colour un-premultiplied so the effect keeps its hue when added."""
    f = rgb.astype(np.float32)
    lum = f.max(axis=2)
    alpha = np.clip((lum - threshold) / (255 - threshold), 0, 1)
    colour = np.clip(f / np.maximum(lum[..., None], 1) * 255, 0, 255)
    return np.dstack([colour, alpha * 255]).astype(np.uint8)
```

- Cut effect frames at even divisions of the sheet width when they are drawn in a row; their glows overlap, so gap detection fails.
- Resize effects with NEAREST, not LANCZOS: soft effect edges are exactly what the dither will turn into pixels later; resampling twice smears them.
- Give a set of related effects (a three-hit combo's slashes) a shared vertical span (`reg`), so they line up when swapped mid-swing.
- Projectiles: a vertical strip with the anchor at the tail.

## 5. Icon and prop sheets

Many icons on one magenta sheet, each with sparkles that must stay attached:

1. Background = magenta pixels *connected to the border* (flood fill), not all magenta: a purple gem must keep its purple.
2. Dilate the background mask by 3 px to eat the anti-aliased fringe.
3. Binary opening on the foreground to drop single-pixel specks.
4. Despill the edges as above.
5. Dilate the foreground by 14 px *only for grouping* connected components, so a sparkle 10 px from its icon is cut with it; then crop with the undilated mask.
6. Save each crop to a fixed box, centred, with a JSON of boxes for an atlas.

For 9-slice UI frames, record the left and right cap widths and the vertical range of the stretchable middle (`{l, r, cy0, cy1}`) next to the image.

## 6. Detecting the art's pixel pitch

Upscaled pixel art (an image where one art pixel is 5.7 real pixels, say) has to be resampled to exactly 1:1 before slicing, or the grid will beat against the game's grid.

```python
def pixel_pitch(rgb):
    """The art pixel size from how often colour changes along rows."""
    f = rgb.astype(np.float32)
    change = (np.abs(np.diff(f, axis=1)).sum(axis=2) > 24).astype(np.float32)  # 1 where a colour edge is
    profile = change.sum(axis=0)                                              # edges per column
    profile -= profile.mean()
    spectrum = np.abs(np.fft.rfft(profile))
    spectrum[:4] = 0                                                          # ignore very low frequencies
    k = int(np.argmax(spectrum))
    return len(profile) / k                                                   # columns per art pixel
```

Then resize by `1 / pitch` with NEAREST, sampling at the centre of each art pixel. If the result needs to be bigger, Scale2x (EPX) keeps diagonals clean where a plain ×2 makes stairs.

## 7. Loading and baking in the game

```js
const IMG = {}, META = {}, WHITE = {}, RIM = {};
async function loadStrip(name, url) {
  const [img, meta] = await Promise.all([loadImage(url + '.png'), fetch(url + '.json').then(r => r.json())]);
  IMG[name] = img; META[name] = meta;
  WHITE[name] = warmCopy(img, '#ffb070');         // the hit flash: the strip multiplied by a warm colour, never a flat white silhouette
  RIM[name] = silhouette(img, '#7f9cd8');         // the back light
}
function silhouette(src, colour) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';       // keep the shape, replace the colour
  x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
  return c;
}
function warmCopy(src, colour) {                 // the strip × a colour, its own alpha: added on top it warms and brightens, keeping the form
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0);
  return c;
}
function tinted(src, filter) {                    // e.g. 'hue-rotate(160deg) saturate(1.3)' for an elite variant
  const [c, x] = makeCanvas(src.width, src.height);
  x.filter = filter; x.drawImage(src, 0, 0);
  return c;
}
```

Bake everything at load, never per frame: `ctx.filter` on a per-frame draw is slow and can exhaust GPU memory when used for thousands of draws.

Show a loading screen with a real progress count; preload every strip before the first frame of play so the first hit never stalls on a decode.

## 8. Points of interest per frame

Lights, glints and some hitboxes should follow the art: the blade tip, the eye, the casting hand. Store them per frame next to the strip, in anchor-relative art pixels:

```json
{ "fw": 96, "fh": 76, "n": 41, "ax": 48, "ay": 72,
  "pts": [ { "tip": [17, -38], "head": [3, -27], "pivot": [5, -31] }, ... ] }
```

`pivot` is the shoulder the weapon turns on. With `pivot` and `tip` on every frame, the slash wake measures itself from the art (particles.md section 4), so a longer weapon gets a longer wake without touching code.

```js
function pointOf(sheet, f, key, x, y, dir) {
  const p = META[sheet].pts[f][key];
  return p ? [x + dir * p[0] * PX, y + p[1] * PX] : [x, y];
}
// the blade lights the room as it cuts
const [tx, ty] = pointOf('knight', frame, 'tip', p.x, p.y, p.dir);
lightAdd(tx, ty, 240, 'rgba(110,190,255,.8)', .35);
```

For sliced art, mark these by hand once per animation in a tiny tool (click on each frame, save JSON); for procedural sprites, return them from the draw function.

Animation names live next to the strip as `{ name: [firstFrame, count] }` (`ANIM[sheet]` in the starter), and `frameOf(sheet, name, i)` clamps `i` into the range. An enemy strip needs `idle`, `walk`, `recover`, `stagger` and each attack's `wind` and `hit`, with `eye` and `tip` points on every frame; the `?sheets` view lists every baked sheet, so check a new one there first.

## 9. Procedural pixel characters (no art yet)

A shipped game usually draws its characters as painted sprite sheets (sections 2–3). The starter has none, so it builds its characters from code into the same strip format; that route has to look like pixel art on its own, at 4K, not like a placeholder. It does when the art is authored as pixels and only the posing is code. The method, with the starter's numbers:

**1. Palette-indexed, not RGB.** Every pixel of a character is an index into a material ramp of five tones, `[outline, shadow, mid, light, highlight]` (`material(name, ramp, glow)`; index `1 + m*5 + tone`). Shading, outlines, rim light and the hit flash then work on tones, never on colour maths, so materials stay distinct and nothing muddies. Hue-shift each ramp: shadows lean violet or toward the room's ambient, highlights lean warm. Three or four tones carry the form; the fifth is a highlight used on a few pixels. Glow materials (a visor, an ember eye) are flagged and are never shaded, outlined or rim-lit.

**2. Part sprites as string maps.** Each part (helm, torso, pauldron, upper arm, forearm, thigh, shin, foot, shield, axe head, horn) is a little map in the file, one character per pixel, with a legend from character to `[material, tone]` and a pivot in map pixels:

```js
part('kHelm', KL, [4.5, 9], 0, [
  '...2222...',
  '.22222232.',
  '.222222332',
  '2222222233',
  '222222VVv0',      // V v: the visor slit (a glow material)
  '2222222222',
  '1222222223',
  '.12222220.',
  '..GGGGGy..',      // gold gorget band
  '..nnnnn...']);    // mail
```

Paint the maps facing right with the light from the upper front. Sizes that read at `PX = 3`: a knight 49 art px tall (147 on screen) with a 10×10 helm, a 13×21 torso, 11-px thigh and shin; the heavy enemy 68 art px (204) with a 22×26 hunched torso, 15-px pauldrons and an axe head 13×18. Give each limb one or two rows of detail (a knee cop, a band of trim) and leave large plates mostly mid-tone: the shading pass adds the form.

**3. Turn parts on whole pixels.** A rotated part samples a ×4 EPX (scale2x twice) copy of its map (`rotPart`), the RotSprite idea: diagonals come out as clean steps and no new colours appear. Round the origin so an unrotated part copies exactly. Limbs may stretch .7–1.3 along their length to meet a two-bone IK solve (`ik`), never more.

**4. Shade after rotation, from one light.** `shadeForm` measures each pixel's run length to the part's front, back, top and bottom edges in the *rotated* silhouette: the lit edge (top, or front) and the lit third of a plate bigger than 8×8 go up one tone, the far edges down one, the core shadow of a big plate down two. Because it runs after rotation, every part agrees on where the light is whatever the pose. Authored tone-0 pixels stay put.

**5. Stamp in layers with shadow lines.** Back limbs (shade −1), then body and helm, then the near arm, weapon and raised shield. Where a stamped part overlaps what is already drawn, the pixels just below and behind its edge drop to tone 1 (tone 0 if already 1): an internal line on the shadow side only (`stampI`). That is what makes a near arm read against the torso without outlining every part.

**6. One selective outline, on the composite.** After the frame and its cloth are composed, `outlineI` runs once: an empty pixel touching the sprite takes tone 0 of the colour it touches if it sits below or behind it, and tone 1 if above or in front, where the light falls. The outline is the darkest tone of each material (hue-shifted, never pure black), so a crimson cape gets a wine outline and steel a navy one. Outlining per part instead draws a cage of black lines through the figure.

**7. Rim light from the room's lights.** At draw time, a pixel on the silhouette edge that faces the nearest torch (its neighbour that way is empty, or only the outer outline with empty beyond it) mixes toward `#ffb05a` by `k = min(.72, (1 − d/640)^1.3)` × a 10 % flicker, where `d` is the distance to the torch in px; nothing beyond 640 px. Inner lines don't count as edges, or the rim speckles the middle of the body.

**8. Cloth with follow-through.** Capes, plumes and tabards are Verlet chains hung from a baked point of the frame (`CLOTH`: links `n`, length `seg` in screen px, width `w0 → w1` art px, gravity, drag against still air). Two constraint passes a step; a cape may not swing more than `lead` art px past the body line, a tabard not behind the legs, nothing below the floor; the chain mirrors about its fixing when the body turns. A plume is a spring: each link is pulled toward a rest direction (up and back) at `stiff` 10/s, so it stands, then whips on a turn. The starter's values: cape 7 × 11 px, width 3 → 7, gravity 1500, drag 5.4; plume 4 × 7, gravity 400, drag 6; tabard 6 × 10, width 7 → 10, gravity 1800, drag 4.5, two fold lines, torn hem `hem: .3` (each strand, 1/7 of the width, ends between 4.5 % and 30 % short of the bottom, by a fixed hash, so the tears swing with the chain instead of flickering). Each chain is first smoothed with Catmull-Rom (4 samples per link: a polyline of 7 links shows its corners as stair-steps at full stream), given one normal per point kept continuous along the chain (a per-segment flip twists a curl into a knot), then filled segment by segment as quads at pixel centres, with the width rounded to whole pixels so it grows one pixel at a time. Tones go across the width: a cape's lining edge dark, a fold line, its outer edge light; a tabard lit at the front (u < .2), mid, shadow at the back (u > .78), with fold lines. Shaded with `shadeForm`, and stamped behind the body (cape, plume) or in front of the legs but under the near arm (tabard).

**9. A different enemy is a different silhouette.** Height alone does not do it. The heavy enemy is 1.4× taller, hunched (shoulders forward of the hips), wide at the shoulders (bronze pauldrons), with a wide crescent of horns (one 20 × 13 art px map, the near one swept forward, the far one mirrored back and one tone down), a mail skirt, a long-hafted bearded axe that reads at a glance, and warm materials (black iron, bronze, deep teal cloth, bone) against the knight's cool steel and crimson. Pick the enemy's cloth so it sits with its own metal and parts from the hero's: olive next to bronze read as one muddy mass, crimson would have matched the knight; teal (#18493f mid) does neither. Push value before hue: lit tops (pauldron crowns, helm band) one tone up in their own map, undersides and the far leg one tone down, the iron ramp spread from #0b070d to #c8b8bf. When a body lies down, turn the horns along the floor (`hornB`/`hornF` per pose) or they stick into it.

**10. Ground every frame.** Rotated poses (roll, fall) turn the whole body about a centre (`rot`, `rc`) and are then grounded: the lowest ink row moves to the standing frame's sole row. Points of interest returned with the frame are in screen space after `rot` (`R.at`); a part hung on another part uses body space (`R.on`), or the rotation is applied twice and the horns end up on the floor. A weapon angle is in body space too, so a lying body's axe points at `A − rot`: choose it flat, or the grounding measures the axe tip under the floor and the body floats.

Check every frame with `?sheets` and in the game at 2× on the 4K frame: the hit flash, the rim and the cloth only exist in the composite.

## 10. Checklist

- Every frame of a strip has its feet on the same row.
- No magenta or pink fringe at 3× on grey.
- No half-transparent pixels left in character art (effects may have them; the dither handles those).
- One scale per character, chosen from the tallest pose.
- White and rim silhouettes baked at load; tints baked at load.
- Procedural characters: palette-indexed parts, one selective outline on the composite (no per-part black lines), one light direction, a torch rim on the silhouette edge only, cloth that follows through.
- Points of interest exist for every frame that lights, glints or casts.
- The loading screen counts real assets; nothing decodes during play.
