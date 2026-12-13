---
name: animated-pixel-backgrounds
description: "Make a painted, pixel-art or procedural 2D background come alive: parallax depth with a slow camera drift, clouds moving behind architecture through a mask cut from the painting, ivy, chains and grass swaying from where they are fixed, rain in three depths with gusts, splashes, puddle rings, leaks and pour streams, wet floors and water with broken reflections and bars of light, breathing light shafts, lamps, candles, flickering windows, lightning that lights the scene, motes, fireflies, pollen, embers, fog sheets and a light post pass (bloom, aberration, grain). Use it whenever a title screen, menu backdrop, level background, parallax scene or pixel-art plate should feel alive, atmospheric or like a living painting, or someone asks for rain, storms, water reflections, wet streets, swaying foliage, god rays, fireflies, dust motes or fog in a 2D or pixel scene, even if they only say 'the background is too static' or 'add atmosphere'."
---

# Animated pixel backgrounds

![The starter: rain on a canal at night, under a broken aqueduct](assets/preview.webp)

A background feels alive when many small motions run at once. Each one has its own clock, sits at its own depth and is fixed to something in the picture. Water falls from a broken edge, a chain hangs from its bracket, a shaft of light comes through a gap in the cloud, and rain hides behind the near buildings. Never animate the plate as a whole. Cut things out of it, draw things behind it through masks, and lay things in front of it in depth.

`assets/starter.html` is a complete working example: a canal under a broken aqueduct on a rainy night, with about 25 living layers, all painted procedurally at load (no files, no network). It has a deterministic `window.__step(n)` and a collapsible Layers panel with a `debug` view that draws the scene's alive table over the plate. Copy it and work from it.

## Workflow

1. **Run the starter first.** Open `assets/starter.html`, toggle layers in the panel, press L for lightning, turn on `debug`. Read `draw()`: it is the layer order below, and each step is commented. To use your own art, replace `paintBackdrop()` / `paintStage()` with code that draws your PNGs into a `Plate` (see `references/plates-masks-and-sway.md`). Keep the loop, the hooks and the order.

2. **Read the plate and write its alive table before you write any effect.** For every region ask: what would move here, what is it fixed to, where does the light come from, which surfaces catch rain and light? Write the answers as data in **plate pixels** (the painting's own coordinates, not the screen's), as the starter's `CATCH`, `POURS`, `LEAKS`, `LIGHTS`, `PUDDLES`, `FVINE`, `FCHAIN`, `IVY_BACK` tables do. Anchoring is what makes the painting itself seem to move: an effect that is not tied to something in the picture reads as a sticker on the glass. Plate coordinates keep everything glued when the plate scrolls or the resolution changes.
   - **Take anchors from the plate, don't guess them.** Scan a column for the last solid pixel (`anchorBelow`) to hang a frond from a canopy's real edge.
   - **Keep `checkAnchors()`.** It warns at load when a pour or leak has nothing painted above it. Guessed coordinates gave hanging fronds that floated under a canopy, and a waterfall that hung in front of the sky beside its cliff. Both looked fine in the table and wrong in the picture.

3. **Split the scene into depths.** Usually three: backdrop (z 0.4: sky, far city, far water), stage (z 1: the main architecture and floor), foreground (z 2.2: things hanging into frame, reeds at the bottom corners). Each layer is drawn at `Math.round(X0 - cam * z)`. Paint each plate wider than the view by at least `camRange * z` per side so no edge ever shows. Even with no input the camera drifts: `cam = sin(t*.045)*80 + sin(t*.11+1)*12 - pointer.x*60` (pointer eased by `1 - exp(-4 dt)`). A held camera that breathes is the cheapest way to make parallax visible.

