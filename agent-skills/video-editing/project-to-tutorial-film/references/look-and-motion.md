# 5 · Look, layout and motion

The stage is 1920 × 1080, rendered at 2× (3840 × 2160), 60 fps. Values are stage pixels. The kit does most of this; use the same numbers in anything you draw by hand.

## Type

| Role | Face, weight, size / line | Tracking |
|---|---|---|
| Title, small line over big line | display 300, 58 / 1.06 over display 640, 168 / 1.02 (small 46 + 112, large 68 + 216) | −.012em, −.045em |
| Prompt in the bar | sans 430, 38 / 1.28, two lines at most | −.018em |
| Chip | sans 400, 34 / 1.2, numbers in the accent | −.018em |
| Eyebrow, labels, file names | mono 400, 24 to 30 | .04em |
| Numbers | display 250, 168, figures that share one width | −.055em |
| Code | mono 400, 27 / 41 | 0 |

- Two families, one accent for what matters, one for labels. The key word of a title takes the accent.
- Nothing under 24 px on the film's own layers, 28 for anything that must be read on a phone. Text inside a copied app may be small only while nobody is asked to read it; zoom in when they are.
- Write digits on screen ("3 days", "8 out of 10"). Voice spellings ("M C P") never reach the screen.
- Titles sit on a plane in perspective (1500 px) and rest about 9° off the lens, so they belong to a place. Never more than one title on screen.
- Type-only scenes stay under 3 % of the film. A title sits over the work, darkened, or beside it.

## Glass and windows

**One glass** for every chip, label, caption, prompt bar, tag and bubble: the class `tglass` (or a kit part that already wears it). It is one real card of the Saltmere page, copied value for value into `engine/looks/glass.css`:

| Part | Value |
|---|---|
| Fill | a light from the upper left (`#ffffff17` → `#ffffff05` → `#ffffff0a` at 155°) over the tint at 42 % |
| Behind it | 8 px of blur, 125 % saturation, and a lens (`#tg-absorb`) that darkens only what is bright, so white words stay readable over anything |
| Rim | one device pixel, pale silver-blue, brightest at 111° and 291°, about 60 % as strong elsewhere. It does not turn |
| Light inside | one device pixel at the top edge, half as much at the foot |
| Shadow | `0 8px 13px` at 7 %, `0 22px 42px −18px` at 31 % |
| Corner | 27 px, or fully round for a pill |

**One window** for pages, apps, editors and folders: corner 27, a 52 px see-through title bar (26 px of blur) with three lights and the address in a pill, the same rim, a long soft shadow. Whole: 1624 × 966 at (148, 57), so its body is exactly 16:9 and a 4K page is never cropped. A window that fills the frame for an app: 1804 × 994 at (58, 43). Nested corners: inner radius = outer radius − the gap.

## The parts that make it Saltmere

They are whole modules from the film, in `engine/looks/`. The kit uses them; use them in your own scenes too.

| Part | What it does | Call |
|---|---|---|
| Particle typing | each letter gathers out of 14 fine points, up to 18 letters a second, with a soft caret | `L.typeFx(el, t, { text, at, end })` |
| Rolling numbers | each digit rolls up from 3 below in 0.45 s, 40 ms apart, 6 px of blur clearing | `L.tickHTML('250', ' prompts')`, `L.tick(el, t, 'the phrase')` |
| The dot scan | a made picture first forms in small dots (5.5 px apart), then a slanted edge of light crosses it in 0.7 s and it is there, sharp | `L.scanReveal(tile, t, { … })` |
| The lens | the window turns 8 to 14° and comes closer, and only the part being talked about stays in focus | `L.lens(plane, t, { beats: [{ in, out, at }] })` |
| 3D objects | a calendar, a spool, a tally counter, an hourglass, a file, live in a glass disc, acting out the number | `L.icon3d('calendar', { el })` |
| The agent | the Claude desktop app and the Codex window, drawn to the pixel | `CCApp`, `CX`, or `K.agent` |

## Layout

