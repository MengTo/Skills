# 6 · The person on camera

A face carries trust. It is there from the first second, then 25 to 30 % of the film, always whole sentences, always in the same place. The first sample you show already has it.

## The box

- One square, bottom right: 320 × 320 at (1456, 652), radius 22, soft shadow, no border. Set it once in `film.config.json`. It never moves and never changes look.
- The clip's **full height** fills the square and only the sides are cropped. No zoom onto the face.
- It comes in on the line's first word (0.45 s) and leaves after its last (0.35 s), or before the clip ends. It never holds its last frame.
- Nothing is drawn over it and nothing readable is under it. When a scene needs that corner, its window makes room: `cam: 'beside'`.
- A full or half frame (`cam: 'full'`, `'half'`) is for the sign-off and one or two moments in the film.
- **Never** graded, filtered, relit, retouched, warped or re-animated. Not even when a test scores higher.

## Which lines

Mark paragraphs `[CAM]`, or list phrases in `film.config.json` → `camera.spans`: `[{ "key": "K1", "from": "a phrase", "to": "another phrase" }]`. `build.mjs` prints the share. Choose: the promise, each step's first line, every tip, the honest parts, the end. For more share, look through the finished cut for sentences whose lower right corner is quiet, check each candidate on a few frames with the box drawn on, and keep those of 4 s or more.

## Real footage

Best. 1080p or more, eyes near the lens, soft light, a background of their own, one look for the whole film. Record all `[CAM]` lines in one sitting, two takes each, with the voice track playing in an ear if the narration was made first.

```bash
mkdir -p fx/cam/HT2 && ffmpeg -i takes/HT2.mp4 -vf fps=25,scale=1920:-2 -q:v 3 fx/cam/HT2/%05d.jpg
echo '{ "fps": 25 }' > fx/cam/HT2/cam.json      # "start": film seconds, if it does not start with its paragraph
```

## An AI twin

Only of the creator, only with their own account and yes, and labelled as synthetic where the platform asks.

1. **Train it on real footage**: 2 to 3 minutes of one continuous, calm take, looking at the lens, 1080p. Twins made from generated stills "don't look like me".
2. **Drive it with the film's own sound**: `voice/cam/<KEY>.wav`, cut from the track by `voice.mjs join`. Then nothing can drift. On HeyGen Avatar 6: 1080p, 16:9, motion expressiveness "less". It is paid by the second.
3. **One test line, approved, before the batch.** Price the batch first.
4. **Check every clip**: the mouth within about 0.1 s of the sound; the face inside the square for every frame; eyes open; hands that do not count something the words do not say; the length within 0.45 s of the line (clips come back 0.1 s short: pad the sound by 0.3 s).
5. **End the box before a big toothy grin.** Grins sit on certain words and come back in every take; re-rolling does not move them.
6. Played forward, once, at its own speed. No back-and-forth to fill a pause: put the pause in the sound first.

Until clips exist, a labelled stand-in holds the place while you work. `render.mjs` leaves it and every preview label out unless you ask for `--draft`, so a file you hand over never has one. The corner is then simply empty: say so.
