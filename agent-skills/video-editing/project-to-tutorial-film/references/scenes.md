# Scenes: what to show for each line of the script

Read this before you write a chapter, with the comment at the top of `engine/kit.js`. Find your line in the table, look its builder up in [scene-types.md](scene-types.md), copy the call, then change the phrases and the media keys.

- The stage is 1920 × 1080 px, drawn at 2× (3840 × 2160), 60 frames a second. Every px below is a stage px.
- `K.name` is a ready scene in `engine/kit.js`. `F.name` is a helper in `engine/film.js`.
- **Saltmere** is the example: a 31-minute film about how a 3D landing page was made, public on YouTube. "Saltmere 0:29" is a place to look.
- "The page" means the thing your film is about. [2.7](#27-what-stands-in-for-the-page) says what takes its place in a game, an app, a 3D film or a code library.

**Contents**

1. [Find the scene by the line](#1-find-the-scene-by-the-line)
2. [What every scene shares](#2-what-every-scene-shares): options, times, media, motion, the person, other kinds of project
3. The scenes themselves, with their values and calls: [scene-types.md](scene-types.md). Look one up there when you build it
4. [Transitions](#4-transitions)
5. [Rhythm](#5-rhythm)
6. [The first 60 seconds](#6-the-first-60-seconds)
7. [The last 60 seconds](#7-the-last-60-seconds)
8. [Composition rules](#8-composition-rules)

---

## 1. Find the scene by the line

"Up" is how long the scene stays. It may stay longer than 7 s only if something new fills the eye at least every 7 s: a cut, a new page in the window, or a camera move that lands on a new subject. Nearly all of them hand over by a hard cut on the first word of the next line.

| The line says something like | Show | Builder | Up |
|---|---|---|---|
| "so, this is …" (the first words) | the thing full frame, then its window, then its best moment | `K.hook` | 15 s |
| "it's one file", "four days, 250 prompts" | 3D objects in glass discs that act out the number, over the page | `K.objects` | 4 to 6 s |
| "most of them are one line" | two real prompts typed over close-ups | `K.lines` | 4 s |
| "in this video I'll show you" | from the page to the desk and in again | `K.desk` | 5 to 8 s |
| "near the end I'll show you something new" | the parts in a column, a new one grows in | `K.stack` | 10 s |
| "this video is sponsored by" | their page in the window, their thing used in the agent, the clicks to get it | `K.site`, `K.agent`, `K.dialog` | 33 s |
| "my name is", "I also made" | a tilted wall of real work, one camera | `K.who` | 30 s |
| "there are four steps" | each step's own moving example, one rail of names | `K.steps` | 4 to 23 s |
| "step two, the hero" | the subject, close, with one label | `K.chapter` | 5 to 12 s |
| the name of something you can see | full frame, one mono label that grows as it is said | `K.demo` | 3 to 14 s |
| "it runs in the browser", "in this menu" | in its own window, the camera inside it | `K.demo` + `url`, `zoom` | 5 to 14 s |
| "this one card" | one part alone over its own soft page | `K.demo` + `part` | 4 to 7 s |
| "I typed this", and something changed | the prompt bar over the page, then the change | `K.prompt` | 3 to 16 s |
| "I sent a screenshot and five words" | Codex, the pictures attached, the words typed | `K.agent` + `app: 'codex'` | 5 s each |
| "so the agent went and did it" | the run, replayed | `K.agent` | 6 to 20 s |
| "it made three pictures" | they wait as dots and arrive by a scan | `K.agent` + `images` | 5 to 14 s |
| "the prompt has five parts" | the long prompt, its parts lit one by one | `K.agent` + `marks` | 15 to 24 s |
| "go to settings, click Browse" | the dialog, one click a word | `K.dialog` | 8 to 12 s |
| "this is the file it reads", "these lines make that" | the file, its lines lit, what it makes beside it | `K.code` | 6 to 27 s |
| "it saved three files" | they land in the folder, then open | `K.files` | 12 s |
| "I made ten and kept one" | many, a scan, one stays lit and comes forward | `K.grid` | 3 to 10 s |
| "this picture became this page" | the two side by side | `K.pair` | 4 to 6 s |
| "and then it was real" | a hard cut to the live thing in the same framing | `K.demo` | 3 to 6 s |
| "before … after", "dark … light" | one line of light wipes across | `K.compare` | 4 to 7 s |
| "don't do this, do that" | two whole demos, or one that becomes the other | `K.dodont` | 6 to 16 s |
| "SVG or PNG?", "why does it stay sharp?" | zoom until one breaks | `K.sharp` | 16 s |
| "this gap", "this corner", "this font" | pins, gaps, angles and rings on the page | `K.marks` | 5 to 7 s |
| "thin, and pulled tight" | an inspector moves the real values | `K.values` | 3 to 11 s |
| "44 milliseconds apart" | the timing instrument | `K.timing` | 3 to 7 s |
| "too fast, too slow, right" | the same thing at three settings | `K.settings` | up to 7 s |
| "here is the site", "I look in three places", "somebody shared this" | real pages in one window, a post beside them | `K.site` | 5 to 18 s |
| "here are some I like" | a wall of examples the camera flies over | `K.wall` | 11 s |
| a real question, answered live | the question, the larger camera box, what they talk about | `K.live` | 18 to 43 s |
| a general line with nothing to show | a desk shot | `K.desk` | 2 to 5 s |
| something personal, a promise, a joke | the person, over a quiet demo | `[CAM]` in the script | 4 to 20 s |
| "what did it take?" | objects and glass cards with the numbers | `K.numbers` | 4 to 6 s |
| "everything I use is linked below" | one line over the room, the steps under it | `K.recap` | 5 s |
| the sign-off | the room, a title standing in it | `K.end` | 5 to 11 s |
| one idea you cannot show | words alone, less than once a chapter | `K.say` | 3 s at most |

**Pick in this order.** Can the line be shown happening? Show it. Was it typed? Show the typing and the change. Did a tool do it? Replay the tool. Is it a choice? Show both. Only then a file, a room, a number or a word.

---

## 2. What every scene shares

### 2.1 Options of every builder

`K.name(id, { … })`. The `id` is yours, and each is used once.

| Option | What it does |
|---|---|
| `from` | Required. The phrase the scene starts on. It stays until the next scene starts |
| `at` | The beats inside, by name: `at: { after: 'now look' }`. A row of things takes a list: `at: { items: ['one', 'two'] }`. A beat you leave out comes at the builder's own time |
| `chips` | `[[phrase, 'words', 'key words', until?], …]`. Short labels, lower left, on glass, one at a time. `chipsOff: phrase` ends the last one |
| `ptr` | `[[phrase, ['.css-selector'] or [x, y], click?], …]`. A pointer. Only when the scene is about the click |
| `zoom` | `[[phrase, rect or name or null, { fill, dur }], …]`. Camera moves. Works in `K.demo` and `K.agent`. A rect is in px of the picture as drawn: 1536 × 864 in a `K.demo` window, 1920 × 1080 full frame. Never tighter than 760 × 400 |
| `keys` | `[[phrase, 'Space', 'dodge'], …]`. A key cap on the word it is pressed, with what it does. For games and shortcuts |
| `marks` | `[[phrase, 'ring' or 'pin', [x, y, w, h], 'label', until?], …]`, in % of the picture. Works in `K.hook`, `K.demo` and `K.prompt` |
| `cam` | Where the person is: `'beside'`, `'half'`, `'full'`, `'corner'`, or `false` for hidden. See [2.6](#26-the-person-on-camera) |
| `mood`, `ground` | The moving ground behind: `mood: { plate, grains, field, dim }`, each 0 to 1. `ground: false` under a full-frame picture |
| `drift`, `exit` | `drift: false` stops the scene's slow slide. `exit: true` adds a soft fade at the scene's end; without it the scene ends on a hard cut |
| `css` | Extra CSS for this scene. Start every rule with `#id` |
| `chapter` | `'a'`, `'b'` … so the tools can draw one chapter |

All chapter files share one page. Put a scene's own constants inside `{ … }`, or two files that both say `const L` stop the film.

### 2.2 Times are phrases

```js
F.A('the first version')          // when the voice starts that phrase
F.A('the first version', 2)       // the second time it is said
F.after('the first version')      // when its last word ends
['two hundred', 1, -1]            // in an option: the word before "two hundred"
F.A('now look') + 0.4             // sums on a phrase are fine; a bare film time is not
```

Re-record a line and every scene moves with it. `node tools/anchors.mjs` lists each phrase the voice does not say. It must print 0 problems.

- Cuts sit on the frame grid. The engine does it.
- The middle of a dissolve sits in the silence before the word, never on the word's first sound. `F.pair` does it.

### 2.3 Media

Three ways to say it, in any option that takes media:

```js
media: 'hero'                                                     // one clip or picture from media.json
media: { key: 'hero', from: 2.5, pingpong: true }                 // from 2.5 s in, back and forth
media: [['the hero', 'hero'], ['now the footer', 'footer', 0, 1, { cut: true }]]   // cuts on words: phrase, key, from, speed, options
```

| Where it is drawn | Width the capture needs |
|---|---|
| full frame | 3840 px |
| inside the kit's window | 3248 px |
| a half of `K.pair` | 1644 px |
| the picked tile of `K.grid` | 3120 px |
| a close-up at Z times | the width above × Z. Record it at `dpr: 3` or `4`, and set `"width"` in `media.json` |

- Play at speed 1, one source frame a film frame. Half speed holds every frame twice, and it shows.
- Keep one window in one scene. Add cuts and prompts to it, not new scenes.
- To carry a take across a cut, start it where it was:

```js
media: { key: 'hero', from: F.grid(F.A('the new line')) - F.grid(F.A('the old line')) }
```

- Record 40 to 60 different takes before you write scenes. Fewer, and the same pictures keep coming back.

### 2.4 The film's motion, in one table

| Part | Motion | Helper |
|---|---|---|
| heading words | one by one, 0.52 s each, 44 ms apart, up from 0.36 em and 5 px of blur; out in 0.3 s | `F.words` |
| a big title | swings in from 52° and 720 px deep in 0.85 s, rests 9° off the lens, comes 5 px a second closer | `F.plane` |
| chip, label, card | 0.45 s, 18 px up, 0.96 → 1; out in 0.35 s | `F.pop` |
| window, card from depth | 1.1 s, 60 px up, 300 px back. The kit's windows start before the cut, so no scene opens on nothing | `F.land` |
| number | each digit rolls up from 3 below, 0.45 s, 40 ms apart, 6 px of blur clearing | `L.tick`, `F.tick` |
| typed line | 15 to 18 letters a second. Each letter sharpens in 0.2 s out of 14 fine points. A line with too little time starts with its first words there | `L.typeFx` (with a soft caret), `F.type` |
| pointer | one smooth move, 0.4 to 1.4 s by distance, arrives on its word; a 0.3 s ring on the click | `F.pointer` |
| highlight | 8 px gap round the thing, 2.5 px line, in 0.4 s, out 0.25 s | `F.ring` |
| camera inside a window | 1.1 s a move, then a slow push | `F.zoom` |
| a made picture arriving | a slanted band of dots crosses it, and the picture is there behind it. 0.9 s | `L.scanReveal`, `F.scan` |
| clip to clip | 0.22 s dissolve between two words, or a hard cut | `F.pair` |

Curves: `F.ease` for a move between two rests, `F.expo` for an arrival, `F.mj` for a camera.

### 2.5 Nothing is ever frozen

Every held picture moves a little. Full frame: 0.3 to 0.5 % a second, a still up to 0.8 %. In a window: 0.15 to 0.6 %. A post card: 0.3 %. A tall page rests 0.8 s, then scrolls 60 px a second. A grid grows as one, 0.4 to 1 %. A still already at its own pixels slides 0.4 % or pulls back 0.6 %. No push carries a line of text over the edge.

### 2.6 The person on camera

One box, one place, the whole film: 320 × 320 at (1456, 652). It shows for every paragraph marked `[CAM]`, and for the phrases listed in `camera.spans` of `film.config.json`. When something sits in its corner, move the demo, not the box. More in `camera.md`.

The builders make room for the box by themselves while the person is on camera: windows become 1280 px wide at (96, 200), grids and pairs move up and left, the prompt bar gets shorter. Over a full-frame picture, look: is that corner quiet? `cam: false` hides the box for a scene.

### 2.7 What stands in for "the page"

| | Landing page | Game | App or tool | 3D or film work | Plugin or code library |
|---|---|---|---|---|---|
| The result, full frame | the hero playing its intro | real play, no menus | the main job, on real data | the finished shot | a demo built with it, running |
| Its window | browser with its address | the game's window | the app's window | the player or the viewport | a terminal, or the docs page |
| The best moment | the hover effect | the boss, the jump | the result arriving | the turn of the camera | one call and what it draws |
| Prompt → change | a section changes | the enemy moves differently | a button, a flow | the same shot, relit | the function, then the test passing |
| Parts on a board | sections | levels, characters | screens | shots, versions of a model | modules, examples |
| Picture → real thing | concept → section | concept art → level | sketch → screen | storyboard → shot | a sketch of the call → working code |
| A real file | a skill, the CSS | a level file, the player's script | a config, a schema | a shader, a scene script | a source file, the README |
| A value to teach | spacing, a word's delay | jump height, hit pause | a limit, a delay | exposure, focal length | a size, a count, a time |

Leave `url` out of `K.demo`, `K.prompt` and `K.compare` for a game, a film or an app that fills the frame: the picture is then full frame, and the prompt sits on glass over it. Leave the address out of a window when there is none, and write the app's or the file's name.

---

## 4. Transitions

Most joins are **hard cuts on the first word of the new line**. The ones that feel good carry something across: the window, the clip, the composition. No zoom punches, whips, glitches or spins.

| # | Transition | Exact values | How |
|---|---|---|---|
| 1 | Hard cut on a word | on the frame grid, no fade | the default |
| 2 | Clip to clip inside a scene | 0.22 s dissolve, its middle in the silence before the word. 0.2 s between stills | cuts in `media` |
| 3 | Hard cut inside a scene | 0 s. When both sides hold the same text, or file to file | `{ cut: true }` |
| 4 | Page to page in a window | 0.3 s, the old page at full strength underneath | `K.site` |
| 5 | Same take runs on under a new scene | 0 s, the clip continues at its own second | `media.from` ([2.3](#23-media)) |
| 6 | Full frame to window, and back | 0.95 s, smooth start and stop, corners 0 → 23 px | `K.hook` |
| 7 | Window to its best part | 1.1 s in, 0.95 s out | `K.hook`, `zoom` |
| 8 | A tile grows into the next scene | 0.4 to 0.9 s to the full frame, lands 0.26 s before the cut. The next scene opens on that picture | sketch below |
| 9 | A tile comes forward | 0.9 s, up to 1560 px, the others go dark | `K.grid` pick |
| 10 | Full frame shrinks into a half | 0.8 s | `K.custom` |
| 11 | Wipe, hard edge | 1.1 s, a 2 px line of light. 0.4 s for a quick picture → page | `K.compare` |
| 12 | Wipe, soft edge | 0.8 s, 180 px edge, starts 0.3 s before the word | sketch below |
| 13 | Scan | 0.9 s for an arrival (0.7 s in a small tile), 0.42 s for a pick | `F.scan` |
| 14 | Match cut on the composition | 0 s, same crop on both sides | two `K.demo`s |
| 15 | Into the screen of a desk shot | 1.3 s, the page takes the frame in the last 0.45 s | `K.desk` + `into` |
| 16 | Two shots of the same room | 0 s, same clip, same clock on both sides, so the cut is invisible | `media.from` |
| 17 | A desk shot over a camera move | the agent window is already on its next framing when the shot ends | `K.agent`, `K.desk`, `K.agent` |
| 18 | Camera inside a window | 1.0 s from the whole, 0.9 s between two parts, 0.8 s back out | `zoom` with `dur` |
| 19 | A result fades over the app that made it | 0.5 s | a cut in `media` with `{ xf: 0.5 }` |
| 20 | A list dissolves into its first demo | 0.3 s, in the breath between two words | one `K.custom`, or a hard cut |
| 21 | Things dissolve into dots | 0.5 s, dots on an 8 px grid shrink and rise 8 px | `K.custom` |
| 22 | Parts already arriving at the cut | they start 0.1 to 0.55 s before it, so the first frame is never empty | automatic in the kit. In a `K.custom`, start at `s.from - 0.4` |
| 23 | Prompt to prompt | the bar stays, only the line changes | several `prompts` in one `K.prompt` |
| 24 | Face to corner | about 2 s full frame, then 0.54 s | `cam: 'full'`, then the next scene |
| 25 | The ground's mood | 0.7 s cross-fade at every join | automatic |
| 26 | Soft exit | the last 0.3 s: fade, 16 px up, 9 px of blur | only with `exit: true`. Use it on words over the moving ground, never when a picture or a window fills the frame, or it dips to the bare ground |
| 27 | The end | the last 1.1 s fade to the film's ground | automatic |

```js
// 8 · a tile at R grows to the whole frame, inside a K.custom draw. a = F.A('the next line') - 1.16
const k = F.ease(t, a, a + 0.9), e = $('.tile');
for (const [q, v] of [['left', R.x], ['top', R.y], ['width', R.w], ['height', R.h]]) F.set(e, q, F.f2(F.lerp(v, { left: 0, top: 0, width: 1920, height: 1080 }[q], k)) + 'px');
F.set(e, 'borderRadius', F.f2(24 * (1 - k)) + 'px');

// 12 · a soft wipe of .new over .old, W px wide. a = the word's time
const x = F.ease(t, a - 0.3, a + 0.5) * (W + 180);
F.set($('.new'), 'maskImage', t > a + 0.5 ? 'none' : `linear-gradient(90deg,#000 ${F.f2(x - 180, 1)}px,transparent ${F.f2(x, 1)}px)`);
```

---

## 5. Rhythm

Saltmere: 163 scenes in 31 minutes, about 166 spoken words a minute.

| | First 13 minutes | The other 18 |
|---|---|---|
| scenes | 86 | 77 |
| shortest | 2.7 s | 2.3 s |
| a quarter under | 4.9 s | 7.5 s |
| **median scene** | **7.8 s** | **12.0 s** |
| a quarter over | 11.7 s | 17.9 s |
| median time between new pictures | 6.1 s | 4.0 s |

**Rules**
- A new picture at least every 7 s, also behind a talking head, also in an agent window. Three quarters of the changes come within 5.5 s.
- Between pictures, something lands every 2 to 3 s: a chip, a number, a row, a pointer.
- Vary it. A run of 2.7 to 3.5 s shots for a list, then one 12 s shot with a moving camera.
- Break a long stretch of windows with a full-frame result or a desk shot.
- The slow parts are always the same: an agent window behind a long answer, a long prompt, a comparison. Give those extra cuts first.

**What fills the frame**

| | First 13 minutes | The other 18 | Aim for |
|---|---|---|---|
| the result, full frame | 24 % | 25 % | a quarter |
| the result in a window, with a prompt | 24 % | 18 % | a fifth |
| agent and settings windows | 18 % with don't/do | 28 % | a fifth, more in a chapter about agents |
| other real pages and posts | 11 % | 15 % | a tenth or more |
| design pictures, grids, pairs | 8.5 % | few | by the project |
| desk shots | 5 % | 9 % | 5 to 9 % |
| files | 4 % | 3 % | 3 to 4 % |
| words, diagrams, counters only | 0 % | 3 % | under 3 % |
| *the person, over any of these* | *24 %* | *30 %* | *25 to 30 %* |

---

## 6. The first 60 seconds

The shape: **the thing → the proof → the numbers → the promise → the tease → the sponsor or chapter one.** The result is on screen at frame 1 and stays for 37 s. Each claim is proved within 3 s of being said.

| Beat | Seconds | Say | Show | Builder | Saltmere |
|---|---|---|---|---|---|
| 1 The thing | 0 to 8 | "so, this is …, it's a …" | the result full frame, its own opening playing. The person's box in at 0.9 s | `K.hook` | dots draw an object, the headline comes in word by word |
| 2 What it really is | 8 to 9 | "running live in the browser" | it was a window all along | `out` | one zoom out, with the real address |
| 3 The proof | 9 to 15 | "when I move over it, …" | close on its best moment, 3 s of it, and back | `into`, `back` | the paper turns into particles and comes back |
| 4 The surprise | 15 to 19 | "it's one file, and I didn't write the code" | the file itself, as an object | `K.objects` | a file icon, "7 MB · one file" |
| 5 What it took | 19 to 25 | three facts, one sentence | three objects, each on its word | `K.objects` | calendar, spool, tally counter |
| 6 You could do it | 25 to 29 | "most of them are one line" | two real prompts over what they made | `K.lines` | one hard cut between them |
| 7 The promise | 29 to 37 | "in this video I'll show you …" | from the page to the room and in again | `K.desk` | lands back on the page on "yourself" |
| 8 The tease | 37 to 48 | "and near the end …" | the one thing they must stay for, happening | `K.stack` | a new section grows into the page |
| 9 Next | 48 to 60 | the sponsor, or "step one" | `K.site`, or `K.chapter` | | the sponsor's own page, then the agent using it |

### The same minute for another project

Saltmere's opening, kept line for line and scene for scene, with only the content changed. Start here. The script, written the way it is spoken:

```md
**H1 [CAM]** so, this is [name], it's a [what it is], and everything you see is running live in the browser. you can [one], you can [two], and, uh, you can [three], and when I [the best moment], [what happens]. it's a web page, there's nothing to install.
**H2** and, uh, I built it in [thirty four] days, with about [four hundred and eighty] prompts, most of them are short, some are four words. and in this video I'll show you, you know, the prompts, the mistakes, and the order I did things in, so you can make one like this yourself.
**H3 [CAM]** then near the end I'll show you the part that almost broke it, [what happened], and, uh, I'll show you how we [fixed it].
```

```js
K.hook('a-hook', { from: 'so this is', chapter: 'a', url: 'my-game.com', tab: 'My game', out: 'running live in', into: 'when I cast', rect: [28, 14, 66, 66], back: 'everything around me',
  media: [['so this is', 'best'], ['you can roll', 'roll', 0, 1, { cut: true }], ['you can block', 'block', 0, 1, { cut: true }], ['when I cast', 'close', 0, 1, { cut: true }], ['a web page', 'calm']] });
K.objects('a-web', { from: 'a web page', chapter: 'a', page: 'a-hook', leave: 'I built it', items: [{ kind: 'html', name: 'a browser tab', value: '0', label: 'installs', at: 'a web page', num: 'nothing to install' }] });
K.objects('a-took', { from: 'I built it', chapter: 'a', page: 'a-hook', leave: 'most of them are',
  items: [{ value: '34', label: 'days', at: 'thirty four days' }, { value: '480', label: 'prompts', about: true, at: 'about four hundred', num: 'eighty prompts' }] });
K.lines('a-lines', { from: 'most of them are', chapter: 'a', lines: ['The map should be bigger.', 'the hero needs a light.'], at: { lines: ['most of them are', 'some are four'] },
  media: [['most of them are', 'day'], ['some are four', 'night', 0, 1, { cut: true }]] });
K.desk('a-desk', { from: 'and in this video', chapter: 'a', plate: 'pull', media: 'world', land: 'like this yourself', cam: false });
K.stack('a-part', { from: 'then near the end', chapter: 'a', start: 2, parts: ['village', 'arena', 'fen', 'keeper', 'night'].map((k) => ({ name: k, media: 's-' + k })),
  add: { before: 3, name: 'loading', media: 'load', label: [':: 16 September ::', 'the loading screen'], film: { media: 'day', rect: [0, 0, 1920, 1080], at: 'how we fixed' } },
  at: { seam: 'the part that', open: 'almost broke it', name: 'one day', close: 'it was too big', there: 'and it crashed' } });
```

In `film.config.json`, show the person for the first line until the objects come, hide them while the objects and the desk play, and bring them back for the last line (`camera.spans`). Say only what the facts file backs: "I didn't write the code" needs a source too.

**Rules**
- The voice starts in the first second. No logo, no title card, no music alone.
- Six visible cuts in 58 s are enough. The rest is camera moves.
- The viewer must be able to tell what it is with the sound off.
- The tease is kept. Show that very thing near the end.

---

## 7. The last 60 seconds

The shape: **how you would start → the proof again → one next step → a face → an offer over a quiet wide shot → fade.** Every line has its own picture. Nothing is a plain end card.

| Beat | Seconds | Say | Show | Builder | Saltmere |
|---|---|---|---|---|---|
| 1 Use what you like | 7 | "you can mix tools like this" | two tools side by side, a label each | `K.pair` | two agent windows |
| 2 Start small | 3 | "so, if you want to try this, start small" | the very first picture of the project, full frame | `K.demo` + chip | the first concept picture |
| 3 The steps again | 9 | four steps in one sentence | four pictures, one a step, chips 01 to 04 | `K.demo`, hard cuts | pictures first, one section at a time, pick the best, ask for the HTML |
| 4 The proof | in step 4 | "… in one line" | the picture becomes the real thing | a hard cut | concept → live section |
| 5 Two rules to keep | 6 | "make one thing properly, then fix one thing at a time" | the hero, close. Then one part alone | `K.demo`, then `part` | the hero object, one card |
| 6 One step to take today | 10 | "it takes thirty seconds" | the steps, every click | `K.dialog` | connecting the sponsor's tool |
| 7 The sign-off | 3 | "the files are linked below" | the person full frame, settling into the corner | `cam: 'full'` | the same |
| 8 Goodbye | 5 | "go build your own" | the room at night, the work on the screen. 2 s of music | `K.desk` + chip | "linked **below.**" |
| 9 The offer | 10 | one thing for people who want more | the same room, a title, the person in the corner | `K.end` | the full course |
| 10 Out | 1 | nothing | fade to the ground | automatic | the same |

**Rules**
- One next step. A second offer is fine only if it is for other people than the first.
- What you say is linked below is really there before the film is public.
- The last sentence stays on screen until the fade.

---

## 8. Composition rules

`node tools/probe.mjs` measures the ones marked ✓ on every scene. 0 issues before a render.

**Frame**
1. ✓ A window keeps 5 % clear of every edge (96 px at the sides, 54 px top and bottom), or it fills the frame edge to edge. Nothing in between. (The probe speaks up under 2 %. Aim for 5.)
2. ✓ Text stays inside 144 px at the sides and 108 px top and bottom.
3. One subject at a time. Never two windows or two full pictures, except a comparison you mean, or a wall.
4. No empty half. If the second half of a pair comes late, start with the first one centred, or use a wipe.
5. No bright page full frame. Bright pages sit in a window on the dark ground.
6. Not too dark either. If a phone in daylight cannot read it, crop closer or lift it.

**Pictures**

7. ✓ Nothing is drawn past its own pixels at 4K. Record close-ups again at a higher `dpr`.
8. The whole app, page or window is visible before you go close. No cropped UI.
9. No line of words cut by an edge, at the start and at the end of each slow push.
10. ✓ Nothing stands still for more than 1 s.
11. The same look three times at most in the whole film. The fourth time, change the object, the crop or the scene.
12. A missing picture stops the render. No quiet stand-in.
13. Look at one frame of every clip under every line that uses it. A file name proves nothing.

**Words**

14. Show, don't present. If a sentence can be shown happening, there is no slide.
15. Words on screen are two to six of the spoken words. Digits, not number words.
16. ✓ The film's own words are 28 px or more, never under 24 px. An app's own text may be small only when it is not meant to be read.
17. ✓ No text over a picture, except on glass in a quiet part of it. Never text on text.
18. Typed prompts: 18 letters a second at most, whole for 1.25 s at least, two lines at most, the real words.
19. A number lands on its word. A chip's parts arrive together.
20. Two type families, two weights. One accent for the key word, one for labels and numbers.

**Attention**

21. One highlight rule: an 8 px gap, a 2.5 px line. Never a filled band.
22. No pointer unless the line is about the click. Never parked.
23. ✓ Nothing over or under the person's box. The box never moves.
24. A new picture at least every 7 s.
25. The camera has one subject a sentence. It starts on the word that names it and has no second thought on the way.
26. What the words claim is what the picture shows. If the line is about the agent, the agent is on screen.

**Look**

27. One glass, one window, one corner radius, from the project's own look (`theme.css`). Copy the values from the real thing, do not guess them.
28. No stripes down the side of a card, no emoji, no icons that mean nothing.
29. Text that moves is painted once at its largest size, and then only moved. `F.zoom` does it. Scaling live text every frame makes its lines jump.
30. Only opacity, position and clip shapes change from frame to frame. A blur that changes its value is drawn one frame late.
