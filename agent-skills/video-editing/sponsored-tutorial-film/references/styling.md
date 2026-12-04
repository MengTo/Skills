# The look and the composition

Scene ids are from the film's draft 7 (`scenes.md` has every one). "Judges" means the blind judges of `judging.md`.

## 1. Tokens (`film/look.css`)

The last film's roles with the app's own palette, from the layout frames.

| Role | Value |
|---|---|
| Page and plates | `#0d0c0b` (bg), `#141311` (bg2), `#1b1917` (bg3), `#0f0e0d` (stage) |
| Text | `#eeeae3` (primary), `#b9b3a9` (secondary, eyebrows and labels), `#908a80` (quiet) |
| Lines | `rgb(236 228 214 / 9%)` and `/ 18%` |
| The one highlighted word | lantern amber `#f2b766` (his "Allow amber", 27 Nov). Focus `#f6c98a`, cream `#f4dcb7` |
| Fonts | Geist and Geist Mono (bundled, so the pod renders the same glyphs). SF Pro inside the Claude Code copy |
| Glass | radius 27 px, blur 8 px, fill `linear-gradient(155deg, #ffffff17, #ffffff05 55%, #ffffff0a)` over `rgb(27 25 23 / 42%)`, inset highlights, a one-pixel conic rim whose glint turns slowly with the clock |
| Window shell | 58 px from the sides, 43 px from top and bottom (1804 × 994 on the stage), radius 27, title bar 52 px frosted (blur 26), a deep soft shadow |
| World behind | a radial gradient of the three darks plus a vignette. Under it at most a very dark, heavily blurred, desaturated picture of the house |
| Source line | for someone else's public material: Geist Mono 15 px, `#b9b3a9` on `rgba(14,13,12,.62)`, radius 6. Never red, never "STAND-IN". Raised to 28 px off the pictures in round 4 |

**Colour rules.**

- **Warm near-black plates. Never purple, violet, indigo or saturated navy**, not as a plate, a gradient or a blurred
  copy of the app's own navy. His note on draft 3: "change the purple bg … to dark color or black. doesn't look good."
- **One accent, from the product.** Amber is the app's own colour. **Orange belongs to Claude Code**: it appears
  where Claude Code is on screen (its tool dots) and is not used for accent words otherwise. In a film about another
  product, the accent is that product's colour, or off-white.
- **No red anywhere.** The film has none, which is why `strays.mjs` can treat red pixels as a render glitch.

## 2. Type

- **28 px or larger at 1080p** (56 px at 4K) for everything the viewer must read. `probe.mjs` flags SMALL. Small UI
  inside a real capture is the exception, but then **frame closer** on the part being named. Judges docked every scene
  where UI read at 10 to 20 px (d-c2b, d-gh1, d-gh3, h-pr1, j-b7).
- **Labels, not running captions.** His note on draft 9 at 6:39: "we don't need captions for everything i say
  right?" Never a caption that repeats his sentence. A label is 1 to 4 words that name what is on screen (a site under
  its picture, a term on its word, the skill a box shows, the scene's name as he says it): Geist, white on glass, never
  across a picture. Fix round 6 took the running captions out of every chapter. A scene where nothing on screen needs a
  name has no label.
- Titles and key phrases arrive **word by word on the voice's own words**: each word rises 14 to 20 px out of a soft
  blur over about 0.35 s. Numbers tick. One sentence of moving type at a time, at most.
- **Words appear strictly in reading order, each on its spoken word.** A word's time is the later of its own anchor
  and the previous word's time. Highlighted words land on their word too, not held back to land last (that was the
  first bug: 8 lines in chapters a–e). Prove it with a scan over the whole film. Round 4 took chapters i–l from 275
  out-of-order frame-units to 0.
- No flashing lines: e-hm6c had 709 frame reversals from "chase lights" on a list. Removed.

## 3. Glass labels and growing bubbles

- A bubble is a real box that **grows to its real width as words arrive, with its whole outline on every frame**.
  Never a fixed box masked open, never a clipped right rim. His note: "no masking on the outline".
- **The glass leads its words.** Measure each word in the bubble's own px and grow the glass over a word before the
  word fades in. His draft 7 note on d-t3 ("Issue with text animation here in the bubble") led to a film-wide check of
  every growing bubble at 0.1 s steps: 113 of 415 had glass growing slower than its words faded in, so a faint word sat
  past the rim for 0.1 to 0.5 s, in all three kits. After the fix every bubble keeps 14 px or more between its words
  and its rim on every frame.
