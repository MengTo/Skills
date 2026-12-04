# His twin camera, and the Blender shots

## Part 1: the camera

### The rules (his, never relaxed)

- **HeyGen Avatar 6 only** (`heygen-avatar-6` or `-turbo`), never Avatar V, IV or III. "We're always using Avatar 6 now."
- **Never LivePortrait, never a face-warping or open-source face tool** (GFPGAN, CodeFormer, SadTalker, Wav2Lip and the
  like). Never re-animate his real footage to say a new line. When eyes or mouth fall short, change the source (the
  trained look, the motion prompt, Turbo, the drive audio), never the face afterwards.
- **Stills of him** come from Seedream 5.0 Pro (`meng-digital-twin`), priced first.
- **His eye beats a judge's score.** Show him before calling a look done.
- "I need this to be as realistic as possible" (the film's camera, 1 Dec).

### How the look was chosen (29 Nov to 1 Dec, about $36 in all)

| Step | What | Result |
|---|---|---|
| Start | Saltmere's trained look "Webinar calm" on three lines | placeholder |
| Concept C | a Seedream 5.0 Pro still of him in a late-afternoon room as an Avatar 6 photo avatar ($1.81 test) | his pick for a while. A tool bug made the first test speak in a stock voice: a photo look nests `script` and `voice_id` under `video` |
| Round 1 | diagnosis of C: `motion_expressiveness: "less"` never reached photo-avatar runs, the mouth opened twice as wide as his, a lookalike face. A new trained look, "calm", from his calmest 130 s of 28 Oct takes; 13 tests on one line with HeyGen's matte over Seedream rooms | blind: T12 (this film calm, Turbo, a daylight room) 6.4; C 5.0; **his real footage, hidden among them, 8.6 to 8.9** |
| Round 2 | on his "Push T12 further first": Vision measures showed his real head moves 2.5× more than T12. Rendered in **his real 28 Oct room with no matte** | the real room beat every composite by about 0.9 (6.05 vs 5.15; his real footage 9.15). Composites top out near 5: the face looks pasted on and the light disagrees |
| Round 3 | a **hands-and-glances motion prompt** on the calm twin: hands at chest height, side glances, shoulders that turn with the head; skin graded to his | **R3B 7.0** (the natural-motion webinar look 6.95, his real footage 8.5) |
| Pick | "R3B, one pass": all 16 lines on R3B, $8.60; then "Yes, re-run both" for two lines, $1.00 | MA6's second take kept (wide mouth on 13 % of frames vs 18 %; his own 12 %). A re-run with the same audio and prompt gives nearly the same take: to change a line, change the prompt or the twin |
| v8 (2 Dec) | C6 re-voiced: a new R3B clip from its new audio, $1.35 | a clip is tied to its wav: a re-voiced camera line always needs a new clip. Make it only from the final audio (a first clip on audio with a wrong word was wasted, $1.30) |

What did nothing: a "lips never round into 'oo'" prompt (the "oo" follows the sound, and his real mouth rounds on
those words too), and `motion_expressiveness: "less"` on a trained look (default on Turbo was better).

### Making a clip

1. The line's audio is the film's own voice: `film/voice/cam/<KEY>.wav` from the voice join. Upload it to HeyGen once
   per line as an audio asset.
2. Render on Avatar 6 Turbo with the picked look and the motion prompt, at 1080p, in his real room.
3. Check each clip against its wav: length, mouth (wide-mouth share near his 12 %), eyes and brows steady, fingers,
   the first and last frames. A tool for the numbers: `speakstats <ABSOLUTE path> <start s> <length s> <fps>` (brow,
   eye, mouth and head motion; a relative path crashes it).
4. Frames into `film/fx/cam/<KEY>/0001.jpg …` at the clip's fps with `cam.json`:
   `{ "fps": 25, "n": 412, "lead": 0, "src": "...", "look": "R3B" }`. The face box is measured with Apple Vision on the
   first frame (`tools/facebox`) if `cam.json` has none.
5. `node tools/cam.mjs --write` rewrites `cams.js`. A clip is used only once its frame count matches, so a half-written
   delivery never reaches a render.
6. `film.config.json` → `"camera"`: the lines shown (this film: H1, H4, SP1, ME, C6, HM9, MA6, RD6, G1, V1, V6, E1, about
   126 s of a 20-minute cut, about 10 %), and `"cameraLook": "R3B"` (only clips whose cam.json says that look). Source
   clips stay in `film/cam-src/`, never committed.

The bubble: square, bottom right, fill aspect, the same in every chapter ("don't zoom on the camera corner. just use
fill aspect"). Nothing over his face, no grade on it, its corner free of text while it plays. Camera lines are whole
sentences of 5 to 30 s. Rules for the share: "use that heygen cam for 10% of the video for now at min the
intro/conclusion and some key places" (30 Nov).

## Part 2: Blender

All Blender rendering runs on RunPod ("Make sure you're using RunPod. So my computer is not going nuts."), priced
first, his typed yes in the session that creates the pods. Delete pods as they idle. Touch only pods you created.

### The desk moves (his room, with the app on the display)

- His studio room from `my-room-blender` (the v2 room with the Pro Display XDR), with real app screenshots on the
  display, each an app window on a blurred, darkened copy of itself as the desktop. Six cameras planned (a three-
  quarter push, a straight-on close, a low side slider, a rise over the keys, the wide room, an over-the-shoulder arc).
- His notes on draft 3's desk stills: "render this. use a diff lighting that fits [the app]", "warmer tones", "all should
  be animated blender scenes".
- Result: **five warm, lamp-lit evening moves at 4K60** (`deskAPush`, `deskCSlider`, `deskDRise`, `deskEWide`,
  `deskFArc`), 4,356 frames on six pods, **$15.04**. They replaced all 15 desk-still uses, with titles and thumbnails
  re-placed and one continuous move carried across scene pairs.
- Check every display frame before using it: no "Simulated" label, no card that says the camera view needs another
  engine, no other brand's marks, logos on the gear left blank.

### The house (the 3D home in Blender)

- The app's house rebuilt in Cycles in five times of day (sunrise, afternoon, sunset, blue hour, night), golden-hour
  light on the front, the upstairs furnished. Blind judges scored the models 5 to 6.5 against a bar of 8, so the house
  models went through their own rounds toward 9 before the film render.
- The film shots: D1 sunrise, D2 afternoon, D3 sunset reveal, D6 night and A3 a living-room crane; 300 frames each at
  4K60, 32 samples. Planned on nine RTX 4090 pods, about 24.5 GPU-hours, about $22 with a $30 cap. Render the risky
  frames first (the canopy fix, never rendered before: stop if the plates float over the living room).
- Earlier 4K60 Blender shots (27 Nov): overview in and out, a garden push, the living-room crane, a car orbit, the
  roof reveal. Four new house shots went into b-sp2, d-d3, e-hm1b, e-hm1c, e-t4, g-t6, h-d7, j-t9 and l-e1 in the
  round-5 fix.
- The kit (scenes, cameras, pod scripts, about 4.2 GB) is never committed.

### Also b-roll: real renders of the live app

`appHeroNight`, `appLivingSun`, `appSunsetCrane`, `appGarageDusk`, `appTimelapse`: the app's own engine rendered at
4K60. These are real (the app really looks like this), so unlike Blender they can carry "this is the app" beats.

### Placing the shots

- `tools/blender-shots.mjs` finds finished shots on disk and writes `blender-shots.js`. Scenes ask
  `F3.BL.key('desk-push')` and fall back to their non-Blender picture when it is null.
- 1.5 to 4 s cutaways on the sentence they illustrate, or the moving layer behind glass.
- **b-roll only**: never the proof of a claim, never standing in for a capture that should exist.
- A review copy under 50 MB in ~/Downloads, and he picks the shots.
