# Judges, fix rounds, evals

## Running judges

After `check.sh` passes, `scripts/sheets.sh DIR CUT` writes `DIR/judge/CUT/`: `overview.jpg` (a frame every 1.5 s),
`strip-SECTION.jpg` (6 frames across each section) and `mid-SECTION.jpg` (full frames). Write `DIR/judge/BRIEF.md`
from the rubric below plus the script and what each scene must show, then run 2 or 3 judges as Agent calls
(the strongest model, high effort, read-only), each told only: read BRIEF.md, look at every picture,
score each line out of 10 with the frame it is judging and the exact fault, no praise. Give them the pictures and
the brief, never your own opinion or the last round's scores. Average per line; any line under 8 gets a fix round;
re-judge only after a real change. Crop a doubt to full size (`mid-*`, or `compose.py stills`) rather than argue it.

## Rubric (one score each, out of 10)

1. **Cover and hook**: frame 0 works as a thumbnail with the sound off (the title, the result moving, the face calm);
   the hook says the result in the first 3 s.
2. **Each technique clear from the picture alone**: with the sound off, could a viewer say what technique 1, 2, 3, 4 is?
3. **The whole page and the push-ins**: the full-width page is shown before any close view; push-ins go straight at
   the object, smooth, never past the take's pixels, nothing cut off at the edge.
4. **Captions**: word by word on the voice, in spoken order, never a lone small word, never over page text, inside 3:4.
5. **Prompts, notes and scores**: typed in step with the voice, readable at phone size, real (from the logs).
6. **The twin**: eyes on the lens, mouth on the words, calm, hands in frame, no artifacts, the seam clean.
7. **Type and finish**: Apple-level type (sizes, weights, spacing), no glare, no muddy blacks, no clutter.
8. **Sound**: the voice clear and steady, music under it, effects on what is seen, no silence.
9. **Ending**: the ask is plain (the keyword, or where the full video is) and stays up long enough to act on.

## What the example's rounds found, and the fixes

| Fault the judges named | Fix |
|---|---|
| Cover: a grey, still umbrella | Frame 0 already rippling (a first hover at 0.12 s), title over it |
| Captions over the page's own text | Fade the lower sections in the take (`lower`), melt the hero's lower edge in the scene |
| Black lower half during a push-in | Melt only once the camera starts, and move the melt line with the push (`melt` 4 values) |
| A lone "And" on its own page | `fix` the word onto the next page |
| "4. When" read wrong | `fix` the numeral and the next word |
| The gauge turned its back to camera | Keep the pointer off objects that face it |
| A faint press wave | Replaced by a stronger demo of the same idea (the type notes) |
| Glare in close views | `tone: true` |
| The tree re-formed mid-scene | One continuous hover path, particle size eased on the words |
| "and" and "plus" lines overlapping on the ending | Sub-lines with their own word indices and y |
| The twin's crop cut the fingers | Fixed crop (`twin_x` 100) |
| Picture and live page hard to tell apart | "Picture" and "Live page" tags, the page rising in its own band |
| Picture pairs too fast to read | Pairs at 0, 2.1, 3.62 s, the pick at 6.7 s |
| His note: only the 3D was shown | Every demo starts on the whole full-width page |

Checks that caught things: Whisper dropped "write a short one" at its 30 s window (it was there, on the segment
alone); the colour tags read "unknown" until the `h264_metadata` bitstream filter and `x264-params` were added; the
twin's frame 0 was mid-word with eyes off camera until the 0.4 s lead and the motion prompt.

## Eval data

Judge rounds are good eval data: keep one line per round (the brief, the frames, each judge's scores and notes) and one
per fix (what changed, before and after, pointing at the round it answers) as JSONL, if your tools collect evals.
Keep data from client or sponsored work restricted and out of public repos.
