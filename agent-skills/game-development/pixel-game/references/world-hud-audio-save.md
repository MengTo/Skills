# World, HUD, sound, save and menus

## Contents
1. Level data
2. Entering a level
3. Rest points, death and the dropped currency
4. Room art without a backdrop skill
5. HUD
6. Banner and death text
7. Sound
8. Music
9. Options and save
10. Menus and game states

## 1. Level data

A room is plain data. Code never contains a coordinate that belongs to one room. The starter has a single room, `LEVEL`, with `braziers` (x positions) and `foes`; when you add a second room, grow it into this shape: an array, named lights and props, exits.

```js
const LEVELS = [{
  name: 'THE LOWER HALL',
  w: 3600, floor: 870,
  ambient: 'rgb(72,80,108)',                 // the light map's base: cool and dim indoors, warmer outside
  lightScale: 1,                             // .5–.6 when the ambient is near 128, or lights clip characters to white
  dust: '92,102,124',                        // a dark tone of the floor: dust never glows
  solids: [
    { x: -200, y: 870, w: 4000, h: 400 },     // the floor
    { x: 2430, y: 690, w: 330, h: 18, ow: 1 },// one-way ledges: stand on them, drop with down + jump
    { x: 2880, y: 540, w: 300, h: 18, ow: 1 },
  ],
  spawn: { x: 380 },
  rests: [{ x: 300 }],                        // full heal, refill, respawn enemies, save
  lights: [{ x: 760, y: 760, r: 620, col: 'rgba(255,150,70,.95)', flicker: 1 }],
  props: [{ kind: 'brazier', x: 760 }],
  enemies: [{ type: 'sentinel', x: 1560, x0: 1000, x1: 2350, opts: {} }],  // x0..x1: patrol bounds
  spikes: [], doors: [],
  exit: { x: 3560, to: 1 },
}];
```

Enemy options worth supporting from day one:

- `lead: true` → a tougher variant (tinted strip, ×1.6 hp), whose death triggers the long kill beat (slow motion .5, shake 22, flash .25).
- `pack: 'a'` → shared alert: when one spots you, the pack turns.
- `amb: true` → an ambusher, invisible until you pass, then rises out of the floor over .9 s with rubble, clipped at the floor line (the starter does this on respawn).

## 2. Entering a level

```js
function enterLevel(i, x) {
  L = LEVELS[i];
  bakeRoom(L);                                   // static layers baked once per room
  parts.length = 0;                              // effects never cross a door
  enemies = L.enemies.map(o => new Enemy(o.type, o));
  Object.assign(player, { x: x ?? L.spawn.x, y: L.floor, vx: 0, vy: 0 });
  cam.x = clamp(player.x - 900, 0, L.w - W);    // snap the camera, don't ease in from the last room
  banner = { t: 0, str: L.name, life: 4 };
}
```

Doors and exits: when the player crosses `exit.x`, fade the HUD canvas to black over .35 s, call `enterLevel` at the black frame, fade back over .5 s. The simulation keeps running under the fade, so do it from a timer in `tick`, not with `setTimeout`.

## 3. Rest points, death and the dropped currency

- Resting: stand at a rest point, press interact. Refill life, stamina and potions, respawn every non-boss enemy, save, and show a small menu (rest / level up / leave). The respawn is the cost of healing.
- Death: drop all carried currency as a glowing stain at the death spot, respawn at the last rest. Touching the stain recovers it; dying again before that loses it. This makes every death a short, tense errand instead of a restart.
- On death, clear the area banner; the death text owns the screen.

## 4. Room art without a backdrop skill

The starter's hall is four baked layers at art resolution, drawn ×3 with nearest neighbour:

| Layer | Parallax | Content |
|---|---|---|
| far | .22 | tall windows, cool gradient sky beyond |
| mid | .5 | a dark arcade in silhouette, fading to black at the bottom |
| wall | 1 | the room's own back wall: bricks by hash, arched openings that show the layers behind |
| floor | 1 | a lit lip (2 rows), then flagstone courses darkening with depth |

One-way ledges draw a 112-art-pixel ledge tile repeated across their width, so a ledge of any length works.

Brick colour from a hash of the brick's grid cell (`hash(bx, row)`), not `Math.random`, so a rebake gives the same wall and neighbouring bricks never repeat in a visible pattern. Parallax offsets snap to multiples of PX.

