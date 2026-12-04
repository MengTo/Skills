# Sound: the voice, a few real sounds, the room, the mix

No music unless he asks for it. The voice carries the film. Under it sits a real room tone, so no gap is digital
silence, and a few real sounds where something happens that a viewer should notice without looking.

## 1. How it got here (his notes)

| Version | What it was | His note on it |
|---|---|---|
| v7 (draft 7; draft 8 kept it) | 200 sounds, one every 8.4 s, from the Saltmere kit: a key and a swish on every send, a pop on every window, a knock on every card, a tick on every highlight, a swell on every chapter break | "We have some sound effects issues, like this one … kind of off, kind of synthetic." (d-gh1, about 6:12) "make sure to redo all the sound effects using Earshot skill." |
| v8 (draft 9) | the same plan, every sound a new take of a public-domain recording made with `earshot make` (48 takes, all read "real or pro-produced"), 225 sounds | "did you fix the sound??", "the soundfx. you're supposed to use earshot skill" |
| v9 (2 Dec) | the earshot **skill's** rules, not only its recordings: 32 sounds and the room | (waiting for draft 10) |

**The lesson: use the skill, not only its tool.** earshot read v7's swish, window pop, landing knock and scan shimmer
as made in code (p_real 0.04 to 0.41), and those were the loudest sounds in the stem (sends 26 dB under his voice, real
keys 35 to 37). v8 made every sound real but kept a sound for everything that moved. The skill's first rule is that
most moments get none.

## 2. The rules (v9)

- **Most moments get none.** A sound only where something happens that a viewer should notice without looking, and
  only that thing's own sound.
- **Kept**: his prompts sent (one Return on a laptop keyboard: earshot's `keyboard/laptop`) and pointer presses that
  change something (a mouse click: `click/mouse`). This film: 22 sends and 10 clicks, 0 to 6 a chapter, one every 0.9
  minutes on average.
- **Silent**: windows, rows, cards and pictures landing, scans, highlight ticks, every typed line (they happen by
  themselves), the camera's pull back, chapter swells and the end whoosh (whooshes on cuts), and checks going green.
  There is no real recording of a check passing, so it stays silent rather than get a stand-in. A paper slide or a
  card dealt is not what a window sounds like.
- **The room under everything**: a quiet room tone ("the quiet sound of an apartment with the windows closed",
  `room_tone/quiet`), high-passed at 100 Hz to drop its hum, about -55 dBFS RMS, never ducked. The chapter breaks and
  the end hold a room, not digital silence: the voice alone has 12 gaps over 1 s, the mix has none.
- **Never on a word's attack.** A sound from 30 ms before a word starts to 90 ms after it moves just off it (11 moved in
  v9, by -0.04 to +0.09 s).
- **Levels by each take's own loudness**: sends 22.5 to 33 dB and clicks 27 to 30.5 dB under his voice. Each role's
  takes rotate in a seeded order (a hash once played one take 17 times out of 32).
- **Every time comes from his words**, through the anchors the scene code uses (`A(phrase, nth, k)`, `F3.after`,
  `IL.para`, the composers' typing clocks), read from the scene file named in each row. Each kept moment is listed by
  scene and what (`plan.py` `KEEP`, each with its reason), so a re-timed film keeps the same moments. Nothing is placed
  from a frame of a draft.
- **A moment drawn later than its cue moves to the frame it is drawn on.** A frame check of draft 8 moved six (d-gh1's
  browser +0.45 s, f-ma1b's typing +1.3 s: it sounded before the session landed).

## 3. The kit (`sfx/`)

```bash
sh sfx/rebuild.sh                           # takes → cue plan → stem
sh sfx/rebuild.sh --test                    # plus a test mix through mix.mjs's own audio graph and an audition
<earshot's python> sfx/tools/review.py      # earshot's own review of the test mix
```

1. `tools/make-earshot.py`: the takes, from `tools/earshot-spec.json` (each a design and a seed), rendered by `earshot
   make` (the same file for the same design and seed) into `sounds/takes/es/` with a lock file. Its readings go in
   `tools/earshot-readings.json`. No network, nothing bought.
2. `tools/plan.py`: the cues → `cues.json` and `cues.md`. `cues.md` is the readable plan: why so few, every take with
   what earshot heard in it, every sound with its time, scene, what, why it sounds, the code it is timed from, its take
   and gain, and every moment now silent, by kind.
3. `build-stem.py` → `film/out/sfx/sfx-stem.wav`: stereo, 48 kHz, 24-bit, the film's exact length, **ducked 9 dB under
   the spoken words**, the room bed under all. `STEM=path` writes it elsewhere.
4. `--test`: `tools/testmix.py` mixes voice and stem the way `mix.mjs` will, then reports integrated loudness, true
   peak and `silencedetect n=-45dB:d=1.0`; `tools/audition.py` cuts clips to listen to.
5. `tools/review.py`: earshot's review. **Sync** (each sound's onset against its moment), **describe** and **realness**
   of each sound in place, the **room** under the longest gap without words, **masking** (each sound's loudest 50 ms
   against his voice's loudest 50 ms within 1 s, and any overlap with a word), and the whole mix **measured** and
   **critiqued**.

The film, v9: every take "real or pro-produced" (keys 0.98 to 0.99, clicks 0.99, room 0.90); in the stem each key read
0.96 to 0.99 ("a single mechanical keyboard key press", "an enter key press") and each click 0.81 to 0.93 (one raised
2.5 dB after it read uncertain at 0.75); 32 of 32 within 40 ms of their moment (median 15.5 ms).

Keep the old stem beside the new one (`sfx-stem.v8.wav`) until he approves the new one, and put short before/after
clips of the changed moments in a Downloads folder for him.

## 4. The mix (`film/tools/mix.mjs`)

```bash
node tools/mix.mjs --all --sfx --render fx/render10 --out out/<film>-draft10-4k60.mp4
```

- The rendered chunks joined in film order by stream copy (BT.709 tags kept), the voice cut to the same span, every
  `F3.sfx` cue placed, the stem summed under the voice at `--sfx-gain` (0 dB), then one loudness pass.
- **-14 LUFS integrated, true peak at or below -1.5 dBTP** (this film: -1.8 to -2.0), AAC 48 kHz 256 kb/s.
- With no voice yet it puts in a silent track and says so.

## 5. Export sound checks

- `silencedetect n=-45dB:d=1`: nothing. The room covers the voice's gaps (12 of 1.04 to 1.13 s at chapter breaks),
  which were silent before the stem existed (draft 5).
- Loudness -14.0 ±0.3 LUFS, true peak at or below -1.5 dBTP.
- Every sound read real by earshot and within 40 ms of its moment.
- Every paragraph heard: transcribe the mix and match paragraph by paragraph.
- Listen in full at least once before you call sound done. Say plainly if nobody listened.