4. **Build masks and strips once, at load.** These include the sky mask, sway strips lifted out of the plate with their holes filled, rim maps (top edges that border open sky), cool-tinted copies for lightning, surface masks for reflections, and pre-rendered tileable cloud strips. Per frame you only blit and offset them. See `references/plates-masks-and-sway.md`.
   - The starter's section 4 (`ivyStrand`, `lift`, `skyMaskOf`, `tinted`, `rimOf`, `maskRows`, `cloudStrip`) and section 9 (`drawStrip`, `skyShafts`, `beam`, `reflect`, `bars`, `streak`, `mist`, `flame`, `warmAt`, `glowDot`) are scene-independent. Copy them whole into a new scene.
   - Rewrite sections 1–3 and 5–8 and `draw()`.

5. **Draw the frame back to front in the fixed order below,** and give every layer a toggle. Check each new effect alone and then in context. The order is what lets far rain vanish behind a building, puddles reflect the lamp and fog sit between the depths.

6. **Add the minimal post** (bloom from a bright pass plus an emissive layer, a little aberration, a cool desaturation, an s-curve, a vignette, grain): `references/post-and-verify.md`. For anything more (shockwaves, heat haze, light-map multiply, dithered pixel fog), use the `pixel-game-shaders` skill's chain instead.

7. **Verify headlessly, step by step.** Use `__step(n)` to capture stills at 3840x2160, a lightning still (`__strike()` and then about 6 frames), a still with the moon covered, and 1:1 crops of the busiest areas. Check the console every time. Judge against the checklist at the end, at 1:1 **and** at full frame: thin bright lines and dark shapes in openings only show at full frame. Then render a 10 s clip (step with `__step(1)`, capture at 1920x1080, scale 2x nearest-neighbour to 4K60, one `__strike()` mid-clip), because stills don't show what moves. The harness, the clip recipe and the judging list are in `references/post-and-verify.md`.

## Frame order (back to front)

This is the starter's `draw()`. Weather is drawn in two passes so the stage hides the far rain:

1. Backdrop plate (z .4)
2. Sky canvas: cloud decks, bolt, moon glow, lightning fill, then `destination-in` the sky mask, scaled up onto the backdrop
3. Sway strips lifted off the backdrop
4. Backdrop lights: window twinkles, clock and moon glow (emissive layer)
5. Lightning lights the backdrop: its cool copy (`lighter`) and its rim map
6. Moon or sun shafts
7. Far water reflects the backdrop, then takes the moon in broken bars
8. **Weather pass 0:** rain with z < .82, far pours and leaks, their splashes and rings
9. Far mist sheet hugging the waterline
10. Stage plate (z 1), its sway strips, and its rims and cool copy in a flash
11. Stage lights: candle flame, window glow, lamp beam and pool, the swinging lantern, doorways
12. Wet floor reflects everything above it, then gets lamp streaks, sheen bars and glints
13. **Weather pass 1:** rain with z ≥ .82, near pours, leaks and drips, splashes, rings, puffs
14. Near mist, motes (only where light falls), foreground vines, chains and reeds, front mist, specks
15. Vignette, then post

## The pixel grid, and why it matters

- Plates are drawn at plate resolution and scaled by an integer (`S = 3`: 640x360 becomes 1920x1080) with `imageSmoothingEnabled = false`. Runtime marks that are meant to be pixel art (fore leaves, chain links, lantern, bars, beads, flame) snap to multiples of `S`. Mixed pixel sizes are the quickest way to look amateur.
- Rain streaks, rings and mist are drawn at screen resolution on purpose: they stand for motion and light, not objects, and 1–3 px lines read as rain where 3 px blocks read as falling bricks.
- Never rotate a pixel sprite. A lantern or sign swings by **translating** it along the pendulum arc. A chain's links are upright sprites placed along the swinging curve, so the positions sway and the pixels never turn. Rotation smears pixels into a blur.
- Dither only inside falloffs, and only in a narrow handover band (`w > .16 + bayer*.2`). A wide dithered band covers a whole wall in checkerboard. Never dither thin metal: a 3 px lamp post dithered between two ramps turns into rope.
- Keep a short ramp of 5–10 colours per material, and pick from it with ordered (Bayer 4x4) dithering. Fixed ramps are what make a procedural plate look painted.
- On big smooth areas (a lit window, a sky gradient), narrow the dither: `ramp(x, y, R, t, mat, .45)` scales the Bayer offset. At full strength a 55-row gradient over 4 colours turns into checkerboard.
- Never stretch a noise field across the frame for clouds or sky wisps (`fbm(x*.016, y*.055)`). A 3:1 stretch, dithered, reads as horizontal scanlines.
- Broken edges are whole blocks. A break cut per pixel column grows 1 px stalactites, and their lit tops read as thin hanging lines. Remove the masonry's own blocks instead (below: **Ruins**).

