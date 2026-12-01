# Checks, the RunPod render, the mix and delivery

## 1. Running checks on a shared Mac

- Other sessions share the machine and the folder. Run every tool from `film/`, **one at a time, under one lock, at
  low priority**:

```bash
L() { lockf -k /tmp/<film>-tools.lock nice -n 10 "$@"; }
```

- While iterating, use `--dpr 1` and a few targeted stills (`stills.mjs t1 t2 …`) rather than whole-chapter sheets.
- No renders on the Mac. Check `df -h /` before big writes, and never delete files you didn't make.
- All tools use Playwright's bundled Chromium (`channel: 'chromium'`), never Chrome. The page uses the GPU through
  `--use-angle=metal` on the Mac and `vulkan` on the pod.

## 2. The checks

### On the page, before a render

| Check | Command | What it catches | Bar |
|---|---|---|---|
| Syntax | `for f in ch-*.js; do node --check $f; done` | a broken chapter file | clean |
| Anchors | `L node tools/anchors.mjs` | every `A('…')` phrase the voice doesn't say, per file; repeated phrases used without `nth`; scenes left out | 0 misses (Andon: 1,012 phrases) |
| Probe | `L node tools/probe.mjs --chapter d [--step 0.25]` | SAFE (text outside 144 / 108 px), PICTURE (text across a picture), CROP, SMALL (under 28 px), OVERLAP, FACE, GRADED, STILL (over 1 s), WINDOW (a window partly off frame), PANE, WINDOWS (two shells at once) | 0 issues per chapter |
| Sharp | `L node tools/sharp.mjs --max 1.05 [--chapter d]` | every picture, clip frame and capture drawn above its own pixels at 4K | 0 uses (Andon: 0 of 141 sources) |
| Incomplete | `L node tools/incomplete.mjs --chapter d` | a chip, strip or title on screen with part of its text still missing for over 0.6 s | clean |
| Stills | `L node tools/stills.mjs --every 2 --chapter d --dpr 1 --cols 8` (or `--every 0.5`, or times) | what only eyes catch: half-empty frames, captions out of order, clipped bubbles, highlights off target, logos misaligned | read every sheet |
| Motion burst | `L node tools/stills.mjs <t> <t+0.1> … ` across each beat's first second | pops, overlaps while moving, a capture caught mid-animation | eased, nothing pops |
| Order scan | the helpers' whole-film scan of every caption's word times | a word shown before the word before it, or before it is spoken | 0 (round 4: 275 frame-units → 0) |
| Test mix | `sh ../sfx/rebuild.sh --test` | loudness, true peak, silence | about −14.0 LUFS, under −1 dBTP, no silence at −45 dB / 1 s |

### On the rendered file

