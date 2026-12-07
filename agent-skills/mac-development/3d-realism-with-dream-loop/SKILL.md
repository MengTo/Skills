---
name: 3d-realism-with-dream-loop
description: Raise a three.js scene toward a realism target with a scored loop, the way Andon's 3D home was pushed toward "8 out of 10 in terms of quality and realism". Covers a scorecard out of 10 per part, a target picture per part, rounds with before and after screenshots and a written verdict, one part changed per round, fresh blind judges and paired A/B judging, real assets where code-built ones stall (Blender-built GLBs, CC0 Poly Haven scans, skies and plants), idle progressive refinement so the still view is beautiful and motion stays cheap, a frame budget with 0 frames when idle, and an honest stop when the scores plateau. Built around Dream Loop by Anshu Chimala. Use when someone asks to make a three.js or WebGL scene more realistic, "get everything to 8 out of 10", "improve every part until 8/10", to score or judge 3D views, to run a dream loop on a scene, or to compare two builds of a model.
---

# 3D Realism with Dream Loop

Realism comes from rounds, not from one big prompt. Each round changes one part, shows a before and after, and gets a written score from a judge who didn't do the work.

**Dream Loop** by Anshu Chimala ([github.com/achimala/dream-loop](https://github.com/achimala/dream-loop)) is the engine of the loop: it makes a target picture of what the scene should look like, then builds and judges until a live screenshot matches it. Install it and follow its own instructions. This skill doesn't repeat them. It adds Andon's method around it: what to score, how to judge, which assets to bring in, how to keep the scene fast, and when to stop.

## The prompts

- "make everything 8 out of 10 in terms of quality and realism."
- "improve backyard, front yard until 8 out of 10. Every part of them."
- "the shadows keep moving and trailing. look at the robot!" (sent with a screen recording)
- "Can you give me the before and after shots, so that I can review how things have changed?"

## Setup

1. **Install Dream Loop** and keep its working files in `.dream-loop/`, gitignored. Andon's holds one folder per part, each with its rounds, captures, judge prompts and verdicts:

   ```txt
   .dream-loop/
     car/
       r23/                # the captures judged in round 23
       judge-r23.md        # the exact prompt the judge got
       verdict-r23.txt     # one line: score, what changed, open faults
       pair-r24-r27/       # a paired blind set (its key is kept outside it)
     robot/  sky/  sun/  plants/  details/
   ```

2. **Fix the captures.** A script loads the page headless at a fixed size and pixel ratio, uses a fresh page per shot, sets state only through the public API, waits until refinement has converged, and saves a PNG. Name every view and never change its camera between rounds. Andon's scorecard has 17 house views (overview by night and day, each preset, each room, close-ups), 13 device and time-of-day views and 9 yard views. Model rounds use inspection views (`car-01-front34`, `car-02-rear34`, `car-03-side`, `car-04-top34`, `car-05-wheel`, `car-06-night`) plus the app's own framing of the room.
3. **Freeze a before.** Serve a frozen copy of the engine from before the round on a second port, and capture every before from it. Never edit that copy.
4. **Make a target picture per part.** Andon's targets were image-model refinements of the current screenshot of the same view, so camera and layout already matched and the gaps were light, materials and detail. Concept images (two car designs, two robot designs) set the direction for the models.

## The scorecard

Every part gets a number out of 10. The bar is a number too ("every judged view scores at least 8").

**Views** (Andon's house scorecard): five criteria, 0 to 2 each.
- L lighting: pools and falloff come from visible fixtures, nothing blown out or crushed.
- G grounding and shadows: contact shadows, nothing floats, no light through walls.
- M materials: wood, fabric, plaster, metal and glass read as themselves.
- F form: silhouettes, bevels and detail fit the camera distance.
- C composition and finish: framing, clean edges, no artefacts.

**Models** (car and robot): F form and silhouette, M materials, D detail at close range, G grounding and lighting, C craft and finish, 0 to 2 each, halves allowed. Anchor the scale in the prompt: 10 best in class, 8 polished with minor nits, 6 acceptable with rough edges, 4 clearly flawed. End with "Do not soften scores. A 7.5 is not an 8."

**Against the target picture:** use Dream Loop's own judge, which scores how close the screenshot is to the target. Andon ran it per area (sun inside the rooms, the sky, the house details).

## Judging rules

- **Fresh, blind judges.** Two per round for the scorecard; the lower total counts. A judge sees the images, the rubric and the anchors. Never the work, and never let the builder score itself.
- **Scope the judge.** Say what to ignore: "Ignore the car and the robot (other agents are rebuilding them)", or that walls hidden for an inspection shot are not a fault of the model.
- **Faults must be fixable.** Each fault names the image, where in the frame, what is wrong, and a fix in modelling or shading terms ("add a 15 mm rolled lip that blends into the quarter panel"), most costly first. Then ask: what would make it a 9, in three lines?
- **Pair close rounds.** Absolute scores drift about a point between judges. For two builds within a point, copy each view as `<view>__X.jpg` and `<view>__Y.jpg`, randomise which is which per view, keep the key outside the folder, and ask for a winner per view. Andon's robot r16 won 7 of 8 views against r15 that way. Pairs also expose regressions.
- **Calibrate, don't anchor.** A judge may read the previous verdict for calibration, but scores this round on its own and states whether it is better or worse, and by how much.

## The judge prompt (Andon's, shortened)

```txt
You are an independent, strict judge of real-time 3D model quality. You have not seen this work before.
ITEM: the car. An original, unbranded electric fastback parked in the home's garage.
CONTEXT: a real-time three.js dollhouse in a Mac app. Walls hidden for an inspection shot are not faults of the model.
BENCHMARK: a top-tier car configurator's showroom car, rendered in real time.
SCALE: 10 best in class · 8 polished, minor nits · 6 acceptable, rough edges · 3-4 clearly flawed.
RUBRIC: F, M, D, G, C, 0-2 each, halves allowed, total out of 10.
IMAGES: <absolute paths>. Read every image before scoring.
OUTPUT: per-criterion score and why; TOTAL; every fault (image, where, what, fix), most costly first; what would make it a 9.
Do not soften scores. A 7.5 is not an 8.
```

## A round

1. Pick the lowest-scoring part. Change only that part. With parallel agents, give each one its own files.
2. Read the last verdict and fix the costliest fault first.
3. Capture after. Compose a before/after pair at the same camera, titled "what changed · why", and send it.
4. Judge it. Write a one-line verdict file per round (`verdict-r23.txt`): date, what changed, total and sub-scores, the change against the last kept round, the open faults. A real one, shortened: "r23 judged 2026-11-28 (car v3 round 1: shut lines on smooth sweeps, diamond-cut five-spoke wheels, sculpted seats…): TOTAL 7.0 (F1.25 M1.25 D1.5 G1.75 C1.25), better than r12 6.75 by 0.25. Faults: no clearcoat reflection; slab body, blunt upright nose; …"
5. Keep or revert. Lower: revert. Equal: keep only if the close-ups are visibly cleaner. Andon's round 3 went backwards (5.82 to 5.18) and round 4 was spent undoing it.
6. Check the guardrails below before you report.

## When code-built parts stall: bring in real assets

- **Blender from code.** A Python script builds the model and exports a GLB the engine loads. The object and material names are the contract with the loader, which rebuilds materials through the engine's own kit and keeps the textures baked in Blender.

  ```bash
  # from build_car.py's header
  blender -b --factory-startup --python build_car.py -- --out car.glb --preview previews/
  ```

  Export with `export_format='GLB'`, `export_yup=True`, `export_apply=True`, `export_extras=True` and JPEG images. three's GLTFLoader strips `:` and `.` from node names, so name parts with `_`.
- **Generated meshes, cleaned in Blender.** Andon's robot is a Tripo H3.5 model, decimated, split into materials and rigged onto the engine's 17 joints by Blender scripts. Judges picked the defaults: the Tripo robot (7.5) beat the hand-built one (6.5); the generated car (about 6.0) lost to the Blender car (6.75), so it stayed opt-in. A car reworked toward a concept picture scored 6.5 and stayed opt-in too. Matching a target is not a reason to switch a default.
- **CC0 scans from Poly Haven.** Textures (1K colour, normal, roughness and AO), HDRI skies for each time-of-day stop, all from one place so the stops crossfade, and plant models cut down in Blender. A fetch script checks every file's MD5 against Poly Haven's files API and writes a manifest; `CREDITS.md` lists the sources. Set texture repeats from the scan's real size in metres.
- **Always fall back.** A GLB that fails to load means the code-built model draws; a texture set that fails keeps the procedural material. The engine never needs an asset to start, and a file that doesn't exist yet isn't requested (the checks fail on any 404).
- **Log the spend:** credits used, files downloaded, licences.

## Make the still view beautiful and motion cheap

- **Progressive refinement when idle.** Once the view stops changing, accumulate jittered samples (48 on high, none on low): sub-pixel camera jitter, each shadow-casting light moved across its source with its shadow map re-rendered, the sun or moon nudged within its disc, and screen-space AO from a float depth buffer. Show the running average, then stop. In Andon, 48 samples took 190 to 300 ms at 2880×1800; an interactive frame is one MSAA sample at about 5 ms.
- **Carry the average through motion.** Reproject history into the new view, take it only from the same surface (a depth test per tap), and clamp near depth edges. Blend light changes in over about 80 ms. Update only a rectangle around a moving device.
- **Draw moving things over the refined image, not into it.** Andon's walking robot inside the average made every shadow crawl and trail. Drawn on top, with its own contact shadow, nothing else moves.
- **Real light sizes.** The sun's disc is about 0.008 rad, not 0.024. Spread jitter samples with an R2 sequence; offsets of 0.618 and 0.382 sum to 1 and put every sample on one spiral, which shows as stepped copies of a soft edge.
- **Pausing keeps the average.** Throwing it away re-converges every shadow each time the window comes back.

## Guardrails (all must hold when you report)

- Render on demand: 0 frames while idle, checked by a headless test.
- 16 or fewer real-time lights (12 point, 4 spot), each masked to its room.
- Interactive frames within about 6 ms at 2880×1800. Merge static draw calls (Andon went from 351 to 243 on the overview).
- Zero console errors, and the low-quality path still works.
- The owner's taste is a rule too. Andon's: no glints, sweeps or streaks.

## When to stop

- **At the bar,** from both judges.
- **At a plateau.** Andon's whole-house views sat at 5.5 to 5.9 for three rounds, within the judges' noise, and the judges kept asking for the same engine-scale work: real bounce light, area lights for strips, clustered foliage, textured plaster. Those are rebuilds, not tuning. Stop, report the scores honestly, and list the rebuilds as next steps.
- **Then rebuild one thing at a time,** judged blind before and after. That is how the robot reached 7.5 and the car 7.0: real assets, round by round.

## Pitfalls

- Scoring your own work. Use a judge with no context.
- Changing several parts at once. You can't tell which change cost the points.
- A camera that moves between rounds. The score moves with it.
- Capturing before refinement converges. Wait for it, then read the canvas in the same task.
- Judging at a size that hides detail. Andon captured at a pixel ratio of 2, and its judges cropped regions to check fine detail.
- Swapping a default because one judge liked it. Pair it, or take the lower score.

## Acceptance checks

- Every part has a score out of 10, a target picture or concept, and a verdict file per round.
- Every visible change has a before/after pair at the same camera.
- Defaults follow blind judging, and the verdicts say why.
- The headless check shows 0 idle frames and zero console errors on high and low.
- Every downloaded asset is in `CREDITS.md` with its licence and source.
- The report states each part's score against the bar, including the parts that fall short.