This is a static, tasteful backdrop. Life in it (rain, drifting fog, swaying vines, light shafts, reflections in puddles, a title screen) belongs to `animated-pixel-backgrounds`.

## 5. HUD

Everything here is on the HUD canvas, unlit, in screen space.

```js
function rail(x, y, w, h, value, lag, colour, highlight) {
  const c = hctx;
  c.fillStyle = 'rgba(4,6,12,.78)'; c.fillRect(x - 6, y - 6, w + 12, h + 12);   // a dark plate
  c.fillStyle = '#2e3650';                                                       // a 3 px frame
  c.fillRect(x - 3, y - 3, w + 6, 3); c.fillRect(x - 3, y + h, w + 6, 3);
  c.fillRect(x - 3, y, 3, h); c.fillRect(x + w, y, 3, h);
  c.fillStyle = '#0d1019'; c.fillRect(x, y, w, h);
  if (lag > value) { c.fillStyle = '#ead9a2'; c.fillRect(x, y, Math.round(w * lag), h); }  // what was just lost
  const fw = Math.round(w * value);
  c.fillStyle = colour; c.fillRect(x, y, fw, h);
  c.fillStyle = highlight; c.fillRect(x, y, fw, Math.max(3, (h * 0.3) | 0));    // a top highlight
}
// life: 420×15 at (54, 48); stamina: 300×9 at (54, 81). Widths can grow with the stat.
rail(54, 48, 420, 15, p.hp / p.max, p.hpLag, '#a3262e', '#e2666a');
rail(54, 81, 300, 9, p.sta / p.staMax, 0, p.staFlash > 0 && (time * 12 | 0) % 2 ? '#c84a3a' : '#3e8f3a', '#8fd86a');
// each step: the lag catches up at .35 of the bar per second
p.hpLag = Math.max(p.hp / p.max, p.hpLag - dt * 0.35);
```

- Enemy bar: 96×6 above the head at `h + 40`, red on dark red, with a 2 px cream poise line under it. Only when the enemy is hurt or alert.
- Low life (under 34 %): a radial red vignette whose strength follows a double heartbeat:
  ```js
  const ph = (time * 1.3) % 1;
  const beat = Math.max(Math.exp(-((ph - 0.08) ** 2) / 0.0022), 0.65 * Math.exp(-((ph - 0.3) ** 2) / 0.004));
  ```
- Potions, spells and ability slots: small square frames bottom-left or top-left, with the key under each in 11–12 px capitals. Only what the player can use right now.
- No decorative HUD: no scanlines, no corner brackets, no fake telemetry. If an element tells the player nothing they act on, delete it.
- Minimum text size 11 px at 1080p.

## 6. Banner and death text

```js
// area banner: life 4 s, fade in ×1.5, fade out ×1.2, slowly widening
const a = clamp(Math.min(b.t * 1.5, (b.life - b.t) * 1.2), 0, 1);
// a dark band, transparent at both ends
const g = c.createLinearGradient(0, 0, W, 0);
g.addColorStop(0, 'rgba(4,8,16,0)'); g.addColorStop(0.5, 'rgba(4,8,16,1)'); g.addColorStop(1, 'rgba(4,8,16,0)');
c.globalAlpha = a * 0.55; c.fillStyle = g; c.fillRect(0, y - 70, W, 130);
c.globalAlpha = a; c.font = '500 64px Georgia, serif'; c.textAlign = 'center';
c.save(); c.translate(W / 2, y); c.scale(1 + b.t * 0.012, 1);
c.fillText(b.str.split('').join(' '), 0, 0);   // letter-spaced by spaces: reliable everywhere
c.restore();
c.fillRect(W / 2 - 240 * a, y - 50, 480 * a, 2); // a rule that grows with the fade
```

Advance the banner's `t` in the simulation step, not in the renderer: a renderer-driven timer runs at the display's rate and freezes when a test steps by hand.

Death: after .8 s, fade in a dark band and large spaced red capitals over 1.2 s; respawn at 3.2 s.

## 7. Sound

```js
let AC = null, master = null;
function audioInit() {                       // call on the first key or click: browsers block audio before
  if (AC) return;
  AC = new AudioContext();
  const limiter = AC.createDynamicsCompressor();
  limiter.threshold.value = -6; limiter.ratio.value = 12;
  limiter.attack.value = 0.003; limiter.release.value = 0.2;
  limiter.connect(AC.destination);
  master = AC.createGain(); master.gain.value = 0.32; master.connect(limiter);
}
const jitter = () => 1 + (Math.random() - 0.5) * 0.1;   // ±5 %: repeats never sound stamped
```