| Check | Command | What it catches | What it found on Andon |
|---|---|---|---|
| Freeze | `node tools/freeze.mjs out/x.mp4` (or `--render`) | stretches over 1 s where the picture doesn't change (ffmpeg freezedetect, n 0.0008) | 17 holds of 1.0 to 1.8 s in draft 4: converged 4K takes sit perfectly still between taps. Fix: every UI clip pushes 0.3 % a second from its cut, to 1.04× at most |
| Flicker | `node tools/flicker.mjs out/x.mp4 [--every 2]` | per-frame noise: blocks where the change over two frames is not about twice the change over one (d2/d1 under 1.35) | the jittering trees of draft 3 (app clips captured before the engine's refinement converged). **Look at every flag at full frame rate**: a draft 6 flag dismissed from coarse strips was real flashing |
| Strays | `node tools/strays.mjs out/x.mp4 --chunks fx/render9` | every frame scanned at 256 × 144: FLASH (1 to 4 frames unlike the frames on both sides), DOUBLE (two whole-frame jumps within 3 frames), EDGE (a chunk's first or last frames stepping far from the motion around them), RED (red pixels: the film has none) | a 3 % zoom snap between the first two frames of all 28 full-frame scenes; one frame of the old page at the new scroll in h-rd2b; red blocks and a backdrop flash that were pod GPU glitches. Make a 2 s clip of each and show him |
| Backdrop scan | a per-frame block diff of each chunk's backdrop region (strays.mjs EDGE covers chunk starts) | a backdrop that alternates between two states on alternate frames | draft 8: 23 chunks rendered with their backdrop swapping every other frame (whole scenes, their first 0.65 s, or one frame at their start) on the pod at high concurrency. Re-rendered at 3 jobs with a 1-job retry (`pod/job-d8-60-fix.sh`), then scanned again |
| Silence | `ffmpeg -i x.mp4 -af silencedetect=n=-45dB:d=1 -f null -` | silence over 1 s | none since the stem |
| Format | `ffprobe` | 3840 × 2160, 60 fps, BT.709 (primaries, transfer, matrix), length = voice + tail | — |

**Every candidate is looked at frame by frame** (`stills.mjs` at the frame, or ffmpeg at the frame) before it is
called a defect or dismissed. His eye catches what scans and judges miss: stray frames, clipped highlights, synthetic
sounds.

## 3. The RunPod render (`film/pod/`)

Price first and wait for his typed "render". About $2 to $3 a full 26-minute draft at 4K60.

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
POD=<id> ./p.sh job d7-20 job-d7-20-film.sh             # chapters a…l into /workspace/out/render8, a done marker each,
                                                        # so a re-queued job carries on; prints "JOB OK"
./get-d7.sh <id> out/render8 ../fx/render8              # download every file whose size differs, with retries
```

- **The GPU**: the unpack job tries ANGLE backends (`vulkan`, `gl-egl`, `gl`) with `pod/gl.mjs` and keeps the first
  that reports the NVIDIA renderer. Vulkan needs `--enable-features=Vulkan --no-sandbox`. The tools read `F3_ANGLE`,
  `F3_ARGS` and `F3_PW_REQ`.
- **Concurrency**: chapter e's page crashed at 12 workers. `job-d7-40-film.sh` renders at 6 with a watchdog (a render
  that stays after `RENDER_DONE` is killed) and one retry at 3 jobs for any failed scene. The draft 8 backdrop swap
  also went away at 3 jobs. Speed: 54 ms a 4K frame at 10 jobs on 32 vCPUs (first run), 42 ms on draft 4.
- **Verify**: every chunk has its `.mp4` and `.json` (frames, times, clock). `mix.mjs` checks the JSON before
  joining, and the frame counts must match the scene list.
- **Then delete the pod** and report the real cost (draft 6 about $1.80; draft 7 2 h 34 min, about $2.30).
- A fix render re-renders only the changed scenes into a new folder (render9b) and the mix takes them over the old
  chunks.

## 4. The mix, the review copy, delivery

```bash
node tools/mix.mjs --all --sfx --render fx/render8 --out out/<film>-draft7-4k60.mp4
ffmpeg -i out/<film>-draft7-4k60.mp4 -vf "fps=30,scale=1920:1080:flags=lanczos" -c:v libx264 -crf 21 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 160k -movflags +faststart \
  out/<film>-draft7-1080p30.mp4
cp out/<film>-draft7-4k60.mp4 "$HOME/Downloads/<Film> - draft 7 (4K60).mp4"
cp out/<film>-draft7-1080p30.mp4 "$HOME/Downloads/<Film> - draft 7 (1080p30).mp4"
cmp out/<film>-draft7-4k60.mp4 "$HOME/Downloads/<Film> - draft 7 (4K60).mp4"
```

- Replace the previous draft's files in Downloads (he always opens the newest), and tell him in one or two lines what
  changed and what nobody watched or heard.
- A phone copy under 30 MB (`compress-video`) by `SendUserFile` when he's away.
- The 1080p30 copy is also what the judges watch.
- Clear superseded render chunk folders and drafts once the new mix is checked (his disk rule). A 26-minute draft's
  chunks are about 3 GB.
