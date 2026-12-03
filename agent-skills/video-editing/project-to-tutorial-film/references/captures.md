# 4 · Capture the real thing

More than half the film is this. Record **40 to 60 distinct takes** for 30 minutes (12 for a first chapter) before writing scenes: every film that skipped this showed the same hero nine times.

## The shot list

From `PLAN.md`, one take per behaviour, 3 to 12 seconds each:

- first load · the whole thing at rest · the whole page from top to bottom · each section held · each object used
- the thing each prompt changed, **before and after, same framing** (`serve.mjs --at <the commit before it>`)
- close-ups of small details at a higher scale · light and dark · a phone width · a mistake really happening
- games: each move, each enemy, a win, a death, the menu, the map, night and day; the same three seconds with one value changed

## Pages, web apps and browser games

`capture.mjs` steps the page's own clock, so a heavy 3D page records at a perfect 60 fps however slow the machine is.

A project that needs a dev server runs from the film folder, without writing anything in its own:

```bash
node tools/serve.mjs ../project --port 5391                      # today's version. Leave it running in another terminal
node tools/serve.mjs ../project --at a1b2c3d --port 5392         # the project as it was at that commit
```

`--stub package-name` replaces a package that is missing or must not run (sign-in, analytics, a database). Never capture the live site of a product with real accounts.

```js
// takes/boss-slam.mjs   →   node tools/capture.mjs takes/boss-slam.mjs
export default {
  name: 'boss-slam', url: '../game/index.html', ready: 'window.game && game.ready', hide: ['#fps', '.debug'],
  async run(t) {
    await t.eval(() => game.start({ level: 'arena', seed: 7 }));   // put it where you need it
    await t.skip(2);                                                // two seconds pass, unrecorded
    await t.down('KeyW'); await t.wait(0.8); await t.up('KeyW');
    await t.press('Space'); await t.wait(2.4);
  },
};
```

- **Full frame:** `dpr: 2` (3840 × 2160). **A close-up:** keep the layout, raise `dpr` to 3 or 4 and set `clip` to the part you want. Never enlarge a take in a scene; `probe` flags every picture drawn past its pixels.
- A page that limits its own pixel ratio (`Math.min(devicePixelRatio, 2)`) stays soft up close: serve a copy with that number raised. Browsers cap one WebGL canvas at about 7680 × 4320.
- Hide cookie bars, chat bubbles, frame counters and the mouse. `pointer: true` draws one, for takes about a click or a hover.
- Scrolling: about half a screen a second, with a rest of 1 to 3 s first. Faster reads as sped up.
- If `ready` never comes true, the take stops and says so. Don't make it pass: open the page and see what it is waiting for.
- **Games:** search the code for its own doors first: `URLSearchParams`, `debug`, `review`, `cheat`, `god`, `seed`. Then, through the address or `t.eval`: a fixed seed, a hero who cannot die, a jump to the level. Turn off anything that depends on the real time. The same take then plays the same way again.
- **Find the shot before you film it.** Put `t.still('corner')` where you are curious and run the take with `--look`: no film, only those pictures, in a minute.
- **Know what it costs.** Frames × time a frame. A light page draws a 4K frame in 0.1 s; a heavy 3D game took 0.3 to 2.3 s on a busy Mac, so 10 seconds can be 20 minutes. `t.skip` passes time undrawn. Film one long take and cut it with `in` and `out`. Many heavy takes: a rented GPU (`pod/README.md`).
- If 3D looks noisy, the page refines over several frames: call its own "finish" function before each shot, or wait.
- Look at one frame of every take under the line that uses it. A file called `wave` is not proof that there is a wave in it.

## Desktop, phone and console games and apps

They cannot be stepped. Record the real window at 4K60 with the system recorder or OBS: notifications off, fresh account or demo data, the app's default background, a few seconds before and after. Ask the creator first when it is their machine. Keep the game's own sound on its own track.

## Other people's pages

The first screen, its address visible, in a window. Never below the fold of someone's portfolio, never behind a sign-in, never a whole footer or menu as the picture. Decline cookies. Posts: the platform's own embed at high scale, shown whole, author first.

## Agents, terminals and editors

Do not film them: text goes soft and private things show. `K.agent` and `K.code` redraw them from the real transcript, sharp at any zoom. Copy the real words, tool names and results; leave out what you cannot source. If the film needs one app's exact window, measure it from a 2× screenshot and rebuild it as HTML (`html-demo` in this repo).

## media.json

```json
{ "slam": { "src": "captures/boss-slam.mp4", "in": 0.5, "out": 4.5 }, "slamBefore": { "src": "captures/boss-slam-before.mp4" },
  "sheet": { "still": "../art/knight.png" }, "skill": { "text": "../skills/boss/SKILL.md" } }
```

A frame that is the project's own hiccup (one odd flash at 37) can go: `"drop": [37]`. `node tools/media.mjs` cuts what is missing, `--list` shows every entry with its size. A 4K clip is about 1 MB a frame on disk: 60 takes of 6 s are about 20 GB. Keep `captures/` and `takes/`; `fx/` can always be made again.
