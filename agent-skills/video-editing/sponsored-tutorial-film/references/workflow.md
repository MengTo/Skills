# The runbook, stage by stage

Paths are relative to the project folder (`qa/base44-campaign/` for Andon). Copy the folder layout for the next film:
a fresh `qa/<campaign>/` with `film/` copied from the last film (engine, tools, pod kit, judge rubric), new chapter
files and a new script. Every stop marked **(yes)** waits for Meng's typed answer.

## 0. The order of work

```
plan (yes) → facts + blueprint → script v2 → his notes → script to the sponsor (he sends) → sponsor's written yes
→ layouts + storyboard + story reel → voice (three samples first if new; yes) → captures and demos at 4K → twin clips
(price, yes) → Blender shots (price, yes) → the film in chapters → checks → render (price, "render") → mix and export
checks → Downloads → judges → fix round → his notes → … → his "done" → Studio as Private → sponsor review → his
"publish it"
```

The sponsor's yes came late on Andon (the invite never came in time). Build what does not depend on it first: the
build chapters, the voice of approved lines, the camera. Keep the sponsor block honest with public material until the
real captures exist, and say plainly what is missing.

## 1. Brief and board

- `sponsorship-campaign-board`: the partner canvas, the brief summary, deadlines on the canvas and calendar, START HERE.
- From the brief, write down: the required line(s), the banned claims, the offer, the link placement (first line of
  the description), the label (YouTube paid promotion: Yes), and the approval steps. Never paste the brief's text into
  anything public, the film included.
- Contract PDFs, the brief PDF and the sponsor's public material folder are never committed.

## 2. Facts file and blueprint

- `00-facts-<app>.md` (template in `script.md` §1). Read-only research. Every claim carries its source:
  `[A path:line]` for the project repo, `[MEM:n]` for a memory file line, `[SESS id]` for session metadata, `[FS …]`
  for the studio repo. "Not found" means looked and found nothing.
- `00-<lastfilm>-film-blueprint.md`: the last approved film read scene by scene (what each scene shows, which builder,
  file:line), so the new film reuses its composition. Andon reused Saltmere's.

## 3. Plan

`01-plan-<app>.md`, in this order: what it is waiting for; his answers in his words; the one takeaway (two sentences);
length and words (about 160 words a minute); the chapter table (time, chapter as a question, what is on screen, the
lesson); composition; what must be true before recording; the order of work; decisions for him; what can't be
promised. Then `02-where-we-are-…md` once production starts: what exists, where, and the sponsor block moment by
moment with what each moment needs captured.

## 4. Layouts, storyboard, story reel, approval PDF

- `layouts/NN-kind-take.html` + `.png` at 1920 × 1080 (85 for Andon), in the last film's chrome with the app's palette.
  `layouts/tools/frames.json` maps each script take to its frames (`kind`, `values`, the last film's scene and builder
  it was modelled on, what is still a placeholder).
