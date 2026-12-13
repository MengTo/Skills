---
name: pixel-game
description: "Build a 2D pixel-art action game in the browser that feels like a shipped indie: layered canvases on a snapped pixel grid, a fixed-step loop with hitstop, sprite strips cut from sheets, a souls-like player (run, jump, dodge roll, guard, parry, stamina, light and heavy chains), enemy state machines with readable telegraphs, hit feel (hitstop, shake, flash, damage and status text), particles, HUD, sound hooks, save, menus and hooks for headless tests. Use it whenever someone asks for a pixel art game, a 2D action platformer, a souls-like or soulslike, a metroidvania, side-scroller combat, a parry or dodge-roll system, hitstop or game feel, enemy telegraphs or attack patterns, sprite sheets or sprite slicing for a canvas game, or says a browser game should feel good to hit, even if they name only one of these pieces. Starts from a runnable single-file starter. The WebGL post chain is pixel-game-shaders; living backgrounds, rain and title screens are animated-pixel-backgrounds."
---

# Pixel action game

![The starter: a knight ripostes a horned axe warden in a torch-lit hall](assets/preview.webp)

A pixel action game reads as "real" when three things hold at once: every pixel sits on one grid, the simulation runs at a fixed step so feel numbers mean the same thing on every screen, and every exchange of blows is announced, landed and answered with a chain of small, timed effects. This skill gives you the architecture, the numbers and a starter that already does all three.

`assets/starter.html` is a complete, playable single-file game: a knight with run, variable jump, double-tap roll, guard, parry, light chain and heavy; a horned axe warden that winds up, glints, strikes, recovers, staggers and falls; a lit hall with braziers; particles; HUD; pause menu; local save; `window.__game` and `window.__step(n)`. Everything is drawn procedurally, so it runs from `file://` with no network. A shipped game would draw its characters as painted sprite sheets; the starter authors them as palette-indexed pixel parts in the file instead, so the procedural route has to (and does) read as real pixel art at 4K on its own.

## Starter map

The starter's names, so you can find things fast. References write some of them long-hand (`state` for `st`).

| Thing | Name in `starter.html` |
|---|---|
| room data | `LEVEL` (`solids`, `spawn`, `braziers`, `foes`, `ambient`, `lightScale`, `dust`) |
| player | `pl` (`st`, `t`, `fx` statuses, `wt` last hit on the clock), `ATK`, `setSt`, `useSta`, `hurtPlayer`, `applyStatus` |
| enemies | `ET` (type data, fields documented above it), `Enemy` (`upd`, `hurt`, `kill`, `knock`, `stagger`, `frame`, `draw`), `foes`, `pickAtk`, `holdsToken`, `separateFoes` |
| bodies | `separateBodies` (`bw`, drawn half-width), `kb` knockback, `fallF` / `fallB` |
| effects | `P`, `sparks`, `chips`, `dust`, `motes`, `ring`, `flare`, `slashArc`, `crack`, `text`, `word`, `dmgNum`, `LANE`, `critPop` / `pop`, `hitFlash`, `lightP` |
| light | `lightAdd` (light map), `glowDot` (halo only), `lightRoom` |
| sprites | `material` / `PAL`, `part` / `PARTS`, `rig` (`part`, `limb`, `bar`, `on`, `at`), `rotPart`, `shadeForm`, `stampI`, `outlineI`, `bakeSheet`, `frameOf`, `ptOf`, `ANIM`, `META` |
| draw time | `composeChar`, `drawChar`, `CLOTH` / `clothStep` / `updCloth`, `torchRim`, `packC` |
| loop | `tick`, `render`, `composite`, `STEP`, `time`, `clock`, `hitstop`, `slowmo`, `shake`, `flash` |
| URL | `?seed=n`, `?step` (boot paused for tests), `?debug`, `?sheets` / `?sheets=name` |

## Workflow