- A bubble shows nothing before its first word. An empty glass card for even a few frames reads as a flash (d-d3 at
  341.65, a-h3's card before its line).
- Bubbles exit whole. d-c6's bubble left half off the bottom edge.
- Chips have padding on both sides. d-t3's "step 1 done" chip had none on the right, and the text animation broke
  at the bubble's edge.

## 4. The step rail, chapter pills, step cards

- **The step rail sits top right on every frame from step one** (chapter d) to the end: five numbered stops, done
  ones dim, the current one lit with its name ("05 The repo and the team"). He picked layout "A" (27 Nov). None in
  chapters a–c. No stop is lit in "How do I run it?" (steps 1 to 3 are done) or at the close (all five done). None over
  his full-frame camera.
- The rail's number rolls to the next step on the step word (e-t4: step card, rail ticks to 03, the app window zooms
  in).
- **Nothing over pictures**: the rail, chapter pill, step chip, callouts and prompt bars never sit on a window's
  toolbar, a capture's UI, a picture or another label. In window scenes the rail sits clear of the capture's corner.
  d-gh3's chapter chip collided with the window. Fix it by moving the window, not by shrinking the rail.
- **Step cards** (01 to 05) carry real content: his models, real concept pictures, the platforms path (Swift +
  WebKit), the ways in to a device with pyatv lit, GitHub's benefits over the real repo pages. A card is never a
  label alone.
- A "step N done" card at each chapter end, then the transition line and the next chapter's opening move.

## 5. Logo pills

- The first time a tool is named, its **real logo arrives with the word**: a small glass chip (logo + name) rising in,
  or the logo on a glass tile beside the thing it made. Logos come from `film/logos/` (Simple Icons, official files).
  Never redraw, recolour beyond one-colour-to-text-colour, stretch or crop one. If one is missing, use the name in
  type and report it. The film added Unreal Engine and Unity from Simple Icons for e-hm1c.
- **Centred vertically, smaller than the text's cap height plus a little, with room around it.** His note on d-c2m's
  model pills: "The logo here is misaligned and too, too big. It needs to be centered vertically and also a bit smaller
  so that there's enough spacing around it. And the text."
- **The standard**, one for every kit since that note: the logo 0.86 em, about 1.2× the words' cap height (they were
  1.5 to 2.6×), centred on the words within 1 px, 0.4 em before them, sitting in the pill's round end. A pill of words
  only has even ends. A thin-stroke logo (three.js) may go to 1.25 em, never touching the rim. Logos are flex items,
  never inline pictures sitting on the baseline.
- **Credit each picture to the tool that made it.** Round 6: model chips named GPT Image and Nano Banana over pictures
  he said were Seedream (d-c2m).
- A big plain logo tile is not proof (e-dl2's Claude Code tile). A logo rides with the thing it names.

## 6. Highlights, click rings and callouts

An amber frame marks **exactly the thing being named**, on its word. His notes: on draft 7, "find all of them and fix
the ones that are misaligned or clipped" (d-c2c's frame ran past its window's left edge; chapter e framed the TV when
the voice meant the AC card's wind-direction controls; f-ui1's box clipped "B" and "s."). On draft 9: "come on, please
review all highlights and do them properly!!", "make every highlight an even, equal gap on all four sides … one gap
value everywhere", "be consistent with spacing" (0:41); the search field's outline larger than the field and off it
(6:22); the ring below and left of Plugins with the pointer over it (6:19).

**The rule, in every kit and chapter:**

| What | Value | Why |
|---|---|---|
| Gap | one even 8 px at 1080p on all four sides, between the line's inner edge and the target's own box | an uneven or larger frame reads as misplaced |
| Line | 2.5 px of lantern amber, drawn as an **inset box-shadow** on a box 8 + 2.5 px outside the target | Chromium floors a border's or outline's width to whole device pixels: a 2.5 px border drew 2.0 px at device scale 2. A shadow is not snapped |
| Corners | the target's own radius + 8 | the frame and its target share a centre of curve |
| Where it lives | inside the target's own transformed parent, its gap and line sized from that parent's scale on screen | drawn on the stage, frames slid off their words as a window turned, swayed or pushed (up to 45 px) |
| Clipping | never. A frame is pulled inside what can be seen of its picture and every window that clips it (`ADN.inView`) | half-frames at a window's edge |
| Text | never on text: no other word under the line | a line through "·" or a quote mark next door |
| In and out | fades in over 0.25 to 0.3 s (from 2 % larger at most), out over 0.25 s | |
| Click ring | on the pointer's tip, only while it clicks, about 0.3 s | a ring left on screen reads as a second highlight |

