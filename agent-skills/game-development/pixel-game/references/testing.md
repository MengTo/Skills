# Testing headlessly

## Contents
1. Why a stepped clock
2. The hooks
3. A Playwright harness
4. The parry test
5. Other tests worth having
6. Stills at 4K
7. Rendering a fight clip
8. Reading a layer
9. Pitfalls

## 1. Why a stepped clock

A game driven by `requestAnimationFrame` cannot be tested by sleeping: headless browsers throttle rAF, frame times jitter, and a parry window of 200 ms is 12 frames. A fixed-step game can instead be advanced by hand, one tick at a time, with inputs injected between ticks. The same inputs then always produce the same fight, and a capture lands on the exact frame you asked for.

Requirements for that to hold:

- All simulation randomness comes from a seeded RNG (`?seed=7`). Render-only randomness (shake jitter) uses `Math.random`.
- Input buffers measure time on the simulation `clock`, not `performance.now()`.
- Timers that matter (banner, flashes, respawns) advance in `tick()`, not in `render()`.
- The page boots paused when the test asks for it (`?step`). Without that, the rAF loop runs a few real-time ticks (0.05–0.45 s) between page load and the first `__step`, so two runs start from different states.

## 2. The hooks

```js
window.__game = {
  get state() { return state; }, get menu() { return menu; },
  pl: player, get foes() { return enemies; }, get foe() { return enemies[0]; },
  cam, get L() { return level; }, parts,
  get time() { return time; }, get clock() { return clock; },
  get feel() { return { shake, hitstop, flash, slowmo }; },
  get save() { return { ...SAVE }; },
  press(k) { onPress(k); },                                  // a tap, as if the key went down
  hold(k, on = true) { if (on && !keys[k]) onPress(k); keys[k] = on; },
  release() { for (const k in keys) keys[k] = false; },
  set(o) { /* shake, hitstop, flash, slowmo, debug */ },
  resume() { manual = false; last = performance.now(); acc = 0; },
  spawn(type, o) { const e = new Enemy(type, { x0: 0, x1: level.w, ...o }); enemies.push(e); return e; },
  applyStatus,
  layers: { scene, fx: fxC, light: lightC, glow: glowC, hud: hudC },
  META, strips: IMG,                                          // each sheet's frames, points and colour strip
  compose: (sheet, f) => composeChar(sheet, f, {}),           // one frame composed and outlined (no cloth), for zoomed art checks
};
if (new URLSearchParams(location.search).has('step')) { manual = true; render(); composite(); }   // boot paused
// advance exactly n fixed steps, then draw once
window.__step = (n = 1) => {
  manual = true;                       // the rAF loop stops advancing the world
  for (let i = 0; i < n; i++) tick();
  render(); composite();
  return { t: time, pl: player.state, foe: enemies[0]?.state };
};
```

Keep these in the shipped build; they cost nothing and make bug reports reproducible ("seed 7, these inputs, frame 212").

URL switches worth having: `?seed=n`, `?debug` (hitboxes, states, particle count, fps), `?sheets` (every baked frame on grey), `?lvl=n&x=px` (start anywhere).

To judge procedural character art, draw `compose(sheet, f)` for a list of frames onto a canvas at 5–8× with smoothing off and read the PNG; `?sheets` shows large sheets at 1×, which hides single-pixel faults. Then check the same frames in the game, cropped from the 4K frame at 1:1: cloth, the torch rim and the hit flash only exist in the live composite.

## 3. A Playwright harness

Headless only. Use `playwright-core` from the global npm root and a local Chromium or Chrome for Testing.

```js
// cap.mjs: node cap.mjs /abs/path/game.html /abs/out/dir
import { createRequire } from 'module';
import { execSync } from 'child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright-core');

const [file, out] = process.argv.slice(2);
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME,             // Chrome for Testing or Chromium; omit to use playwright's own
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],   // GPU canvas on macOS
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }); // 3840×2160 stills

const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const requests = [];
page.on('request', r => { if (!/^(file|data):/.test(r.url())) requests.push(r.url()); });

await page.goto('file://' + file + '?seed=7&step');   // seeded and paused at clock 0
await page.waitForFunction(() => window.__game && window.__step);

const step = n => page.evaluate(n => window.__step(n), n);
const G = f => page.evaluate(f);
const shot = async name => {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, JSON.stringify(await G(() => ({ pl: __game.pl.state ?? __game.pl.st, hp: __game.pl.hp, feel: __game.feel }))));
};

await step(30); await shot('start');
// ... scenarios ...

console.log('errors', JSON.stringify(errors));       // must be []
console.log('requests', JSON.stringify(requests));   // must be [] for a self-contained build
await browser.close();
```