1. **Copy the starter and run it before changing anything.** Open `assets/starter.html` (file:// works), then `?sheets` to see every baked frame at 3×, `?debug` (or the backquote key) to see hitboxes and state, `?seed=n` to change the fight's randomness. Read the section banners; the file is in the order you will extend it.
2. **Fix the grid first.** Choose the scene size and `PX` (art pixel size) before drawing anything; every later number depends on them. 1920×1080 with `PX = 3` gives a 640×360 art grid, which is the sweet spot for 16:9 (see *Grid*).
3. **Get movement right with a placeholder.** Run speed, accel/decel rates, jump height, coyote time and the variable jump cut decide whether the game feels heavy or floaty. Tune these before any combat.
4. **Add one attack, then its feel, then one enemy.** Attack windows (startup, active, recovery) → hitstop + shake + sparks → an enemy with one telegraphed attack → guard → parry. Test each with `__step` before adding the next. Read `references/combat.md` while doing this.
5. **Characters: painted strips or authored pixel parts.** Cut painted sheets into strips with the tools in `references/asset-pipeline.md`, or, with no art, author palette-indexed part maps the way the starter does (asset-pipeline section 9). Either way keep the `{fw, fh, n, ax, ay}` contract so the game code never changes, and judge every frame zoomed (`__game.compose`) and in the game at 4K before calling it done.
6. **Build the room from data** (solids, one-way ledges, spawns, lights, enemies with patrol bounds). `references/world-hud-audio-save.md`.
7. **Verify headlessly after every change**: step the clock by hand, drive inputs, assert state, capture stills, check the console. `references/testing.md` has the harness and a parry test.
8. **Hand off the look.** Once play is right, move the composite to WebGL with `pixel-game-shaders` and bring the backdrop to life with `animated-pixel-backgrounds`. Keep this skill's layer contract so both slot in.

## Grid and canvases

Draw every kind of content on the canvas whose resolution matches it, then composite once. Mixing them on one canvas is what makes browser pixel games look cheap: soft lights smear the art, effects straddle pixels, text goes blurry.

| Layer | Size (1920×1080 scene) | Holds | Why |
|---|---|---|---|
| `scene` | 1920×1080 | backdrop, level, sprites | the art, drawn at ×3 with smoothing off |
| `lightC` | 480×270 (¼) | light map: ambient + additive lights | lights are soft by nature; ¼ res is free blur |
| `glowC` | 480×270 (¼) | emissive halos, cleared to black | added on top, never lights the art |
| `fxC` | 640×360 (⅓, the art grid) | particles, slashes, rings | one fx pixel = one art pixel, so effects never straddle |
| `hudC` | 1920×1080 | HUD, world text, menus | unlit and crisp; drawn last |

- `PX = 3`, `snap = v => Math.round(v / PX) * PX`. `imageSmoothingEnabled = false` on every canvas except when you scale lights and glow.
- The visible canvas is 1920×1080, fitted to the window by CSS (`width: min(100vw, 100vh*16/9)`) with `image-rendering: pixelated`. Never resize the backing store with the window: the grid would change.
- Sprites translate to `Math.round(x)`; the camera rounds to whole screen pixels; shake offsets snap to `PX`. Effects convert world → fx pixel with `Math.round((x - camX) / PX)`.
- Light map semantics: grey 128 means "as painted". The composite multiplies scene by light and doubles it, so a light can brighten the art up to 2× and darkness can go to black. Typical dungeon ambient `rgb(72,80,108)`; a dusk exterior sits near 128 (`rgb(124,100,104)`), and then every light must be weaker (`LEVEL.lightScale` .5–.6) or the characters clip to white.
- Art that glows (a lit window, a lantern flame, a rune) must not be lit: draw it on the effects layer, which skips the light map, and add a `glowDot`. Drawn on the scene it is darkened by the ambient or blown out by its own light.
- Soft alpha on the fx layer is turned into whole pixels by a 4×4 ordered dither (`keep if a > .1 + .8 * bayer`, or if `a > .9`), so fading effects stay pixel art.

The starter does this composite in Canvas 2D (`composite()`), which is enough for a prototype. `references/architecture.md` explains each step and when to move it to the GPU.

## Loop

- Fixed step `STEP = 1/60`, accumulator, `dt = min(.05, real)`, at most 4 substeps per frame, render once per rAF. Feel numbers (hitstop .08, decay rates) are in seconds of *simulation*, so they must not depend on the display's refresh rate.
- **Hitstop skips the update entirely**: `if (hitstop > 0) { hitstop -= STEP; return }`. The world freezes; the renderer keeps drawing (shake still moves). Do not scale dt to zero instead; animation timers would still drift.
- **Slow motion** scales dt by .3 for a kill's last beat (`slowmo = .35`).
- Decay feel values per step, frame-rate independent: `shake *= exp(-9 * STEP)`, `flash *= exp(-7 * STEP)`.
- Keep two clocks. `time` advances with the simulation (frozen in hitstop, slowed in slow motion) and drives animation. `clock` advances every step, hitstop included, and drives input buffers and hit flashes, so a press made during a freeze is still honoured and a hit flash still lasts exactly its two frames.
- Expose `window.__step(n)`: pause rAF, run n ticks, render once. Every headless capture goes through it.

## Camera

- Target `x = player.x - 900 + dir * 110` (more room ahead than behind), clamped to the level.
- When a foe is alert within 900 px, lerp the target 45 % toward the midpoint of the two, so both stay in frame.
- Ease with `cam += (target - cam) * (1 - exp(-5 * dt))`. Never a constant lerp factor: it changes with frame rate.
- A slow two-sine sway, `round(sin(t*.43)*3 + sin(t*.19+1)*2)` px, makes a still shot feel hand-held.
- Shake: `snap(rand(±shake) * option)`, vertical at .6×. A shake setting of off / half / full is a real accessibility option.

## Player controller

Numbers that work (units are screen px of a 1080p scene):

- Run 330 px/s. Ease velocity with `damp(rate)`: rate 10 accelerating, 14 stopping, 20 turning, 7 in the air. A skid puff when turning above 230 px/s.
- Gravity 3400, terminal 2600, jump −1350. Release jump early and vy eases to −400 at rate 12 (variable height). Coyote time .1 s. Input buffer .14 s.
- Stride phase advances by `|vx| * dt / 200`; a footstep sound and dust each half stride. Feet then never skate whatever the speed.
- Roll: .46 s, `vx = dir * 780 * (1 - .6k²)`, i-frames from .04 to .34 s only (not at the ends, so mistimed rolls still get hit), 22 stamina, after-images every 2nd frame (alpha .28, life .22 s). Double-tap a direction within 260 ms, or a dedicated key.
- Attacks are data. Each has `dur`, an active window `a0..a1`, damage, poise damage, reach, stamina cost and lunge:

| | dur | active | dmg | poise | reach | cost | lunge |
|---|---|---|---|---|---|---|---|
| light 1 | .46 | .13–.27 | 22 | 34 | 165 | 15 | 240 |
| light 2 | .50 | .15–.31 | 26 | 38 | 175 | 15 | 280 |
| heavy | .98 | .42–.60 | 54 | 90 | 215 | 30 | 200 |

- Chain light 1 → light 2 with a press in the last 260 ms after the active window. Cancel recovery into a roll from `a1 + .04`. These two windows are what make combat feel responsive rather than locked.
- Stamina: an action fails only at `sta <= 0` (anything left buys one more swing: generous at the margin). Regen 52/s after a .7 s delay; 18/s while guarding; delay 1 s after a block, 1.4 s after a guard break.
- Guard blocks from the front only. A block costs `dmg * .9` stamina, pushes back 260 and hitstops .05. Stamina at 0 → stagger .8 s ("GUARD BROKEN").
- **Parry**: a guard raised less than .2 s before a melee blow lands. The attacker staggers 1.9 s, poise refills, and the next hit is a riposte at ×1.6 with a crit pop. Effects: hitstop .12, shake 10, flash .1, a gold arc, 12 ring streaks, 90 falling sparks, a flare and a warm light. Projectiles parried in the window flip team and fly back at ×1.6.
- Taking a hit: i-frames .55 s with a flicker, white flash, shake 14, hitstop .09, flash .12, knockback 420 / −380, a red damage number in the number lane. Heavy blows stagger.

## Enemies

A state machine per enemy, with every attack as data: `{ wind, hit, tw, th, tr, reach, dmg, lunge, heavy }`.

`idle → chase → wind → strike → recover → chase`, plus `stagger` from anywhere and `dead`.

- **Perception**: spot within 820 px and 260 px of height; "!" on spotting, "?" when the 3.5 s alert runs out.
- **Turning takes time** (.6–.7 s). This is what makes getting behind an enemy worth something.
- **Wind-up is the telegraph**: hold the pose for `tw` (.7–1.0 s), brighten the eye, tremble the last 40 %, and at 60 % of `tw` fire a glint flare plus a high "tell" tone at the weapon tip. The player learns "glint = raise guard in a moment". Never strike without a wind-up the player could have read.
- Strike lunges and checks its hitbox once (`did` flag). Recovery (`tr`, .6–.9 s) is the punish window. A second, faster swing (wind ×.55–.7) sometimes follows, decided once at the start of recovery.
- Attack choice: only when cooldown ≤ 0 and in range; weight the light attack ~60 %. Cooldown after recovery `rand(.5, 1.3)`.
- **Attack token**: with several melee foes, let only one wind up, strike or recover at a time (`holdsToken`). Mobs that queue feel fair; mobs that sync feel cheap. Foes also push each other apart (`separateFoes`), or they stack into one sprite.
- A new enemy type is data only: add an `ET` entry and a sheet with `idle`, `walk`, `recover`, `stagger` and each attack's `wind` and `hit`, with `eye` and `tip` points. The field list is above `ET` in the starter and in combat.md section 7.
- Poise: hits subtract poise; at 0 → stagger 1.2 s and refill. Hitting a staggered foe ×1.6; from behind (not staggered) ×2.2 "BACKSTAB"; an unaware foe ×1.5.
- Never walk off a ledge or out of the patrol bounds: test the floor one body-width ahead (`groundAt`).
- **Bodies never overlap.** Each has `bw`, half its *drawn* width (knight 30, warden 62); after all updates the two are pushed to `pl.bw + e.bw` apart (player 80 %, foe 20 %, a lunge stops at the body), except during a roll, so you can roll through to its back.
- **Knockback is its own impulse**, `kb`, decayed by `exp(-9t)` (it travels `kb / 9`): light 280 (31 px), heavy 520 (58 px), the kill 640 (71 px), never off a ledge. A chain drives the foe back instead of piling into it.
- **The dying body falls away from the blow**: on its face if struck from behind, on its back if from the front; three grounded frames, a dust thud at .26 s, a still second, then a .7 s dithered dissolve.

## Hit feel

| Event | Hitstop | Shake | Flash | Plus |
|---|---|---|---|---|
| light hit | .08 | 7 | – | flare 38 on the struck body, 4 sparks flying away from the attacker, 6 chips in the foe's colour that bounce once |
| heavy hit | .14 | 14 | – | flare 54, 8 sparks, 10 chips, 4 streaks, floor burst + crack |
| crit / riposte / backstab | .14 | 13 | .10 | big gold word with pop `1 + .7(1 - t/.16)²` and "CRITICAL ×n" |
| block | .05 | 6 | – | clang, 12 sparks back toward the attacker, "BLOCKED" |
| parry | .12 | 10 | .10 | see above |
| player hit | .09 | 14 | .12 | white flash, knockback |
| kill | .12 | 12 | .12 | slow motion .35 s, 46 motes (half fly to the player), ring |

- **The hit flash is two frames**, .6 then .28, on the step *clock* (hitstop can't stretch it), and a warm per-channel gain, never a mix toward white: red ×(1 + .5k) + 12k, green ×(1 + .25k) + 6k, blue ×(1 − .05k), outline untouched, so the struck body keeps its form and its material's hue (iron stays iron, only warmer). A flash held through an 8-frame hitstop, or one mixed toward white, turns the body into a pale cut-out on exactly the frame people pause on; the hit light is warm too (`rgba(255,214,170)`), and the blade's own cool light shrinks from 240 px to 140 while it is buried. While the blade is buried in a body its halo shrinks from 60 px to 30.
- The warm torches rim-light the silhouette edge that faces them (section *Sprites*), which separates characters from dark walls.
- **Text lanes**, measured up from the sprite's top ink (`top`, not the hitbox): hp bar `top + 18`, damage numbers `top + 50` stacking up 32 a line, where `top` for a number is the *current pose's* top ink (baked per frame, `META.tops`, eased at 12/s, clamped to 40…standing top + 60) so a raised weapon lifts the numbers over it, status words `top + 150`, the crit banner `top + 240`. Numbers follow the target, sit 22 px to the side away from the attacker, 27 px bold (32 for a crit, ✦) with a 6 px dark stroke; a new one pushes older ones up a line, three at most. Status words (BLOCKED, GUARD BROKEN, STANCE BROKEN, STAGGERED, UNAWARE) drift up 32 px at most, never into the banner.
- **One banner slot.** A new crit banner (RIPOSTE, BACKSTAB) replaces the old one at once and clears that target's words; two crossfading read as doubled ghost text.
- **Keep both fighters readable on the impact frame.** The struck sprite may warm and brighten; it must not go white, and neither may the area around it. Four rules do it: the screen flash is capped at .05 (`FLASH_MAX`; the table's flash values are requests, the cap wins), because a white veil lifts every dark outline; the light map has a ceiling (`LIGHT_MAX`, rgb 214, applied with a `darken` fill, so ×2 tops out at ×1.68 however many hit lights stack); the contact star sits on the struck body and its sparks fly away from the attacker; hot effects feed the halo at .22, not more. Hit lights stay small (radius 280, strength .25). Measured on the scripted fight: the kill frame's mean brightness around the fighters went from 85 to 69 (36 at rest) and its near-white share from 7.6 % to 4 %.
- Status effects (burn, chill, soak, freeze, shock) are a timer, a per-second effect, a word, a tint mixed per pixel in the composite and a particle each, applied by data on the attack (`status: 'burn'`) and only when the blow lands. `references/combat.md` section 14 has the rules and the starter's code.

## Particles

One pool, capped at 1400, swap-remove on death, everything snapped to the fx grid. A blade's wake is measured, not guessed: `swingOf()` centres it on the shoulder (`pivot` point) with its outer edge at the blade tip's reach, from the tip's angle on the last wind-up frame to its angle on the follow-through. The knight's heavy wake went from a guessed radius of 160 to a measured 128; an oversized wake reads as a separate magic effect, not as the sword. Kinds: `px` (chips, can bounce once off the floor at −.42), `spark` (3-pixel trail), `mote` (sine wobble, can home to a target), `puff` (dithered blob cluster), `ring` (stepped dots, every third skipped, turning), `arc` (a blade's crescent wake in three tones that thins in four steps), `streak` (tapered triangle), `flare` (4-arm stepped star with a hot core), `fire` (white → yellow → orange → smoke), `crack` (stays 4 s on the floor), `text`, `light` (a timed light-map light). Any particle with gravity lands on the floor. Draw hot kinds first, feed them to the halo, then draw dust, so dust never glows. `references/particles.md` has each drawer.

## Sprites

- A strip is one PNG plus `{fw, fh, n, ax, ay, scale}`: frame size, count, and the **feet anchor** (median x of the lowest 10 % of opaque rows, and the lowest row). Flip is a negative x scale around the anchor.
- Pick frames from state: idle `time*4 % n`, run from the stride phase, air from vy, attacks and rolls from `t` against the attack's windows.
- Bake points of interest per frame (blade tip, eye, hand, cloth fixings) next to the strip, so lights, glints, cloth and hitboxes follow the art.
- **With no painted art, author pixels, not shapes** (the starter; full method and numbers in asset-pipeline section 9):
  - Every pixel is an index into a 5-tone material ramp `[outline, shadow, mid, light, highlight]`, hue-shifted (shadows violet, highlights warm). Shading, outline, rim and flash then work on tones and materials stay distinct.
  - Parts (helm, torso, pauldron, limbs, weapon heads) are string maps in the file with a legend and a pivot; poses rotate them on whole pixels through a ×4 EPX copy (RotSprite) and stretch limbs .7–1.3 at most.
  - Shade *after* rotation from one light (upper front): lit edge +1 tone, far edges −1, core of big plates −2. Where a part overlaps what is behind it, a shadow line on the hidden side only.
  - One **selective outline** on the composited low-res sprite: tone 0 of the touched colour below and behind, tone 1 above and in front. Never black, never per part.
  - **Rim light** from the nearest torch on the silhouette edge facing it: mix toward `#ffb05a` by `min(.72, (1 − d/640)^1.3)`.
  - **Cloth with follow-through**: cape, plume and tabard are Verlet chains on a baked point (cape 7 links × 11 px, drag 5.4; the plume a spring toward up-and-back), smoothed with Catmull-Rom (4 samples a link) and filled as quads at pixel centres, width in whole-pixel steps, so a streaming cape tapers without stair-steps or corners; drawn behind or in front of the body. A tabard has three tones across (lit front, mid, shadow back) and a torn hem: strands of uneven length cut up to 30 % into the cloth, swinging with the chain.
  - The enemy differs in **silhouette**, not just colour: 1.4× taller, hunched, broad bronze pauldrons lit on top, a wide crescent of horns (near horn forward, far horn back, 20 × 13 art px each, so the head reads at full frame), a long bearded axe, warm black iron and a deep teal tabard against the knight's cool steel and crimson. Value contrast beats hue: the iron ramp runs #0b070d → #c8b8bf, the far arm sits one tone down and the far (inner) leg two.
  - Characters 147 and 204 px tall at `PX = 3` (49 and 68 art px) still leave the 1920-wide arena room to fight.

## HUD, sound, save, menus

- HUD: life and stamina rails top-left; a lag trail in cream that drains at .35/s after damage; a 30 % top highlight; stamina flashes red when an action fails. Enemy bar 96×6 with a 2 px poise line, shown when hurt or alert. A low-life red vignette on a double heartbeat. Area banner letter-spaced, slowly widening. Nothing else on screen during play.
- Sound: one lazy `AudioContext` behind a compressor (threshold −6, ratio 12), master .3. A table of named cues (`swing, heavy, hit, clang, parry, hurt, step, roll, tell, kill, ui`), each with ±5 % pitch jitter. Start it on the first input.
- Save: options and progress as JSON in `localStorage`, one key each. Menus are a state string; the update returns early while one is open; they are driven by the same `tap()` buffer as play.
- Read `references/world-hud-audio-save.md` for level data, rest points, death drops and music crossfades.

## Testing hooks

`window.__game` exposes state getters (`pl`, `foe`, `foes`, `cam`, `L`, `parts`, `feel`, `save`, `META`, `strips` (each sheet's colour strip), `compose(sheet, f)` (one frame composed and outlined, for zoomed art checks)), input (`press(k)`, `hold(k, on)`, `release()`), `set({shake, hitstop, flash, slowmo, debug})`, `spawn(type, o)`, `applyStatus(kind)`, `layers` (each canvas, for pixel reads) and `resume()`. `window.__step(n)` advances n fixed steps and renders once. Load with `?seed=7&step` so the game boots paused at clock 0: otherwise a few real-time ticks run before the test takes over and replays differ. Drive Playwright headless with these; never wall-clock sleeps. A parry test is: walk in, step until `foe.st === 'wind' && foe.t >= tw - 5/60`, hold guard, step until `pl.st === 'parry'`, assert `foe.st === 'stagger'`. To show a fight, render it: script the beats against state, capture the native canvas each step, upscale ×2 nearest-neighbour to 3840×2160 and encode at 60 fps (testing.md section 7 has the recipe and the frame checks).

## Cheap vs premium

| Cheap | Premium |
|---|---|
| One canvas, lights and text drawn on the art | Layers at their own resolutions, one composite |
| `requestAnimationFrame` dt straight into physics | Fixed step, accumulator, hitstop that skips updates |
| Sprites at fractional positions, smoothing on | Snapped to the art grid, nearest neighbour everywhere |
| Enemy attacks fire on contact | Wind-up pose, glint at 60 %, tell sound, punish window |
| Parry = block with a different sound | A .2 s window that breaks the attacker's stance and opens a riposte |
| Hit = health number goes down | Hitstop + snapped shake + white flash + sparks + chips that bounce + text in lanes |
| Particles fade with alpha | Particles dither to whole pixels and land on the floor |
| Roll = invulnerable for its full length | I-frames in the middle only, after-images, stamina cost |
| Camera follows the player's centre | Look-ahead, fight framing, exp easing, sway, snapped shake |
| Health bar jumps | Lag trail, low-life heartbeat vignette |
| Effects lit by the room | Effects unlit on their own layer, feeding the glow |
| Impact = the whole screen flashes white | The struck sprite gets two frames of warm gain; screen flash capped at .05, light map capped, star on the struck body |
| Kill frame: the attacker stands inside the foe | Bodies separated by drawn width (`bw`), knockback per hit, the dying body thrown away from the blow and falling that way |
| Damage number printed at the wound, over both bodies | Above the head, offset away from the attacker, outlined, older numbers stepping up a line |
| A second banner crossfades over the first (ghost text) | One banner slot, replaced at once; it clears the target's status words |
| Hit flash = a white or pale-silver silhouette held through hitstop | Two frames on the step clock, a warm per-channel gain so the form and the hue read |
| Placeholder characters: flat limbs, black outlines, same-shape enemy | Palette-indexed part sprites, light-consistent ramps, one hue-shifted selective outline, torch rim, cloth follow-through, a distinct enemy silhouette |
| Slash wake a fixed crescent | Wake measured from the blade's pivot and tip on the strip |
| Text at 9 px in the HUD | Nothing under 11 px; world text on the unlit HUD layer |
| Test by playing | `__step` replays, input injected, stills and console checked every change |

## References

- `references/architecture.md`: the layer stack, the composite step by step, the loop, both clocks, the camera. Read before changing resolution, adding a layer, or moving to WebGL.
- `references/combat.md`: player state machine, attack data, stamina, guard and parry, enemy FSM, telegraph timeline, attack token, poise, crits, status effects, text. Read while building or tuning any fight.
- `references/particles.md`: the pool, each particle kind's drawer, the dither, recipes for parry, heavy, kill, ground burst. Read when adding an effect.
- `references/asset-pipeline.md`: cutting sprite strips from magenta sheets, effect strips from black, icon sheets, pixel-pitch detection, the strip JSON, baking silhouettes and tints, the procedural character method (part maps, ramps, outline, rim, cloth). Read when art arrives, before generating sheets, or before drawing characters in code.
- `references/world-hud-audio-save.md`: level data, solids and one-way ledges, spawns, rest points, death drops, HUD rails and banner, the sound table, music, options, save, menus. Read when building rooms or UI.
- `references/testing.md`: the hooks, a Playwright harness, the parry test, 4K stills, layer reads, console checks. Read before your first capture.