- **5 % clear on every side** of every window, card and picture (96 px left and right, 54 px top and bottom), or exactly edge to edge. Edge to edge is for film-like pictures: the game, a render, footage, the person.
- **Text keeps 144 px from the sides and 108 px from top and bottom.**
- Text goes beside or under a picture, never across it. On a full-frame picture it sits on glass in a quiet part, lower left first.
- At most two panes, each whole, each big enough to read. Better one well framed.
- If more than half the frame is empty window, go closer.
- No word, heading or card cut by an edge, at the start or at the end of a slow push. Choose framings whose edges fall in gaps.
- Bright pages go in a window over the dark stage. Nothing over about 60 % mean brightness for more than a second.
- Fill the frame with the subject: median brightness of a dark film should not drop under about 25 of 255, or a phone shows black.
- The same look at most three times in the whole film. Change the crop, the object or the kind of scene.
- The lower right 320 × 320 is the person's. When they are on, keep it empty: `cam: 'beside'` moves the window, never the box.

## Motion

| Move | Values | Easing |
|---|---|---|
| Words of a heading | 0.52 s each, 44 ms apart, .36em up, 5 px blur to 0, in reading order | `cubic-bezier(.2,.72,.22,1)` |
| Title plane | 0.85 s from 52° and 720 px deep, then 5 px a second closer | quartic out |
| Window or card landing | 0.8 to 1.1 s, 60 px up, 160 to 300 px back | exponential out |
| Chip, label, box in / out | 0.45 s, 18 px, 0.96 → 1 / 0.35 s | exponential out |
| Camera on a window | 0.9 to 1.1 s; travelling over a board 0.8 to 1.6 s | minimum jerk, zoom on a log scale |
| Typed letters | 17 a second, never over 18; whole for at least 1.25 s | |
| Number rolling in | 0.45 s a digit, 40 ms apart, starts 0.3 s before its word | cubic out |
| Picture arriving by a scan | 0.7 to 0.9 s; picking one 0.4 s, others to 40 % | |
| Slow push on anything held | 0.3 % a second (pages), 0.15 to 0.6 % (windows), up to 0.8 % (stills). Already at its own pixels? Slide it 0.4 % or pull back | linear |

Rules that came from mistakes:

- **Everything is a function of `t`.** No timers, no CSS transitions, no `Math.random`. Any frame can be drawn alone.
- **One move at a time, one direction, finished 0.3 s before the cut.**
- **Scale and position are never rounded** (five or six decimals), or a slow zoom moves in steps.
- **Text inside a zoom is painted once, large, and only moved** (`F.zoom`). Scaling live text makes its lines jump a pixel at random frames. Do not put a second moving layer inside it, and do not do this to pictures: they go soft.
- A blur, mask or filter that changes every frame is captured a frame late. Keep the filter fixed and change its opacity or its `clip-path`.
- Entrances start at 92 to 97 % size, never from zero. Exits are shorter than entrances.

## Joins

Cut on a word, on the frame grid. That is nine joins in ten. What makes a film feel smooth is something carried across the cut: the same window, the same clip at the same second, the same prompt bar, the same composition.

| Join | Values |
|---|---|
| Hard cut | on the first word of the new line; always, when both framings contain the same text |
| Dissolve between clips | 0.22 s, its middle in the silence before the word |
| New page in the same window | 0.3 s, the old one painted at full strength underneath |
| Full page ↔ its own window | 0.95 s, one element (`K.hook`) |
| A tile grows to the full frame and is the next scene | 0.4 to 0.9 s, landing 0.25 s before the cut |
| Match cut | concept picture → the live thing in the same crop |
| Into a screen in a room | the last frame fills the frame exactly, then cut (`K.desk` with `into`) |
| Before ↔ after | wipe, 0.4 to 1.1 s, on the word |
| Soft exit | only where the subject changes: 0.3 s fade, 16 px, 9 px blur. Never to an empty background |

No whips, glitches, zoom punches or flashes.

## Highlights and pointers

One rule for the whole film (`F.ring`, `o.marks`): a line 2.5 px wide, an even 8 px gap round the target, its corner radius + 8, drawn inside the thing it marks so it moves with it. Never a filled band, never across letters, never cut by an edge, one at a time. A pin (dot, hairline, chip) names a detail without covering it.

A pointer appears only when the scene is about the click: a plain arrow at its natural size, arriving on the word, a ring for 0.3 s.