## Techniques, with the numbers that make them look right

Full commented code for each is in the references. These are the values to start from.

**Wind is one shared signal.** `gust = sin(t*.31)*.6 + sin(t*.83+1)*.4`. Feed it into rain slant (`-.16 + gust*.07`), sway gain (`1 + .5*gust`), scud speed (`6 + 3.5*gust` plate px/s), pour surge (`+ .4*max(0, gust)`), mist drift, fore chain gain (`1 + .6*gust`) and reed bend. When everything leans together on one slow signal, the motions read as weather, not as separate animations.

**Two or three sines with unrelated periods, never one.** Every clock in this skill is a sum like `sin(t*w + ph) + .35*sin(t*w*2.3 + ph*2)` or a product like `sin(13t)*sin(7.3t)`. A single sine reads as a machine; two incommensurate ones never visibly repeat.

**Ruins: break a silhouette so it reads collapsed, not designed.** A smooth curve rounded to the block grid gives a tidy stepped U with square blocks, which reads as a doorway someone built. Build the ruin as a solid/empty map before painting, so the painter shades what is left with its usual ramps (`references/plates-masks-and-sway.md`, section 3b):
- **An asymmetric break line:** a steep cliff on one side (98 px down over 34 px), a long ragged slope on the other (98 px over 90), the deepest point a third of the way across.
- **Whole blocks go on their own hash:** a block on the painter's own running-bond grid goes if its centre is above `line(x) + (hash(id) - .5)·2·.55·courseHeight`. The ±.55-course jitter leaves a block standing here and missing there, so the edge never steps evenly.
- **A half arch:** keep the first 60° of the broken arch's voussoirs from the standing pier, plus the inner half of the next 10°, so the rib springs and snaps off in mid-air.
- **1–3 holes beside the break, not on it,** each two blocks with a bitten rim (p .45, in 2 px runs). One clean missing block reads as a window.
- **Nothing floats** (flood-fill from the piers' feet); top corners chip with p .42 where the block is at least 3 px wide; cracks step along the mortar joints.
- **Below it:** a low rubble mound (H 21, leaning toward the cliff) filled with a near-black crevice tone (t .03), with about 50 stones scattered inside it and painted top to bottom with strong value steps (lit top row +.38, face toward the moon +.18, the other −.12); softer steps vanished at full frame. Add loose blocks on ledges and in the water, moss on 20% of broken tops, two or three weed tufts as sway strips, and, if the structure carried water, a pour from each cut end.
- Judge it in the lightning still: the flash is when the jagged silhouette must read against the sky.

**Sky behind architecture.** Cut a mask from the painting:
- **Procedural plates:** use the material ids.
- **Painted plates with a cool sky:** key by colour, `a = b > r ? clamp((lum - 82)/46, 0, 1) : 0`, so the clouds feather into the silhouettes.
- **Warm dusk skies:** the colour key fails, because the sky and the hills share hues. Mark the skyline as a polyline in the alive table and fill above it.

Build each cloud deck once, as a strip 900 plate px wide that tiles:
- **Pixel cumulus, not a noise field.** Each cloud is a heap of 2 + len/16 round puffs, the tallest mid-cloud. Give each puff its own flat bottom 0–2 rows above the cloud's base, so the underside steps from puff to puff.
- **Shade each cloud's union, not each puff,** and paint the clouds highest first, so a lower cloud lays its own lit top over the one behind. Lit arcs repeated puff after puff inside one cloud read as fish scales (and a flat lit band across each puff read as small inverted steps).
- **Flat bands that follow the outline, with no dither, each at least 2 rows:** count the cloud's rows above each pixel in its column (`d`) and below it (`e`):
  - `d < 2`: rim; `d < max(4, .07·size)`: lit top; then body
  - `e < 4` (scud 3): the belly
  - fold body slivers under 40 px into the lit top
- **No 1-cell bright rows.** A lit underside one row tall ran as a straight hairline across the sky at full frame, worst on the dark scud where it outran the barely visible body. Check it: count 1-cell bright horizontal runs of 8+ cells inside the sky mask (`skylines.py` pattern in `references/post-and-verify.md`); the starter has none.
- **Few big puffs.** Many small ones read as fish scales.
- **The tones set the light.** Moon above: the rim is brightest and the belly is a step darker. Sun below: the belly glows and the tops sit in shade.

Then, per frame, draw into an offscreen canvas at plate resolution:
- a high moonlit deck at 2–3 px/s
- a low dark scud at `6 + 3.5*gust`, spaced evenly (one cloud per 90 px slot, jittered ±25%) across the moon's rows; at random x, 8 scud clouds left the moon bare for a minute at a time
- the bolt in front of both decks (see **Lightning**)
- `source-atop` a moon glow (radial 120 px: .55, then .16 at 45%, then 0) so cloud edges near the moon turn silver
- `destination-in` the mask, then draw it scaled onto the backdrop

Clouds must cross the moon. Check the strips' coverage at the moon's row over ten minutes (the longest bare run should be under about 15 s; the starter's is 13 s), and use it (`moonVis`) to dim the shafts and the bars on the water.

**Sway strips lifted off the painting.**
- **Lift:** key the plant pixels by colour inside a rect (leaves: `g > r+6 && g > b+2`; grass: `lum > 84 && g > b+14 && r > b`), dilate 1 px, and keep the 2 fixed rows painted (`fixed: 'top'` for things that hang, `'bottom'` for things that stand). Copy the keyed pixels into a strip, then fill the hole row by row from the nearest unlifted pixel.
- The key also receives the material id. A lawn and its grass blades painted from one ramp can't be told apart by colour.
- A bottom-fixed strip must end exactly at the roots: lift one band per row of grass, or the blades slide off the ground.
- **Draw** each plate row with `dx = round(amp * u^1.3 * gu * (sin(t*sp + ph - u*1.6) + .35*sin(t*sp*2.3 + ph*2 - u*3)))`, where `u` runs 0 at the fixing to 1 at the free end. Use amp 3–7 plate px and sp .7–1.15.
- The `- u*1.6` phase lag sends a wave down the strand, so it hangs and swings instead of sliding sideways.

**Rain in three depths.**
- **Population:** 640 drops, `z = .5 + random^1.25`, so more drops are far than near. Speed is `rnd(1250,1850)*(.55 + .45z)` px/s and length `rnd(22,50)*(.55 + .5z)`. 15% of the drops beyond z .82 are fat: 620–880 px/s, 9–15 px long, drawn as 3 px rects.
- **Position:** `x = x0 + y*slant*(.7 + .3z) - cam*z`, wrapped to the screen.
- **Bands:**
  - far, z < .82: drawn before the stage, lands on the far water
  - mid, .82–1.12: lands on a catch line (roof, sill, lamp cap) if it is under one, otherwise on the near water
  - near, ≥ 1.12: lands on the floor in front, deeper z lower on screen
- **Stroking:** batch the strokes into one `Path2D` per band, with widths 1/2/3 and alphas .15/.17/.19 × (1 + 2·LG), in `lighter`, colour `170,200,255`. Drops inside a lamp's light go into a warm path, `255,205,150` at .22/.34/.5 by warmth. Rain that only shows where light is falls in its own colour is the single best detail in a night scene.

**Splashes.** About 55% of landings splash; fat drops always do.
- **Beads:** `vx ±90`, `vy -(90..230)`, gravity 900, life .22–.42 s, alpha `.85(1 - t/life)`, 2–3 px, `rgba(215,232,255)`.
- **Rings** only on water or in puddles: an ellipse with `rx = 4 + r*t` and `ry = .24*rx`, where `r = 22z` (`44z` for fat drops). Rings advance at speed 2.6 (1.5 for fat) and fade at alpha `.6(1-t)²`. A fat ring gets an inner ring at .55 radius once `t > .25`.
- **Puffs** on roofs: radius 18–34 growing by `(.5 + t)`, rising 10 px, alpha `.085(1-t)`.
- **Caps:** 460 beads, 180 rings, 36 puffs.

**Pours and leaks** (water off broken edges and spouts).
- **Surge:** `max(0, sin(t(.9 + .13i) + 2.1i) + .6 sin(2.3t + 1.3i) + .25 + .4 max(0, gust))`. The accumulator gains `rate*26*surge²*dt`; emit a drop while it is ≥ 1, subtracting `rnd(1.2,3.2)` each time; the sheet scales with `min(1, 1.4·surge)`.
- **The sheet:** a pour is a thin continuous sheet on the plate grid, 2 cells wide and see-through (face alpha `k(.14 + .2·slug)`, outer cell ×.55), leaving the lip sideways on a parabola (`1 + 3√u` cells) with brighter slugs sliding down at 420 px/s. It frays into drops at `sheet` (.8 of the fall off a broken channel, .22 for a spout high on a wall). Drops alone read as dotted lines; one opaque 1-cell line 250 rows long read as a scratch down the frame.
- **Drops:** shed from the sheet's lower part (`u` from .6 to 1.05 × `sheet`) at the sheet's own x and free-fall speed, `vx = dir·rnd(10,40) + slant·rnd(10,50)`, gravity 1500, width 3 for 30% (else 2), 25% "big". Length is `clamp(4 + vy*.018, 4, big ? 26 : 18)`.
- **Leaks:** a bead swells over the leak's period (2–3.3 s): size `2 + 2.6u`, alpha `.25 + .45u`, sagging `3u` px. It lets go at `t ≥ 1 + (x%7)*.02` and resets to `-rnd(0,.35)`, so no two leaks ever sync.

**Water and wet floors** (`references/water-light-lightning.md`).
- **Reflection:** copy the screen above the waterline. Write mirrored rows `i` from source row `sh - 6 - i*step`, each wobbling by `round(sin(.55i + 2.6t)(1 + .06i) + 1.5 sin(.21i - 1.1t))`, alpha `1 - .72 i/n`. Then **multiply the result by itself**, so dark stone drops out and only lamps, windows and lit sky reflect. Then `destination-in` the surface mask, and add it with `lighter`. Use step 4.2 for open water and about 6.6 for a floor (shorter, squatter reflections).
- **Masks:** water .45–1 with fbm streaks; floor: puddle 1, flagstone .5, coping .3.
- **Moon bars:** 18 bars of 3 px height, alpha `(.09 + .08 sin(t(.8 + .23(i%5)) + 2.4i)) × k`, sliding `8 sin(.4t + i)`.
- **Lamp streak:** only on wet surfaces (pass a test; on dry ground it reads as a ladder). Every second row under the lamp: `on = .5 + .5 sin(t(1.3 + .21(r%7)) + 1.7r)`; skip the row when `on < .3`. Width `6 + 26u + 10on`, wobble `sin(2.6t + .55r)(2 + 7u)`.
- **Glints:** 18, visible only when `sin(3.1t + 2.3i) > .72`.

**Light.**
- **Emissive layer:** keep it at W/4, black each frame, drawn in `lighter`. Glows drawn there bloom without touching the scene's colours.
- **Lamp beam:** 4 nested quads (`a*.05` to `a*.012`) plus 7 sub-shafts. Each sub-shaft slides (`u = (i + .5)/7 + .07 sin(.17t(1 + .31i) + 2.1i)`), changes width (`.035 + .05(.5 + .5 sin(.23t + 1.7i))`) and opens and closes (`k = (.5 + .5 sin(t(.42 + .13i) + 4.1i))²`). The breathing is in `k`.
- **Where a beam starts:** at the edge where the light leaves the occluder (a lens, a window sill, the lowest leaf row of a canopy gap), never inside it. `lighter` over the casting solid turns it into a lit disk.
- **Moon or sun shafts:** 6 quads with `a = (.03 + .022 sin(t(.35 + .09j) + 1.9j)) × (.15 + .85·moonVis) × (1 + 3LG)`, gradient top `.5a`, middle `1.1a`, bottom 0.
- **Baked light:** in the plate itself, as a dithered handover from the cool ramp to a warm ramp, matched in brightness at the threshold (`t*.6 + (w - .16)*.8`). Otherwise the pool reads as a sticker.
- **Candle:** a pixel flame stepped at 13 fps, 5 colours cut by heat thresholds .9/.68/.46/.28/.16, at least 3x6 cells. Glow flicker `.86 + .14 sin(7.3t) sin(13.1t + 1)`.
  - A candle in front of a bright window vanishes. Put something dark behind it (the starter paints a backlit chair back into the pane).
  - Then light that surface in pixel steps (`candleHalo`): plate cells within 2.6 cells of the flame at `#7a4426`, and a dithered ring out to 5.2 cells at `#4a2a1a`, only on materials that would catch it. A soft radial glow that small just greys out.
- **Gas lamp gutter:** chance .0035 per frame of dropping to .35, recovering by `1 - exp(-6dt)`.
- **Windows:** a few go dark on a stepped hash (`sin(floor(2t + p)*91.7 + p)`), never on a sine. Lights are switched, not dimmed.
- **Lantern:** a pendulum, `a = .09 sin(1.6t + .4) + .07 gust + kick`.

**Lightning.**
- **Timing:** a strike every `rnd(7,13)` s. `bl = 1`, then `bl -= 1.5dt`, and `LG = max(0, sin(9.5 bl))·bl + .25 bl`: a double flicker and then a fading glow, about .67 s in all.
- **What it lights** (the scene stays mostly silhouetted, which is what makes it look cinematic):
  - the sky fill `min(.5, .42LG)`
  - the backdrop's cool copy at `.2LG`
  - the rim maps: top edges that border open sky, at `.55LG` on the backdrop and `.5LG` on the stage
  - the stage's cool copy at `.12LG`
  - rain ×(1 + 2LG), shafts ×(1 + 3LG), water bars ×(1 + 2LG)
  - an aberration kick of +12 px at the corner (cap 16) decaying by `exp(-6dt)`, on the low-pass and bloom only (see **Post**)
- **The bolt:** one 1 px pixel channel (steps x ±8, y +4..11) with a 7-segment branch, at one depth: it leaves the underside of the lowest cloud over its x and runs down past the skyline (the sky mask cuts it), drawn in front of both decks while the cloud it leaves glows from inside (radial 46 px, `source-atop`, `.8LG`). Drawn between the decks, it hid behind the high clouds and crossed in front of the low ones, three pieces that never read as one bolt. Keep its bloom dots to sky pixels. Give the lightning its own random stream (`mulberry32(seed·977 + 40)`): one added leak shifted a shared stream and hid the bolt behind a tower.
- **Rims on tops only.** Lit sides on long straight walls draw a picture frame around your plate.

**Post: aberration never splits fine detail** (`references/post-and-verify.md`). Shifting the full-resolution red and blue channels breaks every line narrower than the shift (rain, mullions, a candle, a far lamp) into a red line and a cyan line, and the lightning kick makes it worst exactly in the still people judge. Split only the low-pass instead: `c.r += lod4(uv + off).r - lod4(uv).r` (and blue the other way) on a mipmapped scene, plus the bloom halos split twice as far. Keep the middle 30% of the frame clean and grow the offset as r² beyond it; 4 px at the corner at rest, +12 on lightning, cap 16. Rounding the shift to whole art pixels does not help: rain is drawn at screen resolution. Measured on the lightning peak: 199,732 fringed pixels (123,124 of them hairlines) before, 1,635 and none after.

**Particles and fog** (`references/particles-fog-foreground.md`).
- **Motes:** about 90 in total, drawn only where the light list says there is light (`warmAt > .05`, alpha `min(.9, 1.4w)`). Dust you can see everywhere is noise; dust that only appears in the lamp's cone is atmosphere.
- **Fireflies:** `x = cos(t·sp + p)·r + 12 sin(2.3t + p)`, `y = .45r sin(1.6t·sp + p)`, alpha `max(0, sin(1.4t + 3p))`, r 40–120, sp .3–.8.
- **Embers:** life 3–7 s, rising `18–70` px/s, swaying `22 sin(1.4t + w)`, alpha `sin(πu)(.55 + .45 sin(9t + 5w))`.
- **Specks:** 34 out-of-focus specks in front, alpha .16 (.1 for big ones).
- **Mist sheets:** 7 flattened radial blobs, width 620–1000, squash .1–.2, wrapping over `W + 1400`, swelling `.75 + .25 sin(.5t + k)`. Use three sheets: hugging the far waterline (.08), over the floor (.1) and across the bottom edge (.17). A sheet is taller than you think: keep its squash small or it hazes everything between.

**Foreground.**
- **Vines:** segments of 20 px. Angle `a = .1·gu·((i+1)/n)^1.2·(sin(.75t + ph - .28i) + .4 sin(1.9t + 2ph - .5i)) + .12 sin(1.7i + ph)`. Leaves are 7 cells long.
- **Chains:** upright link sprites, 24 px apart, alternating a face-on ring (7x11 cells, walls 2 cells thick) and an edge-on bar (2x11).
  - Use a dark body (`#1b2030`), a shadow on the down-right faces, and ONE rim colour on the up-left faces (`#62719c`, or warm near a lamp).
  - Keep chains short: 7–9 links from the top edge.
  - A long chain drawn as a thin bright outline reads at full frame as a crack or a lightning bolt.
  - Angle `a = 2.2·A·gu·((i+1)/n)^.8·(sin(wt + ph - .16i) + .3 sin(2.6wt + ph - .3i))`, with A .042–.05 and w .66–.8. The tip sheds a drop every 1.8–2.5 s.
- **Reeds:** each blade bends by `k = (.5 sin(1.9t + p + 1.3b) + .7 gust)·.09`, offset `k·j²·S/2`.
- Foreground silhouettes are invisible against a night sky unless they have one rim colour. Take it from the nearest light (warm) or the moon (cool).

## Moods: an alive table per scene

Keep one preset object per scene, so a new stage is a table edit and not new code. A good set of keys, adapted from a shipped game:

| key | what it drives | night rain | dusk forest | cold cave |
|---|---|---|---|---|
| `wet` | floor reflection alpha | .45 | .17 | .24 |
| `vines`, `fg`, `tufts` | counts of hanging strands, front objects, grass tufts | 9, 10, 12 | 16, 12, 22 | 9, 10, 12 |
| `drips` | leak sites | 8 | 0 | 4 |
| `ember` | embers per frame | 0 | 0 | .22 |
| `pollen`, `flies` | pollen rate, firefly count | 0, 0 | .5–.6, 5–12 | 0, 0 |
| `fog`, `fogA` | fog colour (0–1 rgb), strength | [.5,.62,.95], .5 | [1,.84,.8], .62 | [.5,.62,.95], .5 |
| `rumble` | ceiling shakes with grit every 11–24 s | 0 | 0 | 1 |
| `lamps`, `chains` | swinging lamps, hanging chains | 3, 2 | 0, 0 | 2, 4 |

Example scenes:
- **Snow:** the rain code with `v 40–90`, sway, and no rings.
- **Falling petals:** pollen with rotation stepped to 4 frames.
- **Ash or embers:** reverse gravity.
- **Heat haze or underwater:** belong in the shader chain (`pixel-game-shaders`).

## Cheap vs premium

Looks cheap:
- One effect at full strength everywhere: uniform rain, uniform fog, dust in the dark
- Anything that loops visibly; a single sine; motions in sync
- Rain in one depth layer, drawn over everything including the near walls
- Splashes in mid-air, or rings on dry stone
- Reflections that copy dark stone, so the water or floor looks lifted and flat
- Mist sheets so tall they haze the whole middle of the frame
- Light pools as hard round stickers, or a dithered checkerboard across a whole wall
- Lightning that turns the painting to flat daylight, or outlines the plate's rectangle in neon
- Pixel sprites rotated or scaled smoothly; mixed pixel sizes
- Foreground silhouettes that vanish (no rim) or dominate (bright, opaque, in the centre); thin bright chains that read as glitch lines
- Clouds as a stretched, dithered noise field (scanline bands); an opening that shows only a darker cloud (reads as a hole)
- A small flame in front of a bright window, with nothing dark behind it
- Aberration that splits fine detail: red/cyan hairlines on every rain streak, window mullion, candle and 1–2 px lamp in the lightning still. A plain RGB shift of the full-resolution scene does it; shines and lens-flare sweeps
- A ruin cut as a tidy stepped U with square blocks and clean rectangular holes: it reads as built, not broken
- Long 1-cell bright lines in the sky (a lit cloud underside, a thin pour): at full frame they read as scratches; lit arcs inside every puff (fish scales); a bolt broken into pieces by clouds at two depths
- UI chrome over the scene: no HUD decoration, at most one small collapsible panel top-right, text ≥ 11 px

Looks premium:
- Every motion fixed to something in the painting, with its own clock and its own depth
- Far rain hidden by near buildings; rain catching the lamp only inside its light
- Water that reflects only lit things, broken into wobbling rows, plus slow broken bars
- Clouds crossing the moon, and the shafts and the water answering it
- Lightning that backlights the architecture: bright sky, dark silhouettes, rims on the tops, the water reflecting the arches
- Light you only notice in motes, wet floors and rain inside a beam
- A camera that breathes even when nobody touches it
- A ruin with an asymmetric jagged break, a half arch snapping off in mid-air, rubble below and weeds in the cracks
- Quiet defaults: aberration 4 px at the corner at rest (+12 on lightning, cap 16) on the low-pass and bloom only, clean in the middle 30%; grain .03; bloom .55 above a .9 threshold; event kicks decay in under a second

## Files in this skill

- `assets/starter.html`: the complete living plate. Single file, no network; `__step(n)`, `__strike()`, `__info()`, `__on` (layer toggles), `?seed=`, `?ui=0`, `?paused`. About 1.5–2 ms per frame on an M-class Mac.
- `references/plates-masks-and-sway.md`: painting or loading plates, ramps and dithering, material ids vs colour keys, sky masks, cloud strips (pixel and painterly), lifting sway strips, rim maps, flash copies, the debug view. **Read it when** you bring your own art or need a new kind of mask.
- `references/weather.md`: rain in depth, landing rules, catch lines, warm-lit rain, splashes, rings, puffs, pours, leaks, drips from chains, and snow, ash and petal variants. **Read it when** adding any falling particle that lands.
- `references/water-light-lightning.md`: reflections, bars, streaks, glints, standing water, the emissive layer, beams, shafts, baked light, candles and pixel flames, lamp, torch and window flicker, the lantern pendulum, lightning end to end. **Read it when** adding anything that shines or reflects.
- `references/particles-fog-foreground.md`: motes, fireflies, pollen, petals, embers, specks, rumble grit, mist sheets, foreground vines, chains, reeds and blades, and the alive-table pattern with presets. **Read it when** adding ambient life or a new scene preset.
- `references/post-and-verify.md`: the minimal WebGL2 post (bright pass, separable blur, final composite) with a 2D fallback, the headless capture harness, what to judge and the perf budget. **Read it when** finishing and before reporting.

## Borders

- The game around the background (fixed-step loop, camera follow and shake, the general particle system, actors, HUD, level data) belongs to the `pixel-game` skill.
- The full post chain (shockwave rings, lens bends, heat haze, light-map multiply, Bayer-dithered pixel fog, flashes) belongs to the `pixel-game-shaders` skill.
- This skill stops at the minimal post, and at the point where a background effect would need a shader.