- `layouts/storyboard.html`: black-and-white panels for takes with no frame (92 for Andon).
- Design decisions are made here, on frames, with his pick: the step rail top right on every frame from step one (he
  picked "A", 27 Nov), the highlight colour (the app's amber, "Allow amber"), the camera box.
- A 4K story reel (frames and panels cut to a placeholder voice) is the first thing in ~/Downloads.
- The approval PDF for the sponsor: the plan, then every script line beside its frame or panel. He sends it.

## 5. Script

`script.md` has the format, the versions and every writing rule. The film's tools read the script named in
`film/film.config.json` → `"script"`. After any script change, from `film/`:

```bash
node tools/script.mjs ../script-vN-<app>.md   # paragraphs, estimated clock, segments; prints the chapter table
node tools/scaffold.mjs --missing             # a first-draft scene for every paragraph no chapter file covers
node tools/anchors.mjs                        # what moved
```

## 6. Voice

`voice.md`. In short:

```bash
cd voice
python3 build_voice.py web3            # every paragraph without a finished take
python3 build_voice.py web3 H1 GH2     # (re)voice these
python3 build_voice.py web3 --join     # join finished takes → film/voice/voice.wav, words.js, segments.json, cam/KEY.wav
python3 realign_words.py               # report only
python3 realign_words.py --write       # re-time words.js on the voice (old file kept as words.before-realign.js)
cd ../film && node tools/segments.mjs && node tools/anchors.mjs
```

## 7. The film

`engine.md` for the engine and how helpers work, `styling.md` for the look, `scenes.md` for the 122 scenes. Preview
with `film.html?controls`, one scene with `?scene=d-gh2&controls`, or a time with `?at=600`. The lead keeps the
engine. Helpers own chapter files.

## 8. Captures and media

- **The app**: demo clips recorded from the real app at 3840 × 2160, 60 fps, each frame converged (the app's temporal
  refinement settled before capture). Andon's eleven clips were re-rendered flicker-free on the pod with the same frame
  counts and pointer paths, so scene frame ranges held. Manifest: `demos/manifest.json`. A demo given an existing key
  replaces it everywhere.
- **Signed-in sites (GitHub)**: he can't sign in to an automated Chromium. Open the page in Dia with
  `open -g -a Dia <url>`, capture with `dreamcut screenshot --app Dia --output-path …`, and crop the tab sidebar and
  toolbar. Andon's nine GitHub captures are 3374 × 2254, light theme: repo, pulls, PR, PR files, checks, actions,
  branch rule, branches, commits. A 200 % zoom capture is better for small GitHub text.
- **Public pages** (the sponsor's site, docs, blog, FAQ; inspiration sites; skill pages): captured headless in
  Playwright's bundled Chromium at 2× or more. Heroes only for other people's sites. The sponsor's public demo showed
  another company's app and template fields: use only the sponsor's own interface regions, cropped.
- **Logos**: `film/logos/<name>.svg` (Simple Icons and official files), listed in `logos/README.md`. Never redraw,
  recolour or stretch one.
- **Add media** (keys prefixed with the chapter letter):

```bash
python3 tools/add_media.py '{"key":"dRepoHome","still":"gh-captures/repo.png","note":"real repo home, Dia, 2x"}'
node tools/media.mjs dRepoHome        # cuts frames into fx/m/<key>/ or fx/s/<key>.jpg and rewrites media.js
node tools/media.mjs --list           # every entry and whether it is cut
```

  Everything a scene loads must sit inside `film/`. The render bundle is `film/` only. A picture outside it drew as a
  black circle on the pod (c-me's avatar, draft 6).
- Captures of private pages and every media file stay out of git.

## 9. Camera

`camera-and-blender.md`. One clip per camera line from the film's own audio (`film/voice/cam/<KEY>.wav`), frames into
`film/fx/cam/<KEY>/` with `cam.json`, then `node tools/cam.mjs --write`. `film.config.json` → `"camera"` lists the
lines shown and `"cameraLook"` names the look.

## 10. Blender

`camera-and-blender.md`. Price, his yes, RunPod pods, check the first frames of risky shots, delete pods as they idle,
a review copy under 50 MB in Downloads, then place the shots.

## 11. Sound

`sound.md`. `sh sfx/rebuild.sh --test` after any timing change. The stem goes into the mix as one input.

## 12. Checks before a render

From `film/`, one at a time, under the shared lock (`checks-and-render.md`):

```bash
L() { lockf -k /tmp/<film>-tools.lock nice -n 10 "$@"; }
for f in ch-*.js; do node --check $f || echo "BAD $f"; done
L node tools/anchors.mjs
for c in a b c d e f g h i j k l; do L node tools/probe.mjs --chapter $c; done
L node tools/sharp.mjs --max 1.05
L node tools/stills.mjs --every 2 --chapter d --dpr 1 --cols 8 --name d-check   # read the sheet
sh ../sfx/rebuild.sh --test                                                     # about -14.0 LUFS, TP under -1 dBTP
```

## 13. Render on RunPod

`checks-and-render.md` §3. Ask for "render" with the price. Create the pod, upload, test, render, download, verify,
delete the pod, and report the real cost.

## 14. Mix, export checks, the review copy

```bash
node tools/mix.mjs --all --sfx --render fx/render8 --out out/<film>-draft7-4k60.mp4
node tools/freeze.mjs out/<film>-draft7-4k60.mp4
node tools/flicker.mjs out/<film>-draft7-4k60.mp4          # look at every flag at full frame rate
node tools/strays.mjs out/<film>-draft7-4k60.mp4 --chunks fx/render8
ffmpeg -i out/<film>-draft7-4k60.mp4 -af silencedetect=n=-45dB:d=1 -f null - 2>&1 | grep silence_
ffmpeg -i out/<film>-draft7-4k60.mp4 -vf "fps=30,scale=1920:1080:flags=lanczos" -c:v libx264 -crf 21 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 160k -movflags +faststart \
  out/<film>-draft7-1080p30.mp4
```

## 15. Deliver

Overwrite `~/Downloads/<Film> - draft N (4K60).mp4` and `~/Downloads/<Film> - draft N (1080p30).mp4` (same names each
time, so he always opens the newest), `cmp` them, and send a phone copy under 30 MB with `SendUserFile` when he is
away. Then one or two lines: what changed, what is still missing, what nobody watched or heard. Delete superseded
drafts and render chunks once the new one is verified (his disk rule).

## 16. Judge and fix

`judging.md`. Six judges, two per part, on the 1080p copy. Then one helper per chapter group fixes every defect they
list, runs the checks and reports honest scores and what is missing.

## 17. His notes

Write every note dated, in his words, with the scene time, the scene id and who handles it (`script-v8-notes.md`).
Picture notes go to the fix round. Script notes become an additions file, then the next script version, voiced in the
same voice, joined, re-timed, with the scenes rebuilt on the new clock.

## 18. Release and after

On his "done": `youtube-video-release` (4K upload as Private, paid-promotion label, covers from his camera frame,
description with the sponsor link first, chapters from the paragraph starts, pinned comment). Then the short
(`long-video-to-short` or `html-reel`), `short-release`, the posts (`write-like-meng-on-x`). Each public action waits
for his "post it" for that exact thing. The sponsor reviews the Private upload before it goes public.

## Commits

In the studio repo: commit after each task with `git commit -- <your paths>` only. A qa-only message says
"npm run check not run: qa files only" and ends "(no version: qa files)". Never commit `blender/`, the contract and
brief PDFs, the sponsor's public-material folder, media files, `film/cam-src/`, captures of private pages, render
chunks, or pod tokens and bundles. The commit message carries the numbers: checks, scores, cost.
