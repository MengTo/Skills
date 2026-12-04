# Blind judging and fix rounds

Two judges per part give two independent reads. The rubric makes a scene's weakest point its score. The fix round
gives each defect an owner. Eight rounds took the film from 5.1 to about 7 and found what held it below 9: missing real
material. Use `workflow-score-to-target` for the general method. This page is how it ran on this film.

## 1. The rubric (`film/judge/RUBRIC.md`)

Each scene out of 10. **The scene's score is its lowest item.**

1. **Motion with meaning**: in every second something moves that helps the sentence (a pointer, a value changing, a
   line drawing, a push on the thing named). Eased, never linear. Nothing pops in. No hold over 1.2 s.
2. **On the word**: each beat lands on its phrase within about 0.15 s. The viewer can tell which word a thing answers.
3. **Depth and craft**: layers in perspective, parallax, soft light and shadow, glass over the world. A window lands,
   a card has thickness, a picture is pushed, not parked.
4. **Proof over words**: the real app, real captures, real files and real logos carry the scene. Text is a short
   label for what is shown. When a tool is named, its real logo is on screen.
5. **Readable**: one idea at a time, type 28 px or larger at 1080p, nothing across a picture, safe area kept.
6. **Finish**: no placeholder look, no half-empty frame, chips, strips and rail consistent with the other chapters.

Anchors: 10 a studio's finished broadcast work; **9 finished, nothing a careful viewer would want changed**; 8 good,
one visible weakness; 7 fine but plainly unfinished in one way; 6 several weaknesses; 5 or less looks like a draft.

## 2. The method

- **Six judges, two per part**, each a fresh agent (Opus 5.5 at extra high effort) that has seen nothing of the
  production. Parts split at chapter breaks so each judge gets whole chapters (this film round 5: 0 to 429.08 s, 429.08 to
  946.86 s, 946.86 to 1572.64 s; round 6 on the v8 timeline: a–d 0 to 465.58 s, e–g to 1068.79 s, h–l to the end).
  Take the boundaries from the current `scenes.tsv`.
- **They read only three things**: the rendered 1080p30 copy, `RUBRIC.md`, and `judge/scenes.tsv` (scene id, from,
  to, the words said). No briefs, no code, no earlier reports.
- **How they watch** (round 5, judge 1 of part 1): every frame at 2 fps (858 stills at 960 × 540) tiled 4 × 4 per scene
  and read in full; full-size 1080p stills at 26 moments; 4 to 8 fps bursts at key moments; a 2 fps frame-difference
  pass to find holds; a local whisper transcript (about ±0.3 s) beside the captions to judge timing.
- **Before a render exists**, judge from half-second stills (pre rounds: 3,193 stills for 26 minutes). Sound is not
  judged then. Say so.
- **The report**, one file per judge (`judge/round5-p1-judge1.md`): a table per scene with items M W D P R F, the scene
  score and one line of reason; then, for every scene under 9, each defect with its time and a fix; then the mean and
  the count at 9 or above.
- **Merge the two reads**: each scene's lower score into `judge/roundN-merged.tsv` (scene, lower score, both scores).
  The mean of the lower scores is the honest number (round 6: 6.43).
- Keep `scenes.tsv` current: rebuild it from the live scene list after any re-time, with the paragraphs each scene
  carries.

## 3. The rounds

