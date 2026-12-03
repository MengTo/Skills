# 2 · Make it this project's film

Saltmere's scenes, glass, type, motion, camera and voice carry over whole. The project brings its footage, its words, its colours and the picture behind everything.

## The colours

```bash
node tools/look.mjs ../project/index.html          # a page, web app or browser game
node tools/look.mjs captures/*.png                 # anything else: pictures or video of it
```

It writes `theme.css`. Only these change:

| Token | Take it from | Saltmere |
|---|---|---|
| `--stage`, `--stage-2` (the ground) | the project's darkest calm area, close to black. Never violet, never white | `#0a0a0a`, `#0e1430` |
| `--accent` (key words, the send button, rims) | the colour the project uses for what matters, light enough to read on the ground | periwinkle `#a5b9ff` |
| `--accent-2` (small mono labels, numbers) | its second voice | cyan `#4dd9ef` |
| `--tg-tint` (the glass) | the ground's colour, a little lighter, as r g b | `20 27 48` |
| `world.plate` (film.config.json) | a loop or still of the project with no text in it; it is blurred and darkened behind every scene | a dark creek |

Everything else stays: Geist and Geist Mono, the glass and its one-pixel rim (`engine/looks/glass.css`), the window with its see-through bar, every size and place. The project's own headline face, panels and buttons are on screen all the time anyway, inside its footage.

Labels cover something that matters (a game's health bar, an app's toolbar)? Move them all: `--label-x` and `--label-y` in `theme.css`. A light project still gets a dark stage, with its pages in windows.

**Check it:** put three of your frames (a full-frame demo, a prompt, the agent's window) beside Saltmere's. Same film, another subject? Good. Never copy another company's product as decoration.

## The shape

One film, one takeaway, four to six steps that really happened. Chapters are **questions** ("How do you make the boss feel heavy?"), 1 to 4 minutes each, 10 to 14 for half an hour. Every chapter has: a spoken question, the thing, a real prompt or change, what went wrong, one tip the viewer can use today.

| Minutes | Part | Holds |
|---|---|---|
| 0:00–0:50 | The thing running, its best moment, how long it took, what they will learn, one tease | no logo, no greeting, voice in the first second |
| –1:20 | Sponsor, if any: what it is, used once for real, how to get it | as demos |
| –2:00 | Who is talking, shown as work | one travelling camera over real things (`K.who`) |
| –2:30 | The steps, each with its own moving example | `K.steps` |
| 2:30–24:00 | The steps | the longest one is the thing people will talk about |
| –27:00 | How to keep it: skills, reuse, what it runs on | files on disk |
| –29:00 | What it took: days, prompts, cost, what still isn't right | numbers from the record |
| –30:00 | How to start today: four actions, one link | |

### By kind of project

| | Landing page | Game | App or tool | 3D, film or art | Plugin, library, workflow |
|---|---|---|---|---|---|
| Hook | load animation, the hero's trick, then it becomes a browser window | 4 to 6 s of the best fight, jump or view, with its own sound | the one task it makes fast, done in real time | the finished move, then the wireframe or the plates under it | the result before and after one command |
| Chapter order | pictures → hero → type and colour → sections → motion → media | feel (one move right) → world → character → enemy → interface → sound → performance | the problem → the first rough tool → the interface → the hard part → real use | reference → blocking → light → material → camera → grade | the pain → one command → inside it → a real use → make your own |
| "Cause, then effect" scene | prompt typed over the page | prompt typed over the same 3 s of play, before and after, synced | prompt over the same task, done again | prompt over the same frame, re-rendered | prompt in the agent window, files landing |
| Must show | the whole page at full width, then closer | controls on screen when a key is pressed; frame rate; a failed try | real data that is yours, every state | turntable, clay, wires, light groups | the real file, scrolling, with the lines lit |
| Captures | `capture.mjs`, one take per behaviour | `capture.mjs` for a browser game with a scripted run; a real 4K60 recording for a desktop game | the real window, 4K60, pointer drawn only for the click | renders, not screen recordings | terminal and editor redrawn from the real text |
| Teach values with | an inspector moving the page's own CSS | a slider moving the real constant while you play | a before and after count | the same shot with one light on | the diff |
| Weak without | close-ups of small details | sound. Record the game's own audio and use it under pauses | a real person's task | a still frame long enough to see | one copyable thing in the first five minutes |

Mixed projects take the column of what the viewer sees first.

**The first version** is worth filming in a game or an app: grey boxes that became a world are its best before and after. On a landing page, skip the first try and teach the order that worked.

**Games, more:** pick one move and make it the hero object (the swing, the dash, the door). Show a constant, not a claim: "the hit pauses for 70 milliseconds" with the pause at 0, 70 and 200 side by side (`K.custom`, three clips from the same seed). Keep fights short, one idea a clip. Hide debug text unless it is the lesson. Generated art and bought packs are named on screen. Never show another game's characters, names or footage as a reference.

## PLAN.md

One table, before any script: the answers, the takeaway, the chapter table (question · minutes · what the viewer sees first · the prompt or change · what went wrong · the tip), the list of takes to record, and what you need from the creator. Get a yes on this page. It is the cheapest place to change the film.
