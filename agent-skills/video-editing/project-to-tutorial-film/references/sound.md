# 8 · Sound and music

Voice first, always. Effects are felt, music is missed when it stops, and neither is noticed.

## Effects

`node tools/sound.mjs` reads the cues the scenes declare and builds `out/sfx.wav`: each letter typed, each send, click, landing, scan, highlight and camera move, on its frame. `--list` shows them. In your own scenes: `F.sfx('land', 'a phrase')`.

| Kind | Level under a −16 LUFS voice | Rule |
|---|---|---|
| keys, spaces | −8 dB | about 11 a second, never two under 55 ms apart, quieter in app windows |
| send | −6 dB | one per send |
| click | −3 dB | under 70 ms |
| land, open | −5, −9 dB | under 250 ms; none for something that arrives with a cut |
| scan | −5 dB | at most one a second |
| highlight, number | −10 dB | at most two a second |
| whoosh | −18 dB | only on big camera moves, 4 s apart |

All of them drop 9 dB while words are spoken. Nothing plays over recorded clips, and nothing after the last word.

The sounds in `sounds/` are recorded-style foley from *earshot* (Leon Lin, MIT). Use real sounds: a synthetic blip, chime or shimmer is the first thing people hear as cheap. To add or replace, keep the file names (`land_3.mp3`); the `earshot` and `real-sound` skills can make, check and choose them.

**A game or an app keeps its own sounds.** Three ways, from its own files:

```js
F.sound('../game/audio/slam.mp3', 'it lands', { from: 0, dur: 1.2, gain: -6 });   // one file on a word
```

- `film.config.json` → `"sounds": { "nova": ["nova", -4, 0.3] }` adds a kind: the start of its file name in `sounds/`, its level in dB, the least time between two. Then `F.sfx('nova', 'a phrase')`.
- A long stretch: cut the recording's sound with its clip and let it play in the pauses.

Send the creator **one minute** to hear before you mix thirty.

## Music

Optional, and worth it over ten minutes. Plan it by chapter, one mood word each: curious, gentle, wide, focused, forward, warm, resolving. Ask for long instrumental takes, quiet and steady, no vocals, no drops, no silence (3 to 5 minutes each; AI music is a few cents to a few tens of cents a minute; check the licence covers a monetised video).

```json
// music.json
[ { "from": 0, "file": "music/opening.mp3" }, { "from": "step one is", "file": "music/build.mp3" } ]
```

`sound.mjs` sets every take to one loudness, changes section on the quietest moment within 6 s of the phrase (1.5 s cross-fade), carries on from a take's own 45 s mark when it is too short, keeps music 18 LU under the voice and 4 dB lower while someone speaks, and fades 3 s at the end.

## The mix

`mix.mjs` sums voice, effects and music and lands at **−14 LUFS, true peak under −1.5 dBTP**, in two linear passes, so nothing pumps. `--music -3` or `--sfx 2` moves a layer. Then `check.mjs` reads the file itself. Listen to the first 30 s, every music change, and the last 10 s.
