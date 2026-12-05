# Layout, camera and the text layer

## The frame

1080 × 1920 at 60 fps. All text lives in **y 240 to 1680** and x 56 to 1024 (the 3:4 middle a feed crop keeps);
`safe.mjs` checks every third frame.

- **Camera scenes** (hook, middle, ending; `pane`): the page in the top half (1080 × 960, a 1440 × 1280 take), the
  twin in the bottom half (the middle 1214 × 1080 of the 1080p twin clip at `twin_x`, 266 by default; 100 kept the ending's
  hands in), hard edge at y 960. Captions sit on the top half's bottom line (`cam`, bottom y 928), over a dark shade.
  `melt: [y, h]` darkens the top pane smoothly above row y (the hero's lower sections out of the way), `[y, h, at s,
  new y]` moves that line with a push-in.
- **Demo scenes** (`full`): the 1440 × 2560 take fills the frame; captions sit low (`demo`, bottom y 1612) over a
  soft shade. `edge` (CSS y of the hero's lower edge) melts the page below it away, from `soft` seconds, before a
  push-in; `tone: true` softens bright glows as the view closes (a phone shows glare harshly).
- **custom**: `DIR/scenes.py` `fn(kit, scene)` returns `f(n)`. The example's `pictures` scene (example/scenes.py):
  concept pictures as rounded cards in pairs over a blurred wash, one picked with a ring, the live page rising under it.

## Camera keys

`[seconds, centre x, centre y, width]` in the take's CSS px; `[seconds, "FULL"]` is the whole page. Between keys the
width eases on a log scale with minimum-jerk timing and the centre follows the width, so a push goes straight at its
target. Two keys a hair apart (4.349, 4.35) make a cut. The view is clamped inside the page. Habits that judged well:

- Hold the whole page 1 to 2.5 s (the viewer reads the layout), push in over 1.5 to 2 s to about half width
  (720 to 1040 of 1440), drift a little (a few px of width) while the effect plays, come back out for the next idea.
- Push only after the labels and lower sections have faded (in the take) and the edge has melted (in the scene).
- Never past the take's own pixels: at DPR 2 a 720 CSS px wide view is 1440 real pixels for 1080 out.

`cutto: [take, frame]` switches to a second take at that section frame (the hook's tree after the umbrella).

## short.json "text"

```json
"text": {
  "show": {"One,": "1.", "Two,": "2."},                 // a spoken word shown differently, everywhere
  "fix": {"s4:1": "4.", "s2:21": "And"},                 // one word in one section, by its index
  "pages": [["hook", "cam", [["l", [5,6,7]], ["b", [8,9]]]],     // light line, bold line; indices from timeline.py
            ["s2", 1380, [["l", [6,7,8,9,10]]]],                  // a number is the page's bottom y (above a chip)
            ["end", "cam", [["l", "0-3"], ["b", [4,5]]], {"cut": "yt"}]],
  "chips": [{"sec": "s2", "idx": "11-20", "words": "When I hover the tree, it should turn into particles",
             "y": 1398, "lines": 2, "hold": 7.1, "last": 6.52}],  // typed on its words' times; at: [a, b] types evenly instead
  "notes": [{"sec": "mid", "html": "Minimum font size should be 11 pixel", "y": 634, "a": 5.14, "b": 6.2, "fade": true},
            {"sec": "s4", "file": "hover-particle-dissolve", "sub": "Saved as a skill", "y": 1206, "a": 4.42, "b": 5.0}],
  "score": {"sec": "s3", "top": 1196, "from": 1.6, "values": [["9.1", 1.6], ["9.8", 6.1]], "label": "out of 10", "sub": "its own review"},
  "cover": {"until": 131, "logo": "codex.svg", "title": "Astra 6.2", "sub": "How I made this realistic landing page"},
  "ask": {"cut": "ig", "top": 584, "lead": "Comment", "word": "SKILLS", "idx": [0, 1],
          "subs": [["and I’ll send you the 4 skills", [2,3,4,5,6,7,8], 806], ["plus the full video.", [12,13,14,15], 868]]}
}
```

- A page shows from its first word (2 frames early) until the next page of its section; each word rises 22 px and
  un-blurs over 13 frames. Two to three lines, 3 to 6 words a line; a line wider than 900 px shrinks to fit.
- Never a lone small word on a page ("And"), never a number split from its noun: move the word with `fix` or regroup.
- Numerals: "One," shows "1." through `show`; "4. When" needed a `fix` so the number and the next word read right.
- Chips are the creator's real prompts, typed letter by letter in step with the voice, then the send button presses. A long
  prompt gets `lines: 2`; a skill call (`Use hover-particle-dissolve`) types evenly with `at`.
- Notes are the creator's short follow-up notes, shown as they are said; `fade` for notes that leave before the section ends.
- The cover (frame 0 to `until`) is the thumbnail: the tool's logo (a real logo file), the model or project name
  big, one plain line under it, over the hook's first page frame. It must read with the sound off.
- Curly apostrophes everywhere (done for you); a lone "1" gets a hair of space after it.