A table of named cues. Start with synthesised bodies (filtered noise for whooshes and thuds, short tones for metal) and swap in recorded takes later without touching gameplay code:

| Cue | When | Synth starting point |
|---|---|---|
| swing | light attack starts | bandpass noise 2600→700 Hz, .13 s |
| heavy | heavy starts, enemy strike | bandpass noise 1300→260 Hz, .24 s |
| hit | a blow lands on a foe | lowpass noise 900→200 + triangle 170→60 Hz, .12 s |
| clang | block | square 1240 + triangle 1790 Hz, .3 s, + highpass tick |
| parry | parry | triangle 1560 + sine 2340 + triangle 780 Hz, .7 s, + bright noise |
| hurt | player takes damage | lowpass noise + sawtooth 220→70 Hz |
| step | each half stride, landing | lowpass noise 520→200 Hz, .04 s, quiet |
| roll | roll | lowpass noise 900→240 Hz, .24 s |
| tell | the 60 % glint of a wind-up | sine 1900→2150 Hz, .32 s, quiet but bright |
| grunt | enemy spots you | sawtooth 96→70 Hz |
| thud | heavy hits floor, body falls | lowpass noise 300→60 + sine 70→40 Hz |
| kill | foe dies | triangle 420→90 Hz, .8 s + noise |
| ui | menu move | square 880 Hz, .06 s |

For recorded sounds: 2–4 takes per cue, pick one at random, apply the jitter with `playbackRate`. Decode everything at load. Keep a per-cue cooldown of ~30 ms so 12 sparks don't trigger 12 sounds.

## 8. Music

Two gain nodes, crossfaded with `setTargetAtTime`: the old track falls with time constant .5 s, the new one rises with .9 s. Loop with `AudioBufferSourceNode.loop` and loop points. Layer an extra combat stem that fades in while any enemy is alert and out 3 s after. Music gain around .34 of master; sound effects .8.

## 9. Options and save

```js
const KEY = 'my-game';
const load = (k, defaults) => { try { return Object.assign(defaults, JSON.parse(localStorage.getItem(KEY + k) || '{}')); } catch { return defaults; } };
const OPT  = load('-opts', { shake: 2, sound: 1, music: 1, hints: 1, difficulty: 1 });
const SAVE = load('-save', { level: 0, rest: 0, currency: 0, kills: 0, parries: 0, deaths: 0, flags: {} });
const store = () => { try {
  localStorage.setItem(KEY + '-opts', JSON.stringify(OPT));
  localStorage.setItem(KEY + '-save', JSON.stringify(SAVE));
} catch {} };
```

- `Object.assign(defaults, saved)` means a new option added in an update gets its default instead of `undefined`.
- Save at rest points, on level change and on quit (`pagehide`), never every frame.
- Story progress is a flat `flags` object (`SAVE.flags.gateOpened = true`), not scattered booleans.
- Options that must exist: screen shake (off / half / full), sound and music volume, flash reduction, control hints on or off.

## 10. Menus and game states

```js
let state = 'load';        // 'load' | 'title' | 'play'
let menu = null;           // null | 'pause' | 'rest' | 'inventory' | 'map'
// in tick(): a menu owns input and the world waits
if (menu) { updateMenu(); return; }
if (tap('esc')) { menu = 'pause'; menuIndex = 0; return; }
```

- Menus use the same `tap()` buffer as play, so a key press can never fall through to the game the frame a menu closes.
- Rows are data: `[['Resume'], ['Screen shake', 'shake', ['Off', 'Half', 'Full']], ['Sound', 'sound', ['Off', 'On']], ['Restart']]`. Up/down choose, left/right change a value, confirm runs an action. Changing shake should shake the screen once, so the player feels the setting.
- Mouse: store each row's rectangle when drawing it, hit-test on click.
- Dim the game to 66 % black behind a menu; keep it visible. The menu panel itself is a dark plate with a 3 px rule top and bottom and an amber 3 px bar on the selected row.
- A title screen and a character select are menu states too; their animated art is `animated-pixel-backgrounds`.
