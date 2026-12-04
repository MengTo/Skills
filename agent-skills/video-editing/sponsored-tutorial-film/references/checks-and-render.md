# Checks, the RunPod render, the mix and delivery

## 1. Running checks on a shared Mac

- Other sessions share the machine and the folder. Run every tool from `film/`, **one at a time, under one lock, at
  low priority**:

```bash
L() { lockf -k /tmp/<film>-tools.lock nice -n 10 "$@"; }
```

- While iterating, use `--dpr 1` and a few targeted stills (`stills.mjs t1 t2 …`) rather than whole-chapter sheets.
- No heavy renders on the Mac. Check `df -h /` before big writes, and never delete files you didn't make.
- The lock queues runs: a check may wait for another session's. Never start a second tool beside it.
- All tools use Playwright's bundled Chromium (`channel: 'chromium'`), never Chrome. The page uses the GPU through
  `--use-angle=metal` on the Mac and `vulkan` on the pod.

## 2. The checks

### On the page, before a render

| Check | Command | What it catches | Bar |
|---|---|---|---|
| Syntax | `for f in ch-*.js; do node --check $f; done` | a broken chapter file | clean |
| Anchors | `L node tools/anchors.mjs` | every `A('…')` phrase the voice doesn't say, per file; repeated phrases used without `nth`; scenes left out | 0 misses (this film: 1,012 phrases) |
| Probe | `L node tools/probe.mjs --chapter d [--step 0.25]` | SAFE (text outside 144 / 108 px), PICTURE (text across a picture), CROP, SMALL (under 28 px), OVERLAP, FACE, GRADED, STILL (over 1 s), WINDOW (a window partly off frame), PANE, WINDOWS (two shells at once), DEMOS (two full-frame layers at once, a hidden window's visible parts counted), EDGE (text cut by a frame or window edge; text inside pictures read with Apple Vision, `tools/textbox`), POINTER | 0 issues per chapter |
| Sharp | `L node tools/sharp.mjs --max 1.05 [--chapter d]` | every picture, clip frame and capture drawn above its own pixels at 4K | 0 uses (this film: 0 of 141 sources) |
| Incomplete | `L node tools/incomplete.mjs --chapter d` | a chip, strip or title on screen with part of its text still missing for over 0.6 s | clean |
| Highlights | `L node tools/highlights.mjs --chapter d [--scene d-c4,d-gh1]` | every highlight against the rule in `styling.md` §6 (below) | exit 0, and every 4K crop looked at at 1080p scale |
| Bubbles | a whole-film pass over every growing bubble at 0.1 s steps | a word past its glass's rim while it fades in | 14 px or more between words and rim on every frame (113 of 415 failed before the fix) |
| Text on text | every Claude Code window at 0.1 s | two chat states printed over each other | none outside clipped list rows and opaque menus |
| Stills | `L node tools/stills.mjs --every 2 --chapter d --dpr 1 --cols 8` (or `--every 0.5`, or times) | what only eyes catch: half-empty frames, running captions or labels out of order, clipped bubbles, highlights off target, logos misaligned, a hidden window's parts still showing | read every sheet |
| Motion burst | `L node tools/stills.mjs <t> <t+0.1> … ` across each beat's first second | pops, overlaps while moving, a capture caught mid-animation | eased, nothing pops |
| Order scan | the helpers' whole-film scan of every caption's word times | a word shown before the word before it, or before it is spoken | 0 (round 4: 275 frame-units → 0) |
| Test mix | `sh ../sfx/rebuild.sh --test` | loudness, true peak, silence | about −14.0 LUFS, under −1 dBTP, no silence at −45 dB / 1 s |

### `tools/highlights.mjs` (2 Dec, on "come on, please review all highlights and do them properly!!")

It steps the film at the render's device scale (2) in headless Chromium, every 0.2 s (1/30 s while a click ring
shows), and finds every lantern-amber line: a box-shadow ring, an inset box-shadow, a border, an outline, an SVG rect
or ellipse stroke, words lit with the CSS Custom Highlight API, and click rings. For each highlight it takes the middle
of its longest fully drawn run (full opacity, line drawn in, scale settled) and finds its target by hit-testing a grid
inside the line: HTML when text or painted elements lie there (only what is on top, in the highlight's own window), a
picture when only a picture does. For an HTML target it measures the gap on each side.

| Flag | What |
|---|---|
| UNEVEN | the four gaps differ by more than 2 px |
| GAP | a gap outside 6 to 10 px (the rule's 8) |
| OVERLAP | a gap under 0: the line on its target |
| DRIFT | a gap moving more than 2 px while fully drawn (the line not in its target's own transformed layer) |
| CLIP | the line cut by an ancestor or the frame by more than 1 px while visible |
| TEXT | other text under the line |
| STROKE | the line not 2.5 ± 0.3 px as rendered |
| RADIUS | the inner corner not the target's radius + 8 (± 2.5 px) |
| EMPTY | nothing under the highlight |
| RING | a click ring showing for more than 0.45 s |
| PTEXT | (picture targets) a line of the picture's own text under the frame's line |
| PGAP | (picture targets) the picture's text inside the frame closer than 5 px to its inner edge |

- **Picture targets** (3 Dec): pass 2 writes a 4K crop of every highlight at its moment, paints the frame's own line
  out in the colour just inside it (Apple Vision read a line beside text as a letter), and reads the crop's text lines
  with `tools/textbox`. Only lines Vision read as two or more letters or digits, or shaped like a line of text, count:
  it also finds a bollard light or a lamp's stem as a "text region".
- **Output** in `fx/highlights/`: `highlights.md`, `.tsv`, `.json`, a 4K crop each in `crops/`, labelled contact sheets
  per chapter in `sheets/`. Exit 1 if anything is flagged.
- **What it misses**: `::after` pseudo-elements, inset lines under 1 px, and SVG targets (read as EMPTY). Look at those
  by eye.
- **Its first runs** showed K's 2.5 px border drawing 2.0 px, the product and GitHub frames 5.5 px from their targets
  (the inset line drawn inside the gap instead of outside it), and a sentence cut by its card.
- **Read the crops at 1080p scale**, never the sheets, to judge a gap: each tile of a sheet is scaled differently.

### On the rendered file

| Check | Command | What it catches | What it found on this film |
|---|---|---|---|
| Freeze | `node tools/freeze.mjs out/x.mp4` (or `--render`) | stretches over 1 s where the picture doesn't change (ffmpeg freezedetect, n 0.0008) | 17 holds of 1.0 to 1.8 s in draft 4: converged 4K takes sit perfectly still between taps. Fix: every UI clip pushes 0.3 % a second from its cut, to 1.04× at most |
| Flicker | `node tools/flicker.mjs out/x.mp4 [--every 2]`, then `python3 pod/scratch-tools/flick-sheet.py out/x.mp4 <prefix> t1 t2 …` | per-frame noise: blocks where the change over two frames is not about twice the change over one (d2/d1 under 1.35). The sheet puts frame n beside its one- and two-frame differences (×6): real motion's two-frame difference is about twice the one-frame; noise is the same in both | the jittering trees of draft 3 (app clips captured before the engine's refinement converged). **Look at every flag at full frame rate**: a draft 6 flag dismissed from coarse strips was real flashing. Draft 9's 17 flags were all real motion (pushes, scrolling text, cuts) |
| Strays, one file | `node tools/strays.mjs out/x.mp4 --chunks fx/render9` | every frame scanned at 256 × 144: FLASH (1 to 4 frames unlike the frames on both sides), DOUBLE (two whole-frame jumps within 3 frames), EDGE (a chunk's first or last frames stepping far from the motion around them), RED (red pixels: the film has none) | a 3 % zoom snap between the first two frames of all 28 full-frame scenes; one frame of the old page at the new scroll in h-rd2b; the code causes in `engine.md` §3. Make a 2 s clip of each and show him |
| Strays, every chunk | `node tools/strays.mjs --scan fx/render10 [--jobs 2] [--decoder vt\|sw]` (before every mix) | only the near-certain kinds: **red** (red by hue jumping from none), **flash** (a region changing for 1 to 2 frames and coming back, the same wrong picture twice), **start** (a chunk's first 1 to 2 frames off the steady picture after them), **border** (the backdrop swap). Prints each glitch with its film time, writes `.strays/glitches.json`, and `GLITCHED a-h3,…` (render.mjs --scene's list, exit 1) or `CLEAN`. Caches per chunk | draft 8: 12 of 122 chunks (7 pod GPU glitches, 5 entry-zoom snaps already fixed), no false positives, 5.5 min. Draft 9: one code stray, fixed, then CLEAN. A glitch at the same frame after a re-render is the scene's code, not the GPU |
| Frame grid | `python3 pod/scratch-tools/verify9.py fx/render10 <film end s>` | each chunk's mp4 holds the frames its JSON says, at 3840 × 2160 and 60 fps, and the chunks tile the film with no gap or overlap, ending at the film's end | exact on draft 9 |
| Backdrop scan | `python3 pod/scratch-tools/chunk-scan.py <mp4> …` (the backdrop's level on the frame's border, every frame; now `strays --scan`'s border kind) | a backdrop that alternates between two states on alternate frames | draft 8: 23 chunks rendered with their backdrop swapping every other frame (whole scenes, their first 0.65 s, or one frame at their start) on the pod at high concurrency. Re-rendered at 3 jobs with a 1-job retry (`pod/job-d8-60-fix.sh`), then scanned again. Draft 9 rendered with `--strict` had none |
| Silence | `ffmpeg -i x.mp4 -af silencedetect=n=-45dB:d=1 -f null -` | silence over 1 s | none since the stem |
| Format | `ffprobe` | 3840 × 2160, 60 fps, BT.709 (primaries, transfer, matrix), length = voice + tail | — |

**Every candidate is looked at frame by frame** (`stills.mjs` at the frame, or ffmpeg at the frame) before it is
called a defect or dismissed. His eye catches what scans and judges miss: stray frames, clipped highlights, synthetic
sounds.

## 3. The RunPod render (`film/pod/`)

Price first and wait for his typed "render". About $2 to $3 a full 27-minute draft at 4K60.

**The pod**: secure RTX 4090 (about $0.89 an hour), image `runpod/pytorch:1.0.2-cu1281-torch280-ubuntu2204`, 70 GB
disk, port `9100/http`, env `NVIDIA_DRIVER_CAPABILITIES=all`. Create it with the RunPod MCP (`create-pod`).

**The boot** (`boot-hash.sh`, sent gzipped and base64'd as env `BOOT`): installs ffmpeg, Node 22, and Playwright with
its Chromium in about 40 s; starts a small file drop on port 9100 (`PUT /up/<path>`, `GET /dl/<path>`, `GET /ls/<dir>`);
then runs every job script that lands in `/workspace/in/`. The drop checks an `X-Token` header **by its SHA-256 hash**
(env `UPHASH`), so the token itself never goes through a tool call or a pod setting. The token lives in a git-ignored
file beside `p.sh`. Never print it.

```json
{"entrypoint": ["/bin/bash", "-c"],
 "cmd": ["echo $BOOT | base64 -d | gunzip > /boot.sh; bash /boot.sh; mkdir -p /workspace; nohup python3 /srv.py > /workspace/srv.log 2>&1 & bash /drv.sh > /workspace/drv.log 2>&1; sleep infinity"]}
```

**The steps**:

```bash
cd film/pod
POD=<id> ./p.sh ls in                                   # wait until the drop answers
./upload-d7.sh <id> <scratch dir>                       # film/ in 300 MB pieces with retries (the proxy refuses ~500 MB+):
                                                        # code (no fx, out, cam-src, judge, logs, tokens), fx/s, fx/cam, one tar per fx/m key
POD=<id> ./p.sh job d7-10 job-d7-10-unpack.sh           # unpack, check the bundle, pick the GPU, render 2 test scenes
POD=<id> ./p.sh log d7-10                               # expect "ANGLE vulkan" and "TEST exit 0"
POD=<id> ./p.sh job d9-40 job-d9-40-film.sh             # chapters a…l into /workspace/out/render10 with --strict --tiles,
                                                        # a done marker each (a re-queued job carries on), then the strays
                                                        # scan of every chunk; prints "JOB OK"
./get-d7.sh <id> out/render10 ../fx/render10            # download every file whose size differs, with retries
                                                        # (scratch-tools/fetch10.sh fetches each chapter as it finishes)
python3 scratch-tools/verify9.py ../fx/render10 <end>   # the frame grid: "OK"
```

- **The GPU**: the unpack job tries ANGLE backends (`vulkan`, `gl-egl`, `gl`) with `pod/gl.mjs` and keeps the first
  that reports the NVIDIA renderer. Vulkan needs `--enable-features=Vulkan --no-sandbox`. The tools read `F3_ANGLE`,
  `F3_ARGS` and `F3_PW_REQ`.
- **`--strict`**: every compositor stage finished before each frame is captured. Without it, draft 8's pod drew
  backdrops, labels and chips wrong in 30 chunks (glass labels as red blocks, a picture blank or the backdrop bright on
  a chunk's 2nd frame, the backdrop swapping every other frame in 23 chunks), frames that drew steady on the Mac. Draft
  9 rendered the whole film with `--strict --tiles` at 6 jobs and scanned clean.
- **Concurrency**: chapter e's page crashed at 12 workers. The film job renders at 6 with a watchdog (a render that
  stays after `RENDER_DONE` is killed) and one retry at 3 jobs for any failed scene. Speed: 54 ms a 4K frame at 10 jobs
  on 32 vCPUs (first run), 42 ms on draft 4.
- **The scan on the pod** (`job-d9-40-film.sh`): `strays.mjs --scan` with software decode (no VideoToolbox on Linux);
  glitched chunks are rendered again at 2 jobs, up to twice; a chunk still glitched after that is listed for a look on
  the Mac. **A chunk the scanner can't read is a scanner failure, not a glitch: report it and never re-render on it.**
  Draft 9's pod scan failed on all 122 chunks in seconds and the job began rendering the whole film again; it was
  stopped, the pod deleted (the chunks were already downloaded), and the chunks scanned on the Mac with
  `node tools/strays.mjs --scan fx/render10`.
- **Verify**: every chunk has its `.mp4` and `.json` (frames, times, clock). `mix.mjs` checks the JSON before
  joining, and the frame counts must match the scene list.
- **Then delete the pod** and report the real cost (draft 6 about $1.80; draft 7 2 h 34 min, about $2.30; draft 8
  1 h 45 min, $1.93, plus $1.13 on a fresh pod to re-render its 23 glitched chunks at 3 workers).
- A fix render re-renders only the changed scenes into a new folder (render9b) and the mix takes them over the old
  chunks. Draft 9's two one-scene fixes (a stray at a cut, a label under a picture) were small enough to re-render on
  the Mac with `--strict`, then scanned again. Anything heavier goes to the pod.

## 4. The mix, the review copy, delivery

```bash
node tools/mix.mjs --all --sfx --render fx/render10 --out out/<film>-draft10-4k60.mp4
ffmpeg -i out/<film>-draft10-4k60.mp4 -vf "fps=30,scale=1920:1080:flags=lanczos" -c:v libx264 -crf 21 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 160k -movflags +faststart \
  out/<film>-draft10-1080p30.mp4
cp out/<film>-draft10-4k60.mp4 "$HOME/Downloads/<Film> - draft 10 (4K60).mp4"
cp out/<film>-draft10-1080p30.mp4 "$HOME/Downloads/<Film> - draft 10 (1080p30).mp4"
cmp out/<film>-draft10-4k60.mp4 "$HOME/Downloads/<Film> - draft 10 (4K60).mp4"
```

- Replace the previous draft's files in Downloads (he always opens the newest), and tell him in one or two lines what
  changed and what nobody watched or heard.
- A phone copy under 30 MB (`compress-video`) by `SendUserFile` when he's away.
- The 1080p30 copy is also what the judges watch.
- Clear superseded render chunk folders and drafts once the new mix is checked (his disk rule). A 26-minute draft's
  chunks are about 3 GB.