Run long captures in the background and poll their output; keep the scratch folder somewhere that survives (not `/tmp`).

## 4. The parry test

```js
// walk until the foe is close
await step(10);
await page.evaluate(() => __game.hold('right'));
for (let i = 0; i < 400; i++) {
  await step(1);
  if (await G(() => __game.foe.x - __game.pl.x) < 300) break;
}
await page.evaluate(() => __game.release());

// wait for the wind-up; capture the tell at the glint; raise guard 5 frames before the strike
let toldShot = false;
for (let i = 0; i < 600; i++) {
  const s = await G(() => { const e = __game.foe; return { st: e.st, t: e.t, tw: e.atk ? e.atk.tw * (e.wk || 1) : 0 }; });
  if (s.st === 'wind' && s.t > s.tw * 0.62 && !toldShot) { await shot('tell'); toldShot = true; }
  if (s.st === 'wind' && s.t >= s.tw - 5 / 60) { await page.evaluate(() => __game.hold('guard')); break; }
  await step(1);
}
for (let i = 0; i < 30; i++) { await step(1); if ((await G(() => __game.pl.st)) === 'parry') break; }

const r = await G(() => ({ pl: __game.pl.st, foe: __game.foe.st, hp: __game.pl.hp, parries: __game.save.parries }));
if (r.pl !== 'parry' || r.foe !== 'stagger' || r.hp !== 100) throw new Error('parry failed ' + JSON.stringify(r));
await shot('parry-0');            // the hitstop frame
await step(3);  await shot('parry-3');
await step(8);  await shot('parry-11');

// riposte: release guard, swing, capture after the active window
await page.evaluate(() => { __game.hold('guard', false); __game.press('light'); });
await step(14); await shot('riposte');
```

Also assert the negative: raise guard 20 frames early (outside the window) and check the result is a block (`foe.st === 'recover'`, stamina reduced, hp unchanged), not a parry.

## 5. Other tests worth having

| Test | Drive | Assert |
|---|---|---|
| roll through | stand 200 px in front, press roll toward the foe | player ends behind the foe; hp unchanged if timed in the strike |
| backstab | roll behind, light | foe hp drops ×2.2, crit pop spawned |
| chain | press light, then light at t = a1 + .05 | state `light2` |
| chain window closes | press the second light at t = a1 + .4 | state `idle`, not `light2` |
| stamina out | spam light | an action is refused at sta ≤ 0, `staFlash > 0` |
| guard break | block until stamina is gone | state `stagger` |
| ledge drop | stand on a one-way ledge, hold down + jump | falls through within 10 steps |
| no ledge suicide | lure the foe to a ledge | foe x stays within its patrol bounds |
| determinism | run the same 600-step script twice with `?seed=7&step` | identical player and foe x, hp, particle count at the end |
| attack token | `spawn('sentinel', {x})` a second foe, stand between them, step 900 | no step where both are in wind, strike or recover |
| status | give an attack `status: 'burn'`, take the hit | word shown, hp drops 5 a second, ends after 3.2 s; a parried blow applies nothing |
| death and respawn | set hp to 1, take a hit | `dead`, then respawned at spawn after 3.2 s |
| no network | load and play | `requests` empty |
| text size | scan HUD draws (or grep fonts) | nothing under 11 px |

## 6. Stills at 4K

- Viewport 1920×1080 at `deviceScaleFactor: 2` gives 3840×2160 stills, one per moment. Name them by moment (`tell`, `parry-0`, `riposte`).
- For each important moment, also save a 1:1 crop of the busiest area: `page.screenshot({ clip: { x, y, width: 960, height: 540 } })` at DPR 2 is a 1920×1080 image of real device pixels. That is where fringes, straddled pixels and blown-out whites show.
- Look at every still before calling it done. Check: are all pixels square and on the grid? Does any effect cover the subject? Is any text overlapping other text? Are particles under the floor? Is a hit-flashed sprite readable?
- Capture a moment *after* an impact as well as on it: the impact frame is supposed to be white-hot, the frames after hitstop are what the player reads. Hitstop runs up to .14 s (9 steps), so step `Math.ceil(hitstop / STEP) + 3` before the "after" shot, not a fixed 5.

