# Sound: the voice, the effects stem, the mix

No music unless he asks for it. The voice carries the film. A quiet layer of interface and transition sounds sits under
it so no stretch is silent and every typed line, click and landing card has a sound.

## 1. The effects kit (`sfx/`)

```bash
sh sfx/rebuild.sh            # takes → cue plan → stem
sh sfx/rebuild.sh --test     # plus a test mix through mix.mjs's own audio graph (about 4 minutes)
```

1. `tools/make-takes.py`: the chapter and end takes, made from the last film's whooshes.
2. `tools/plan.py`: the cues → `cues.json` and `cues.md`. **Every time comes from his words**
   (`film/voice/words.js`) through the same anchors the scene code uses (`A(phrase, nth, k)`, `F3.after`, `BK.para`,
   the composers' typing clocks), read from the scene file named in each row. The chapter cuts come from
   `film/judge/scenes.tsv`. Nothing is placed from a frame of a draft.
3. `build-stem.py` → `film/out/sfx/sfx-stem.wav`: stereo, 48 kHz, 24-bit, the film's exact length, **ducked 9 dB under
   the spoken words**, peak about −20 dBFS.
4. `--test`: `tools/testmix.py` mixes voice and stem the way `mix.mjs` will, then reports integrated loudness, true
   peak and `silencedetect n=-45dB:d=1.0`.

Andon's kit used no network, no model and nothing bought: every sound is a take on disk from the Saltmere kit, or made
from one. That is also why some sounded synthetic (below).

## 2. The cue rules

- **A typed line is one sound** (a key as the line starts) **and its send** (a return key, then a soft swish 30 ms
  after). Never a key per word.
- **A send is sounded only while its composer is on screen.**
- **Never on a word's attack.** A sound that falls from 30 ms before a word starts to 90 ms after it moves just past it
  or just before the word (83 moved on Andon).
- **Clicks** with their release 50 ms after at −4 dB. **Opens**, **lands** (a card arriving), **done** (a result
  arriving), **ticks** (a highlight), a short **scan**.
- **A swell on every chapter break**, peaking 0.1 s before the cut. An exhale at the end, silent about 0.6 s after
  the last word.
- **Density**: Andon has 200 sounds (253 takes) in 26 minutes, one every 8.4 s outside the 12 chapter sounds.
- `cues.md` is the readable plan: every kind with its take and count, every chapter break with the last word's end
  and the swell peak, a per-minute table.

## 3. His note on draft 7, and the fix in progress

"We have some sound effects issues, like this one … kind of off, kind of synthetic." (d-gh1, about 6:12) "make sure to
redo all the sound effects using Earshot skill."

- Redo every effect with the `earshot` skill: design each kind (key, return, click, open, land, done, tick, scan,
  chapter swell) to sound like the real thing, audition each against the picture, keep the cue plan and its timing
  rules, rebuild the stem, run the test mix.
- For licensed real recordings instead, use `real-sound`.
- Listen to every kind in place before the mix. A cue that is correct by the numbers can still sound fake.

## 4. The mix (`film/tools/mix.mjs`)

```bash
node tools/mix.mjs --all --sfx --render fx/render8 --out out/<film>-draft7-4k60.mp4
```

- The rendered chunks joined in film order by stream copy (BT.709 tags kept), the voice cut to the same span, every
  `F3.sfx` cue placed, the stem summed under the voice at `--sfx-gain` (0 dB), then one loudness pass.
- **−14 LUFS integrated, true peak at or below −1.5 dBTP** (Andon: −1.8 to −2.0), AAC 48 kHz 256 kb/s.
- With no voice yet it puts in a silent track and says so.

## 5. Export sound checks

- `silencedetect n=-45dB:d=1`: nothing. The 0.9 s chapter gaps are covered by the swells. The 12 voice gaps of 1.04 to
  1.13 s at chapter breaks were silent before the stem existed (draft 5).
- Loudness −14.0 ±0.3 LUFS, true peak at or below −1.5 dBTP.
- Every paragraph heard: transcribe the mix and match paragraph by paragraph.
- Listen in full at least once before you call sound done. Say plainly if nobody listened.
