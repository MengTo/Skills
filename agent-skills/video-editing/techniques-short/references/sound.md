# Sound

## Voice

The creator's cloned voice (`digital-twin` / `create-ai-avatar` in this repo for making one): one paragraph per take, two
takes, the steadier kept, long pauses trimmed to natural lengths, levelled to -16 LUFS. Raw takes in `DIR/voice/raw`,
the kept ones as `DIR/voice/P.mp3`. A new hook later is just a new paragraph (the example's E).
`timeline.py` levels every paragraph to the first one.

## Mix (`mix.py DIR CUT`)

```json
"sound": {
  "kit": "../sfx/sounds/takes",                       // ROLE_1.wav, ROLE_2.wav ... (takes rotate, never twice in a row)
  "music": {"file": "../film/out/music/bed.mp3", "start": 0.62, "under": 15.5, "duck": 4.5},
  "typing": true,                                     // keys, return and send for every prompt chip, on its typing times
  "cues": [["scan", "hook", 0.62, -17], ["whoosh-in", "s2", 3.5, -17], ["hl", "s3", 1.64, -14]]
}
```

- Voice at -16 LUFS; music about 15.5 LU under it, ducked a further 4.5 dB under speech, faded in over 0.25 s and
  out over the last 1.1 s; effects 3 dB down and ducked 3.5 dB under speech; one gain to -14 LUFS, then a limiter
  that only catches peaks (true peak about -1.7).
- Use the long video's own music and effect kit when it has them (the short then sounds like the film). Otherwise
  make a kit with the `earshot` skill (one family: key, key-space, key-return, send, click, hl, scan, open,
  whoosh-in, whoosh-out, gen-arrive) and listen to it with earshot before using it.
- Cue what is seen: a scan as a page appears, a whoosh on a push-in, a highlight (`hl`) on each score, `gen-arrive`
  as pictures or notes land, `open` for a file card. An effect's onset lands on its time.
- No silence over a second except the end hold; check by ear-equivalent (`check.sh` lists silences).