## 7. Rendering a fight clip

A clip is the same stepped test with a picture taken after every step. Because the world only moves inside `__step`, one step is one video frame at 60 fps, and the clip is exact however slow the capture is.

1. **Seed both random sources.** `?seed=N&step` seeds the simulation and boots paused. Shake jitter and other render-only effects use `Math.random`, so replace it before the page loads, or a re-render differs from the run you checked:
   ```js
   await page.addInitScript(s => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0;
     let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, 1);
   ```
2. **Script beats against state, never against frame counts.** Each beat waits for a condition and then presses: walk until `foe.x - pl.x < 250`; wait for `foe.st === 'wind'`; hold guard at `foe.t >= tw - 5/60`; wait until `pl.st === 'parry'`; let it read for ~24 steps; release guard and press light; wait for the second wind-up and press roll at `tw - 5/60` (the roll's i-frames start at .04 s, so pressing 2 frames before the strike is too late); turn, light, light at `t > .3`, heavy at `t > .4`.
3. **Leave rest between moves**: 20–30 steps after each landed beat, 80 after the kill. Without them a 10 s clip reads as noise.
4. **Pre-roll unrecorded** until the area banner has gone (4 s), so it never sits over the fight's text.
5. **Capture the native canvas**, not a screenshot: `document.getElementById('view').toDataURL('image/png')` after each `__step(1)`, written as `f0000.png…`. Log the state (`pl.st`, `foe.st`, hp, `save.parries`, `save.kills`) for the same frame index.
6. **Encode** ×2 nearest-neighbour, so every art pixel stays a hard 6×6 block and 4:2:0 chroma lands on whole blocks:
   ```bash
   ffmpeg -framerate 60 -i frames/f%04d.png -vf "scale=3840:2160:flags=neighbor" \
     -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart fight-4k60.mp4
   ```
7. **Verify in the render itself.** From the state log, find the frame where `save.parries` increments and `foe.st` becomes `stagger`, and the frame where the foe's hp first drops after it (the riposte). Extract those frames from the MP4 (`ffmpeg -i fight-4k60.mp4 -vf "select=eq(n\,166)" -frames:v 1 parry.png`) and look at them: the parry spark and STANCE BROKEN, the crit number and RIPOSTE, must be in the encoded picture, not only in a separate probe run. At the kill, also check the frames after it: the two bodies touch but don't overlap, each number sits above a head, one banner shows (no ghost under it), the flash is gone by the third frame, and the body lands on the floor (not floating above it, not clipped at the cell edge).
8. **Measure impact readability** while you capture: in a box around both fighters (floor − 330 to the floor, 160 px either side), the share of pixels with all channels above 225, and the mean. Compare impact frames with rest frames. If the mean doubles or the near-white share passes ~5 %, the impact is washing the fighters out (see the flash and light ceilings in architecture.md).

A 10 s clip of 613 steps captures in about 35 s and encodes to about 19 MB at CRF 18.

## 8. Reading a layer

When a still looks wrong, find which layer did it:

```js
const px = (canvas, x, y) => Array.from(canvas.getContext('2d').getImageData(x, y, 1, 1).data);
const L = __game.layers;
({ scene: px(L.scene, x, y), light: px(L.light, x >> 2, y >> 2), fx: px(L.fx, (x / 3) | 0, (y / 3) | 0), glow: px(L.glow, x >> 2, y >> 2) });
```

Or dump a whole layer with `canvas.toDataURL()` and look at it. A light map near 255 means the ×2 composite will clip that area to white; an opaque fx pixel means an effect is covering the art.

## 9. Pitfalls

- Never test through the visible browser pane or a headed browser; it shares the GPU and backgrounds itself, and frame timing becomes meaningless.
- A capture taken right after `goto` may run before fonts load; wait for `document.fonts.ready` if text matters.
- `scroll-behavior: smooth` on the page lands screenshots mid-scroll; games should not scroll at all.
- Canvas readbacks (`getImageData`) on a canvas without `willReadFrequently` log a warning each time; mark every canvas you read from.
- A Python `http.server` drops requests under load; serve with a bigger request queue or from `file://` when the game has no fetches.
- Stop only the servers and browsers your test started, by process id.
