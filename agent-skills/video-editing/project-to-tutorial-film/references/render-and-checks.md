# 9 · Render, check, deliver

## Order, every time

```bash
node tools/anchors.mjs          # 0: every phrase is said, every picture exists
node tools/probe.mjs            # 0, or each line explained
node tools/stills.mjs --every 2 --dpr 1 --cols 6     # read every frame
node tools/render.mjs --fresh   # only what changed
node tools/sound.mjs && node tools/mix.mjs && node tools/check.mjs out/film.mp4 --phone
```

**Never render a scene before its last edit**, and run the whole list again after any fix. A fix for sharpness once froze four stills, cut a tab row and lost a close-up; only the full list caught them.

## What each check means

| `probe` says | Do |
|---|---|
| SAFE, SMALL, OVERLAP | move or resize the words; if it is a label on a picture, use a chip |
| MARGIN | the window is neither whole nor edge to edge: use the kit's window |
| SOFT | a picture is drawn past its pixels: capture closer (`dpr`, `clip`) or show it smaller |
| FACE | something readable is under the person: `cam: 'beside'`, or move the words |
| EMPTY, STILL | give the moment a picture, or the picture a slow push |

| `check` says | Usually |
|---|---|
| strays: one or two frames that don't belong | a picture decoded late at a scene's start, or a layer missing: render that scene again with `--jobs 1`; the same frame twice is the scene's own code |
| black | a missing picture, or a soft exit to an empty background |
| frozen over 1.5 s | a still with no push, or a clip shown longer than it lasts |
| bright | a white page full frame: put it in a window |
| loudness, silence | re-run `mix`; a silence over 1.2 s is a pause you should be able to explain |
| a fault that is the project's own | a spell's flash, a white menu: look at it, then write it down in `checks.json` with the reason (`{ "strays": { "12.45": "the spell's own flash" } }`), and it stops being counted |
| colour not bt709 | it will look darker on YouTube: the file was re-encoded by something else |

Also, by eye and by ear: names that must not be readable (search the script, then read frames: they hide in page previews and sidebars); every prompt against `prompts.md`; the same look more than three times; the first and last 3 frames of scenes you re-rendered; one full play at normal speed by someone who did not build it.

## Rendering

- `--scale 1 --fps 30` for a quick look; the real thing is `--scale 2 --fps 60`. `--draft` adds the preview labels and the camera's stand-in; without it they are left out.
- "re-captured" in the log is normal: a frame that looked wrong was drawn a second time.
- Editing a chapter file marks all its scenes as changed. `--scene id` renders one.
- Size: a calm page film is about 4 GB for 30 minutes, a busy game film about 13 GB. `--crf 20` for a review copy. Check the disk first.
- Measured: about 30 ms a 4K frame with 4 browsers on a quiet M5 Max; 250 ms on a busy one; about 50 ms on a rented RTX 4090. Thirty minutes is 108,000 frames.
- On a shared or everyday machine: `nice -n 15`, `--jobs 2`, after `uptime`. For a whole film rent a GPU: `pod/README.md`.
- Each scene is one file; `mix` copies the picture, so a one-scene fix is minutes. It refuses chunks whose times moved.
- Why the engine looks the way it does: the device scale is set on the session that captures (else frames are drawn at 1080p and enlarged); tile and memory limits are raised (else layers go missing in single frames); each chunk draws its first frame twice before keeping one (else it can open blank); a frame whose size jumps is taken three times.

## Judging to a target

When someone asks for "9 out of 10": write the rubric from **their** notes, one line each, with an example of a 5, a 7 and a 9. Two fresh judges, blind to earlier scores and never the builder, read full-size frames and a moving strip of each scene; a scene scores its lowest line; the lower judge counts; put one unchanged scene in each round to see drift. Measure first what can be measured. A good score is not a yes: show the creator.

## Handing over

1. The 4K file where they look for it, with the version in its name; the phone copy (`--phone`, under 29 MB) sent to them.
2. Three lines: what changed, what to look at, what nobody has watched or heard.
3. One `LEDGER.md` line with size, length, loudness and their words when they answer.
4. Keep the old cut until the new one is approved. Their notes are the next version: write each with its time, fix the cause and search the film for the same fault elsewhere.
