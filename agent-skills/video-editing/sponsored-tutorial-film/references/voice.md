# The voice and its word times

The voice is the film's clock. Every scene, caption, cue and camera clip is timed from `film/voice/words.js`. Get the
voice right, and the word times exact, before building scenes on it.

## 1. Which voice

- **Andon: "Meng Webinar 13"**, an ElevenLabs instant clone of his Webinar 13 talk (27 Nov), on `eleven_v4`, no tag.
  He picked it from 30-second samples: "Yes, closer" (recipe `web3`). `web2`, the same voice without the EQ and
  compressor, got "Sounds like me".
- **Other films: "Meng v5"** (his DiffUI instant clone, `eleven_v4`, no tag), the Saltmere voiceover recipe. See
  `meng-digital-twin` (voice) for which clone is current and why.
- A new style or a new clone: three samples first, his pick in his words.
- Voice IDs live in the private tools, never in a public file.

## 2. The recipe (`voice/voice_line.sh "TEXT" OUT.mp3 [web3]`)

```
eleven_v4, speed 0.9 → flatten 0.8 (pitch contour) → pauses (question 0.7 s, stop 0.55 s, comma 0.35 s)
→ EQ matched to his webinar mic (×2) → compressor (−30 dB, 1.4:1) → loudnorm −16 LUFS, TP −1.5, 48 kHz
```

`TAKES` (default 2): it makes that many takes and keeps the one with the **lowest median pitch** (Praat via
parselmouth). The higher take usually sounds less like him.

## 3. The build (`voice/build_voice.py`)

```bash
python3 build_voice.py web3            # voice every paragraph with no finished take
python3 build_voice.py web3 H1 GH2     # (re)voice those paragraphs
python3 build_voice.py web3 --join     # only join finished takes into the film's voice files
```

Per paragraph:

1. The **spoken text**: the script's words with a few names written as said (the `SAY` table: three.js, Base44,
   version numbers, site names, REA, html-reel; `[N]` said "N").
2. `voice_line.sh`: two takes, the lower kept, finished.
3. whisper (`ggml-large-v3-turbo`) word times, and a **word check** against the spoken text. A mismatch gets one retry.
4. `align/KEY.json`: the **script's** words with times, so the film's phrases match the script, not the spelling the
   voice model needed.

The join writes `film/voice/voice.wav`, `words.js` (`window.WORDS = [[word, start, end], …]`), `segments.json`
(`{i, key, section, cam, start, end, text}`) and `cam/KEY.wav` for each `[CAM]` paragraph, which drives the twin.
Gaps: 0.35 s between paragraphs and 0.90 s at chapter breaks. The film ends 1.2 s after the last word.

**Re-voice one paragraph**: delete `voice/align/KEY.json`, run `build_voice.py web3 KEY`, `--join`, then from
`film/`: `node tools/script.mjs; node tools/segments.mjs; node tools/anchors.mjs`. Every scene moves with its words.

**Takes log**: `voice/logs/v7-takes.jsonl`. v7's 29 new takes passed pace, head and tail, silence and word checks, for
9,683 characters, inside the plan.

**A re-voice after his notes** (v8, 2 Dec): voice only after his OK of the new lines ("Yes, voice them"). Five
paragraphs, two takes each; C6 was voiced twice to change one word ("my" to "the": the skill it names is someone
else's). The film went from 26:12.6 to 27:33.9, the words were re-timed on the new voice (`realign_words.py --write`:
none under 40 ms, none inside a pause), and every scene after the new lines moved with its words. **A re-voiced
`[CAM]` line needs a new twin clip** from its new `cam/KEY.wav` (C6: $1.35 on Avatar 6 Turbo; a first clip made on the
audio with the wrong word, $1.30, was not used). Rebuild `judge/scenes.tsv` and the sound cues on the new times.

## 4. Word re-timing (`voice/realign_words.py`, 1 Dec)

The first `words.js` took whisper's segment-split offsets, which had three faults:

- a word after a pause started at the pause's **start**, 0.4 to 0.6 s early ("Three," at 104.91, heard at 105.50);
- two short words could share one instant (zero length: "I tap" at 7.14);
- inside long paragraphs the offsets drifted 0.4 to 1.3 s late ("swing." 534.14, heard at 533.59).

The fix, without changing a word, its count or its order:

1. Run each paragraph's span of `voice.wav` through whisper-cli with **DTW token times** (`-dtw large.v3.turbo`, flash
   attention off). A word's time is its first token's DTW time, less the film-wide lag of DTW behind a measured onset.
2. Match the heard words onto the spoken words with a sequence alignment, then fold them back onto the script's words.
   An unheard word is spread between its neighbours.
3. Run **silencedetect** (−38 dB, 0.12 s) on the same span and match each pause to its word gap (monotone, punctuation
   preferred). The word before a pause ends where the pause starts, and the word after it starts where the pause
   ends. No word starts inside a pause, and none has zero length.

```bash
python3 realign_words.py              # report only
python3 realign_words.py --write      # keeps the old file once as words.before-realign.js
```

Andon's result: same 4,346 words, none under 40 ms, none starting inside a pause, mean move 0.17 s, film end unchanged
(1572.64 s). **Then look at every scene whose beats moved.** Three were out of place after the re-time (d-c1's
caption over the board's lower row, f-ma5b's code card landing over the site mid-glide, g-r3's browser running off
the frame on its way out). Rebuild the sound stem and `judge/scenes.tsv` from the new times.

## 5. Beats on the heard word

The judges time beats against what they hear, within about 0.15 s. Two tools keep beats there:

- the re-timed `words.js` above;
- `ADN.on(phrase | [phrase, nth, k] | seconds)` in `ch-a.js`, which returns the heard time of a phrase so a card lands
  with its words, not before them ("03" and "04" came in about 0.5 s before the spoken number until this).

## 6. What to check by ear

- Pronunciation of names (fal, REA, product names). Ask him once about any that sound wrong.
- No sentence-opening "so" in two paragraphs in a row.
- Every paragraph heard in the final mix: transcribe the mix and match it paragraph by paragraph.