**Finding the target's box.**

- HTML targets: the element's own box (`CCApp.rectOf`, `BCApp.rect`, `K.textRect` through a DOM Range, giving the
  outline the room between the letters either side).
- **A word mid-line in a capture: frame its whole line, or the whole row.** 8 px from a word in the middle of a line
  lands on the next word.
- **A line inside a paragraph: its box includes the descenders.**
- **An icon or avatar beside the words: take it inside the frame, or keep 8 px clear of it.** Frames that started
  halfway across a GitHub folder icon (f-ma1b) and a repo owner's avatar (f-ui1) both happened.
- **A box in a picture is measured on the capture itself**, in source px: Apple Vision's text lines (`tools/textbox`)
  or `magick … -trim` on the region. Then it is **placed through the picture's real fit**. A window wider than 16:9
  showing an `object-fit: contain` picture letterboxes it, so a box placed by the window's width alone sat 14 px low
  (h-rd6, the volume bar).
- A thing the app already outlines (its own selection ring) gets no second frame: chapter e's AC unit, garage door and
  robot are left to the app's outline.
- A rule beside a list stands 28 px clear of the text and moves with the list (d-c3b: "The line, the vertical line is
  too close to the text"). The same room for code panels, git logs and lit terminal lines (they were 20 to 21 px).

**Checking.** `tools/highlights.mjs` measures every highlight in the film against this rule and exits 0 only when all
pass (`checks-and-render.md` §2). Then look at its 4K crops **at 1080p scale, never on contact sheets**: each tile of a
sheet is scaled differently, which makes 8 px look tight, and that misled one review.

**Pointers and callouts.**

- A pointer moves to the control and clicks with a ring on the word. The value it changes changes (a slider moves,
  a light brightens through a cross-fade to the next real capture). a-h2's volume bar was redrawn from 59 to 38 over
  the real capture, because the record says it was set to 38.
- **Draw only states that exist** in the real product or a real capture.

## 7. The Claude Code window

- **The whole window, with real prompts in context.** After his note at 0:27 of draft 7, every Claude Code scene shows
  the whole window, earlier messages above, never a lone composer in an empty card. a-h2c types his real 14 Oct robot
  note.
- **The result beside it.** Every step's hands-on segment puts the Claude Code window on one side and the result on
  the other: the browser pane with the 3D page (d-gh1), the Mac app window (f-ma3, with his three real notes on feel),
  the real test run (f-ma3b: 16/16 web checks, 35/35 lights), GitHub (d-gh2: the real first commit `623da82`).
- **Typed at his pace**: each word appears as he says it (`K.typedV`, `ADN.typeWords`, `BK.typedVoice`), then the send.
  The composer never prints sent text over its placeholder and never cuts a wrapped line (a cc-app.js fix in pre 2).
- **Never empty.** An empty composer held for 2.9 s scored 5 (f-ma3). The thread shows its earlier turns, the result
  pane is full, and the camera pushes on what is being typed.
- **Model names** as he used them: Fable 5.2 at medium as the coordinator, Opus 5.5 at extra high for helpers. The
  model menu follows each model on its word (g-r1).

## 8. Retina only

- **Nothing drawn above 1.05× its own pixels at 4K.** `tools/sharp.mjs` measures drawn 4K pixels ÷ source pixels for
  every picture, clip frame and capture. Draft 3 had 52 of 76 sources enlarged. Draft 7: 0 of 141.
- How to get there, in order: **use the sharper source** (re-record at 4K, recapture at 2× or 200 % zoom); **frame it
  smaller** (a 3374 px capture up to 1687 px wide on the 1920 stage; the sponsor's 820 to 1700 px public pictures at
  half width in a small window, with the fact carried large in type beside it); never zoom a crop past 1.0×; point at
  a detail with a callout at native size instead of enlarging it.
- **Every UI at 4K.** His note on draft 9 at 0:28: "ui should be in 4k". Capture UI at 2 to 4× device scale (GitHub at
  200 % zoom for its small text). UI drawn in HTML (the Claude Code window, the sponsor's product) is painted once at a
  fixed scale at or above the render's, then only moved and scaled as one layer.
- App clips at 3840 × 2160 60 fps with every frame converged, or the foliage and shadows shimmer ("the trees are
  jittering!").
- Pushes on clips are capped: 0.3 % a second from the cut, to 1.04× at most.

## 9. Composition rules

- **Demo, not presentation.** At least 25 % real UI full frame. A prompt, number or list is a strip over a running
  demo, never alone on a plate. c-more (22 s of a flat text list) scored 6. d-c2 (a text column over a blurred smear)
  scored 7.
- **Say it, show it, on the word.** The thing the voice names is on screen and doing what the words say, within
  about 0.15 s. Never a contradicting state ("Connected" on "doesn't answer"). a-h2 lost points because "that's the
  speaker" never showed the speaker. h-rd5's "its card says so" never showed the card change.
- **No half-empty frames.** If more than half the frame is empty window or plate, reframe: land the second element
  with the first, frame tighter, or fill the side with proof. d-c2m held the fal and Flora windows for 6 s with the
  lower 55 % empty and scored 5 to 6.
- **No holds over 1 s.** Something moves that serves the sentence: a push on the thing named, the next beat brought
  earlier, a cutaway. `freeze.mjs` found 17 holds in draft 4 where the converged 4K takes sat perfectly still between
  taps.
- **Text never sits across a picture.** A caption goes above, below or beside it. Captures and clips are `[data-pic]`.
- **Pictures are shown whole**, never cropped mid-content, unless they fill the frame exactly.
- **Try-it lists carry proof**: each row has a small real thumbnail of the shot that showed it, landing with the row
  (k-d10: "Five-step recap, each step with its media, typed on the word", 8).
- **Repeats**: a shot used three to five times gets a different angle, clip or framing on later uses.
- **Windows land solid** (no see-through dissolves of a whole window), in perspective, with a real shadow, and hand
  over to the next scene through something shared: the same window, the same picture pushed further, a match on
  position. 0.3 to 0.5 s. Never a dip to black, never a cut between two dark plates.
- **Every scene draws its own backdrop from its first frame.** The shared world arrived a few frames late at cuts, and
  Chromium painted an SVG backdrop filter red on a glass card's first frame (round 2 fix).
- **Zooms are smooth**: eased, continuous scale and position, checked frame by frame at 60 fps. A full-frame entry
  push gated on a blur threshold snapped 3 % between the first two frames of 28 scenes (found by `strays.mjs`). The
  rules that keep every frame steady are in `engine.md` §3.
- **Changes between states cross-fade.** A light stepped through its stops in four one-frame jumps within 0.9 s and
  read as flicker (e-hm6i). Now the marker travels 0.35 s between stops while the app's own next picture cross-fades in.
- **Labels say what the picture is.** Round 6 docked a target labelled "screenshot · round 1" while he said "that's the
  target", shown after the screenshot instead of before it (e-dl1), and the sponsor's demo repo read as his (e-t4).
  Name each picture by what it is, in the order he says them.
- **Real text as the file shows it.** A JSON card printed with each value and comma on its own line read as fake
  (e-hm6d). Cut a real file to the lines that matter, never reflow it.
- **A request typed is not a result.** When he asks for something (a trailer, a post) and the record has no result,
  show the request beside real material, and nothing as made.
- **The sponsor's product drawn in HTML** carries a quiet credit line under it: "<Product>, drawn in HTML from its real
  screens" (`engine.md` §6).

## 10. The camera bubble

- Square, bottom right, inside the safe area, the same size and place in every chapter. **Fill aspect.** His words:
  "don't zoom on the camera corner. just use fill aspect".
- On for about 10 % of the film (12 lines): the intro and close, and key places (H1, H4, SP1, ME, C6, HM9, MA6, RD6,
  G1, V1, V6, E1). A line with no clip draws no box.
- Keep its corner free of text and logos while it plays. Nothing over his face, no filter, blend or backdrop on it.
- A picture may sit beside the box, never over it. i-g1 (the real camera, the desk room with the app on the display,
  captions on the word) was the only scene a judge scored 9.

## 11. Blender shots as b-roll

- Warm, lamp-lit evening look for the film ("use a diff lighting that fits [the app]", "warmer tones"). Real animated camera
  moves at 4K60, never stills with a 2D push ("all should be animated blender scenes").
- 1.5 to 4 s cutaways on the sentence they illustrate, or the moving layer behind glass. One continuous move can carry
  across two scenes (i-g4 to i-g4b, k-v5 to k-d10, l-f1b to l-f2).
- Never proof of a claim. When the voice says "this is a pull request", the real pull request is on screen, not the
  house.

## 12. Good scenes to copy (round-5 scores)

| Scene | What makes it work | Score |
|---|---|---|
| a-h1 | The live app full frame from frame 1, a lamp tapped, sunset across the house | 8 / 8 |
| a-h2b | A push on the desk render with logo chips landing on their words | 8 / 8 |
| c-map5 | Outlines walk "Private", "Pull requests" and "main" on the real repo as he says them | 8 / 7 |
| d-c1 | Four moods of one room, each lit on its word | 8 / 8 |
| d-c2c | A real output grid, each picture highlighted on its word | 8 / 7 |
| d-t3 | The roof lifts off the house for the "step 1 done" turn | 8 / 8 |
| e-hm6i | A five-stop time-of-day slider, the house relighting at each stop | 8 / 7 |
| e-hm9b | A real before-and-after wipe, 13 Oct to 14 Oct | 8 / 7 |
| h-rd2 | The real network JSON with "HomePod Mini" ringed, then its 3D label | 8 / 8 |
| i-g1 | The real camera over the desk room with the app on the display, captions on the word | 9 / 8 |
| i-g3 | A test grid filling to 106, then the gate into main | 8 / 8 |
| k-d10 | The five-step recap, each step with its media, typed on the word | 8 / 6 |
| l-f2 | Three try-it cards typed on the word | 8 / 8 |

Round 6 (draft 9): a-h1b, a-h2b, d-c1 and d-t3 got a 9 from one judge (8 from the other).

## 13. Mistakes the judges and Meng caught (and the fix)

| Mistake | Where | Fix |
|---|---|---|
| A chip clipped to "Screensl" in the composer | d-c2b | measure the chip's real width; never a fixed box |
| A sliver of a help page with 8 px text | d-gh3 | frame on the sentence that matters, at its own pixels |
| A narrow second window squeezed at the frame edge | e-hm1b | one window at a time unless it's a deliberate pair |
| Two chat states printed over each other | e-hm5 | one state per frame; type into a cleared field |
| A message from another thread in a capture | e-hm2c | crop, or recapture clean |
| A made-up pull request card beside a real, unrelated diff | k-v2 | removed; real capture or labelled diagram only |
| A "the Movie scene, shown until Dinner exists" footnote under the payoff | j-b3, k-v4 | removed; say what's missing to him instead |
| A plain first prompt that could not have made what is on screen | d-c4 | his real first prompt of 13 Oct in the whole window, each line he names outlined on his word, what it made that day beside it (v8) |
| A "Mac app" idea next to a browser result | d-gh1 | Mac and web shown as the file writes that made them, the browser opening on the one web page both use (v8) |
| Highlight on the TV instead of the AC controls | chapter e | point at the control the voice names, inside its card |
| Synthetic-sounding effects | d-gh1 | the earshot skill's rules: 32 real sounds, the rest silent (`sound.md`) |
| A frame that slid off its words as the window swayed | K's browser pages | draw it inside the target's own transformed parent |
| A 2.5 px border that drew 2.0 px | every K frame | an inset box-shadow |
| A frame 14 px low on a picture | h-rd6 | place it through the picture's `object-fit: contain` fit |
| The search field's outline larger than the field | d-gh1 (6:22) | the element's own box, an even 8 px |
| A click ring below and left of the word | d-gh1 (6:19) | the ring on the pointer's tip, 0.3 s |
| The Claude Code thread and its lit frames showing after a cut | h-rd2 | a hidden window hides every descendant (`engine.md` §3) |
| Running captions of his sentences | every chapter | labels of 1 to 4 words |
| A dark notch cut into a pane's corner in every pushed shot | chapter e's chat-and-preview shots | the fade over the thread ends at the pane's edge, every frame |
| A rail label half typed for 2 s; a navy plate | g-t6 | labels land whole; warm near-black |
| The sponsor's product never shown working | j, k (round 6: 3 to 5) | the real session on his account, then the product drawn from its screens |