| Round | Judged | When | Scores | At 9 | What it led to |
|---|---|---|---|---|---|
| 1 | draft 2 (the animation upgrade) | 30 Nov | a–e 6.2 · f–h 6.1 / 6.2 · i–l 5.1 / 5.1 | 0 | `FIX-BRIEF.md`: say it show it, no dead air, no half-empty frames, proof on lists, nothing over pictures, no blinks, repeats, small type. Red stand-in tags dropped for a quiet source line. The sponsor's public demo cropped to its own interface |
| 2 | draft 3 | 30 Nov | 6.1 to 7.3 | 0 | every scene draws its own backdrop from frame 1 (no dark or red frames at cuts), glass never before its first word, captures never magnified past 1.4× |
| (Meng) | draft 3 | 30 Nov | — | — | the retina round (`RETINA-BRIEF.md`): `sharp.mjs`, `flicker.mjs`, warm plates, real GitHub captures, 4K app clips |
| 3 | draft 5 (desk moves in) | 30 Nov | a–e 6.98 / 6.44 · f–h 6.77 / 7.15 · i–l 6.6 / 7.08 | 0 | real GitHub screens for each term, cards in depth, the sponsor's real composer, model menus on their words, a real 4K capture of the app's site |
| 4 | draft 6 | 1 Dec | a–e 7.0 / 7.14 · f–h 7.10 / 6.77 · i–l 6.91 / 6.78 | 0 (38 of 204 scores at 8+) | with his notes: captions in reading order, bubbles with a full rim, no flashing lines, no [N] on screen, hands-on staging (prompt left, app right). Then script v7 |
| pre | v7, before draft 7, 0.5 s stills | 1 Dec | a–d 7.21 / 7.04 · e–f 7.46 / 7.19 · g–l 6.96 / 6.66 | 0 | pre-render fix round on all 122 scenes |
| pre 2 | v7 after that round, 3,193 stills | 1 Dec | a–d 6.74 / 6.62 · e–f 7.00 / 7.22 · g–l 6.14 / 6.51 | 0 | the composer's printing and wrapping bugs, captions off full-bleed renders, holds and half-empty frames, GitHub at its own pixels |
| 5 | draft 7, 26:12 | 1 Dec | a–d 6.91 / 6.65 · e–f 6.65 / 6.62 · g–l 7.24 / 6.65 | 1 (i-g1, one judge) | every Claude Code scene as the whole window, every Dinner stand-in removed, beats on the heard word, real formulas for e-hm4, four new house shots. Then his draft 7 notes: highlights and logo pills, bubbles, script v8, strays, earshot |
| 6 | draft 9, 27:34 | 2 Dec | a–d 7.41 / 7.12 · e–g 7.20 / 7.10 · h–l 5.87 / 5.90 (lower scores: 6.43) | 0 from both, 4 from one | the sponsor block at 3 to 5 (the product never shown working, an older pull request standing in, drawn request cards) → the real session and `bc-app.js`. Labels that misnamed pictures, a light snapping between stops, a dark notch on pushed panes, JSON reflowed, the trailer never shown. With his draft 9 notes: fix round 6 (highlight rule, no running captions, 4K UI) |

Note how the pre-2 scores dropped after a fix round: judges vary by 0.3 to 0.6, and a stricter pair can undo a gain on
paper. Compare per scene, and trust defects more than means.

## 4. The fix round

1. **Split by chapter group**, one helper each, matching the kits: a–e (ADN), f–h (K), i–l (BK). They run in
   parallel because no two touch one file.
2. **Each helper reads both judges' reports for its chapters, every row and every defect time**, plus the briefs and
   his latest notes, before changing anything.
3. **Fix every defect**, with the honest fix: the real clip or capture that shows the thing; a tighter frame; the beat
   moved onto the heard word; the hold replaced by a move that serves the sentence. Where no real material exists, an
   honest labelled diagram, never a fake.
4. **Checks** before reporting: anchors 0, probe 0 per chapter, sharp 0 above 1.05×, a stills sheet per chapter read
   frame by frame, and a burst through every listed hold.
5. **Report per scene**: the notes fixed, the notes not fixed and exactly why, an honest score and its lowest item.
   Helpers' own scores ran 0.5 to 1 higher than the next judges'. Treat them as a floor for doubt.
6. **The lead** re-runs the whole-film checks, rebuilds the sound stem if timing moved, commits the round with its
   numbers, and asks for "render".

## 5. What capped the scores, and what to do about it next time

- **Missing real material** capped the sponsor block at 3 to 5 through round 6: no sponsor session on his repo, no
  Dinner scene, no teammate pull requests (the real session was run on 2 Dec, after draft 9), no real HomePod footage,
  GitHub captures too small at 2× (200 % zoom needed), no menu-bar capture of the app's icon, sites that block
  headless browsers. **Ask once, plainly, early**, with the exact list, and get the sponsor access and a teammate's
  dry run before the script is final.
- **Judges never measured source resolution, frame flicker or highlight gaps.** Two rounds passed motion and layout
  while 52 of 76 sources were enlarged and the app clips shimmered. Draft 9's judges noted clipped highlights but
  never their spacing, which he called "still not highlighted properly, be consistent with spacing". Run `sharp.mjs`,
  `flicker.mjs`, `highlights.mjs` and `strays.mjs` yourself before any judge or any draft he sees.
- **His eye catches what judges miss**: stray frames, a highlight on the wrong control or 2 px uneven, a logo too big,
  a synthetic sound, running captions, a prompt that could not have made the result. A judge's score never replaces
  showing him. Turn each kind he finds into a tool that finds all of them (`strays.mjs`, `highlights.mjs`, the bubble
  scan), then fix the whole film, not his examples.
- **Judges read labels literally.** A picture labelled wrong ("screenshot" on the target), a model chip on the wrong
  picture, someone else's demo repo read as his: each cost a point. They also find what is missing for real: in round
  6 a judge of the last part traced all five of its worst scenes to one cause: no capture of the sponsor's real pull
  request.
- **A 9 needs nothing to change.** The scenes that got there or close were real material, on the word, filling the
  frame, with one move that served the sentence.
