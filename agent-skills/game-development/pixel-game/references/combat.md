# Combat: player, enemies, hit feel, status

## Contents
1. Bodies, movement, separation, knockback
2. Player states
3. Attack data and hit detection
4. Stamina
5. Guard, block, parry
6. Taking damage
7. Enemy data
8. The enemy state machine
9. Telegraph timeline
10. Attack token for groups
11. Poise, stagger, crits
12. Hit feel recipes
13. Damage and status text
14. Status effects
15. Tuning order

The code below is written out long-hand for reading. `assets/starter.html` uses the same logic with shorter names: `st` for state, `wk` for the wind-up scale, `T` for the enemy type, `pl` for the player.

## 1. Bodies, movement, separation, knockback

Bodies are `{x, y, vx, vy, hw, h}` with `y` at the feet. Solids are axis-aligned boxes; `ow: 1` marks a one-way ledge you can stand on and drop through.

```js
function moveBody(e, dt, gravity = 3400) {
  // X first: walls stop horizontal motion
  e.x += e.vx * dt;
  for (const b of level.solids) {
    if (b.ow) continue;
    const overlap = e.x + e.hw > b.x && e.x - e.hw < b.x + b.w && e.y > b.y + 4 && e.y - e.h < b.y + b.h;
    if (!overlap) continue;
    e.x = e.vx > 0 ? b.x - e.hw : b.x + b.w + e.hw;
    e.vx = 0;
  }
  // then Y: floors, one-way ledges, ceilings
  const prevY = e.y;
  e.vy = Math.min(e.vy + gravity * dt, 2600);
  e.y += e.vy * dt;
  const wasGrounded = e.ground; e.ground = false;
  for (const b of level.solids) {
    if (e.x + e.hw <= b.x || e.x - e.hw >= b.x + b.w) continue;
    const landing = e.vy >= 0 && prevY <= b.y + 2 && e.y >= b.y;
    if (landing && !(b.ow && e.drop > 0)) { e.y = b.y; e.vy = 0; e.ground = true; }
    else if (!b.ow && e.vy < 0 && prevY - e.h >= b.y + b.h - 2 && e.y - e.h < b.y + b.h) {
      e.y = b.y + b.h + e.h; e.vy = 0;                       // head hits a ceiling
    }
  }
  return !wasGrounded && e.ground;                           // true on the landing frame: dust + thud
}
```

Movement each step while free to move:

```js
const mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
if (mx) p.dir = mx;
const target = mx * 330;
const turning = mx && p.vx * mx < 0;
const rate = !p.ground ? 7 : turning ? 20 : mx ? 10 : 14;
p.vx = lerp(p.vx, target, 1 - Math.exp(-rate * dt));

if (p.ground) p.coyote = 0.1; else p.coyote -= dt;
if (tap('jump') && p.coyote > 0) {
  if (keys.down) p.drop = 0.22;           // drop through a one-way ledge
  else p.vy = -1350;
  p.coyote = 0;
}
if (!keys.jump && p.vy < -400) p.vy = lerp(p.vy, -400, 1 - Math.exp(-12 * dt)); // short hop on early release
```

Why these rates: 10 to start and 14 to stop gives a body that takes a beat to get going and plants quickly, which reads as weight; 20 on a turn makes direction changes crisp; 7 in the air lets you steer a jump without pivoting in mid-air.

### Fighters never overlap

A body has two widths: `hw`, half the hitbox, and `bw`, half the *drawn* body (the knight 30, the heavy enemy 62, which includes its pauldrons and hunch). After every update, before cloth and camera, push the player and each foe apart until their centres are `pl.bw + e.bw` apart (92 px): the player takes 80 % of the correction and the foe 20 %, and a lunge into the body stops there (`vx = 0` toward it). Skip it during a roll (rolling through to the back is a move), for the dead and for a foe still rising. Without this the kill frame shows the knight standing inside the enemy, which reads as a bug however good the effects are.

```js
function separateBodies() {
  if (pl.dead || pl.st === 'roll') return;
  for (const e of foes) { if (e.dead || e.rise > 0 || Math.abs(pl.y - e.y) > 100) continue;
    const dx = pl.x - e.x, gap = pl.bw + e.T.bw - Math.abs(dx); if (gap <= 0) continue;
    const s = Math.sign(dx) || -e.dir; pl.x += s * gap * .8; e.x -= s * gap * .2; if (s * pl.vx < 0) pl.vx = 0; }
}
```

### Knockback drives the foe back

Each hit gives the foe a separate impulse `kb` away from the attacker, decayed by `exp(-9t)`, so it travels `kb / 9`: light 280 (31 px), heavy 520 (58 px), the killing blow 640 (71 px). It slides over the floor but never off a ledge (`groundAt` one step ahead). Keep it apart from `vx`, which the state machine owns. A chain then pushes the foe back step by step, the attacker's lunge follows it, and the reach tables still connect (light 165 + foe `hw` 40 against a 92 px separation).

### The dying body falls away from the blow

`kill(fromX)` throws the body away from the attacker with the 640 impulse and picks the fall: on its face if struck from behind, on its back if from the front (`fallF` / `fallB`, three frames each: knocked off its feet < .1 s, mid-air < .26 s, lying after). On the landing frame: 10 dust, shake 6, a thud. It lies still for 1.2 s, then dissolves over .7 s with a Bayer dither (whole pixels, no alpha) while motes rise. The lying frame is grounded like a roll (asset-pipeline section 9), weapon flat, so the corpse rests on the floor.


## 2. Player states

| State | Enters on | Leaves on | Notes |
|---|---|---|---|
| idle / run / air | free movement | any action | derived each step from ground and speed |
| roll | roll press, 22 stamina | t ≥ .46 | i-frames .04–.34 s, after-images, ignores body push |
| light1 | light press, 15 | t ≥ .46, or chain, or roll cancel | lunge while t < a1 |
| light2 | light in the 260 ms after light1's a1 | t ≥ .50 | may turn with the stick |
| heavy | heavy press, 30 | t ≥ .98 | gathers grit before a0; ground burst at a0 |
| guard | guard held, sta > 0 | release after .12 s | walk 135 px/s; roll or light out of it |
| parry | a blow lands in guard's first .2 s | t ≥ .3 | light after .12 s chains into a riposte |
| hit | damage | t ≥ .32 | knockback |
| stagger | heavy blow, guard break | t ≥ .8 | no input |
| dead | hp ≤ 0 | respawn after 3.2 s | |

`setState(s)` resets `t`, clears the set of enemies already hit by this swing, and the `fired` flag that makes one-shot effects (the slash arc, the ground burst) happen once.

## 3. Attack data and hit detection

```js
const ATK = {
  light1: { dur: .46, a0: .13, a1: .27, dmg: 22, poise: 34, reach: 165, cost: 15, lunge: 240 },
  light2: { dur: .50, a0: .15, a1: .31, dmg: 26, poise: 38, reach: 175, cost: 15, lunge: 280 },
  heavy:  { dur: .98, a0: .42, a1: .60, dmg: 54, poise: 90, reach: 215, cost: 30, lunge: 200 },
};

// in the attack state:
if (p.ground) p.vx = p.t < A.a1 ? p.dir * A.lunge * (p.t > A.a0 * 0.5 ? 1 : 0.2) : p.vx * Math.exp(-9 * dt);
if (p.t >= A.a0 && !p.fired) { p.fired = true; spawnSlashArc(); }
if (p.t >= A.a0 && p.t <= A.a1) attackHits(A);
if (p.t > A.a1 && p.state === 'light1' && tap('light', 0.26) && useStamina(15)) setState('light2');
else if (p.t > A.a1 + 0.04 && tap('roll') && useStamina(22)) setState('roll');
else if (p.t >= A.dur) setState('idle');

function attackHits(A) {
  const x0 = p.dir > 0 ? p.x - 10 : p.x - A.reach, x1 = p.dir > 0 ? p.x + A.reach : p.x + 10;
  for (const e of enemies) {
    if (e.dead || p.hitSet.has(e)) continue;               // each swing hits each foe once
    if (e.x + e.hw > x0 && e.x - e.hw < x1 && e.y - e.h < p.y + 20 && e.y > p.y - 190) {
      p.hitSet.add(e);
      e.hurt(A.dmg * rand(0.9, 1.1), A.poise, p.x, p.state === 'heavy');
      hitFeel(e, p.state === 'heavy');
    }
  }
}
```

The hitbox starts 10 px behind the player so a foe overlapping your body still gets hit. A ±10 % damage roll keeps numbers from looking stamped.

## 4. Stamina

```js
function useStamina(n) {
  if (p.sta <= 0) { p.staFlash = 0.5; return false; }   // fail only at empty: the last swing is free-ish
  p.sta -= n; p.staDelay = 0.7;
  return true;
}
// each step:
p.staDelay -= dt;
if (p.staDelay <= 0 && p.state !== 'roll') p.sta = Math.min(p.staMax, p.sta + (p.state === 'guard' ? 18 : 52) * dt);
```

Stamina can go negative after a costly action; that is the punishment for spending past empty. The bar flashes red when an action is refused, so the player learns why nothing happened.

## 5. Guard, block, parry

```js
function hurtPlayer(dmg, fromX, o = {}) {
  if (p.dead || p.inv > 0) return false;
  const fromFront = Math.sign(fromX - p.x) === p.dir;
  if (p.state === 'guard' && fromFront && !o.unblockable) {
    if (p.t < 0.2 && o.src && o.melee) {                 // PARRY: guard raised in the last 200 ms
      setState('parry');
      hitstop = 0.12; shake = 10; flash = 0.1;
      parryEffects(p.x + p.dir * 70, p.y - 80);         // gold arc, ring streaks, falling sparks, flare, light
      o.src.stagger(1.9);
      worldText(o.src, 'STANCE BROKEN');
      return 'parry';
    }
    p.sta -= dmg * 0.9; p.staDelay = 1;                  // BLOCK: stamina pays instead of life
    p.vx = -p.dir * 260; shake = 6; hitstop = 0.05;
    if (p.sta <= 0) { p.sta = 0; setState('stagger'); p.staDelay = 1.4; worldText(p, 'GUARD BROKEN'); }
    return 'block';
  }
  // ...taking damage, section 6
}
```

Design notes:

- The parry window is measured from the moment guard *started* (`p.t` in the guard state), not from the press, so holding guard forever never parries. Players must time it against the telegraph.
- 200 ms is generous enough to be learnable with a 60 % glint. Tighten to 150 ms for a hard mode; never below 100.
- A ranged shot that reaches a guard in its window is deflected: flip its team, reverse it, ×1.6 damage. Without the window, a block is just stamina.
- After a parry, let the light button chain straight into a swing after 120 ms; the riposte must feel like one motion.

## 6. Taking damage

```js
p.hp -= dmg;
p.inv = 0.55; p.white = 0.8;                 // i-frames + white flash
shake = 14; hitstop = 0.09; flash = 0.12;
p.vx = Math.sign(p.x - fromX || 1) * 420; p.vy = -380;
worldText(p, '-' + Math.round(dmg), '#ff8c7a');
if (p.hp <= 0) die(); else setState(o.heavy ? 'stagger' : 'hit');
```

While `inv > 0` (outside a roll) draw the player at alpha .55 on every other 1/30 s: the flicker says "you can't be hit right now".

## 7. Enemy data

```js
const ENEMY_TYPES = {
  sentinel: {
    hp: 180, poise: 80, speed: 96, hw: 30, h: 165, turn: .7, range: 210, spot: 820, combo: 2,
    col: '#d29a52',                                       // the colour of its chips when hit
    atks: [
      // tw: wind-up (the tell), th: strike, tr: recovery (the opening)
      { wind: 'windSweep',  hit: 'strikeSweep',  tw: .72, th: .22, tr: .66, reach: 230, dmg: 18, lunge: 300 },
      { wind: 'windCleave', hit: 'strikeCleave', tw: 1.0, th: .24, tr: .90, reach: 190, dmg: 28, lunge: 120, heavy: true },
    ],
  },
};
// a level places them with patrol bounds
enemies: [{ type: 'sentinel', x: 1560, x0: 1000, x1: 2350 }]
```

Fields the starter's `Enemy` class reads, so a new type needs no code change:

- Required on the type: `sheet` (a strip with the animations `idle`, `walk`, `recover`, `stagger`, and each attack's `wind` and `hit`, plus per-frame points `eye`, `tip` and `pivot`), `hp`, `poise`, `speed`, `hw` (torso half-width, narrower than the sprite on purpose: bodies may overlap a little, which reads as contact), `h` (hitbox height), `turn`, `range`, `spot`, `col` (chip colour), `combo` (most swings in a row; 1 = never chains), `atks`.
- Optional on the type: `top`, the highest ink of the idle frame above the feet. The text lanes start there, so a weapon held above the head never runs through the health bar. Defaults to `h`.
- Required on an attack: `wind`, `hit` (animation names), `tw`, `th`, `tr`, `reach`, `dmg`, `lunge`.
- Optional on an attack: `w` (pick weight, default 1), `heavy` (staggers the player, shakes the floor), `arc` (`false` for no wake, `[a0, a1]` to override the measured angles; by default the wake is measured from the frames' `pivot` and `tip` points, particles.md section 4), `arcY` and `arcR` (override where it sits), `status` (`'burn'` or `'chill'`, applied only when the blow lands on the body).

A `wind` animation may have several frames: they play over the first 45 % of `tw` and the last one holds. Attacks are picked by weight; a type with one attack is fine.

Types that carry a fight (soldier, brute, boss) want at least one fast and one slow attack: the contrast is the game, because the player must read which is coming. Fodder can have a single short attack.

Archetype starting points (tune from these):

| Archetype | hp | poise | speed | turn | tw (fast / slow) | Notes |
|---|---|---|---|---|---|---|
| fodder | 60 | 25 | 140 | .35 | .45 / – | dies in 3 lights; teaches spacing |
| soldier | 120 | 50 | 120 | .5 | .55 / .85 | two attacks, combo 2 |
| brute | 260 | 120 | 80 | .9 | .8 / 1.2 | heavy staggers you; punish recovery |
| archer | 70 | 20 | 110 | .4 | .6 (draw) | keeps range 400–600; shots are parryable |
| caster | 90 | 30 | 90 | .5 | 1.0 (cast) | projectile or ground burst; flinches on any hit |

## 8. The enemy state machine

```js
update(dt) {
  const dx = player.x - this.x, ad = Math.abs(dx);
  const spot = !player.dead && ad < T.spot && Math.abs(player.y - this.y) < 260;
  if (spot) { if (!(this.alert > 0)) worldText(this, '!'); this.alert = 3.5; }
  else if (this.alert > 0) { this.alert -= dt; if (this.alert <= 0) worldText(this, '?'); }
  this.cd -= dt;

  switch (this.state) {
    case 'idle': case 'chase': {
      if (!spot && !(this.alert > 0)) { this.state = 'idle'; lookAroundSometimes(); break; }
      this.state = 'chase';
      const face = Math.sign(dx) || this.dir, behind = face !== this.dir;
      if (behind) {                                   // turning takes time: being behind it is an advantage
        this.turnT += dt;
        if (this.turnT >= T.turn) { this.dir = face; this.turnT = 0; this.cd = Math.max(this.cd, 0.25); }
      } else this.turnT = 0;
      let v = !behind && ad > T.range * 0.8 ? this.dir * T.speed : 0;
      const ahead = this.x + Math.sign(v) * (this.hw + 16);
      if (v && (!groundAt(ahead, this.y) || ahead < this.x0 || ahead > this.x1)) v = 0;   // no ledges, stay at post
      this.vx = lerp(this.vx, v, 1 - Math.exp(-10 * dt));
      if (this.cd <= 0 && this.ground && !behind && ad < T.range && holdsAttackToken(this)) {
        this.atk = T.atks[rand() < 0.6 ? 0 : 1];
        this.state = 'wind'; this.t = 0; this.glint = false; this.chain = 0; this.windScale = 1;
      }
      break;
    }
    case 'wind': {                                    // the tell
      this.vx *= Math.exp(-10 * dt);
      const tw = this.atk.tw * this.windScale;
      if (this.t > tw * 0.6 && !this.glint) { this.glint = true; glintAt(weaponTip(this)); sfx.tell(); }
      if (this.t >= tw) { this.state = 'strike'; this.t = 0; this.did = false; this.vx = this.dir * this.atk.lunge; }
      break;
    }
    case 'strike': {
      this.vx *= Math.exp(-6 * dt);
      const a = this.atk, cx = this.x + this.dir * a.reach * 0.5;
      if (!this.did && Math.abs(player.x - cx) < a.reach * 0.5 + player.hw && Math.abs(player.y - this.y) < 130) {
        this.did = true;
        hurtPlayer(a.dmg, this.x, { src: this, melee: true, heavy: a.heavy });
      }
      if (this.t >= a.th) {
        this.state = 'recover'; this.t = 0;
        this.again = this.chain < T.combo - 1 && rand() < 0.35;   // decide the follow-up once
      }
      break;
    }
    case 'recover': {                                 // the opening
      this.vx *= Math.exp(-8 * dt);
      if (this.again && ad < T.range * 1.5 && this.t >= this.atk.tr * 0.3) {
        this.again = false; this.chain++;
        this.dir = Math.sign(dx) || this.dir;
        this.atk = T.atks[0]; this.windScale = 0.7;   // the follow-up is quicker, and still telegraphed
        this.state = 'wind'; this.t = 0; this.glint = false;
      } else if (this.t >= this.atk.tr) { this.state = 'chase'; this.cd = rand(0.5, 1.3); }
      break;
    }
    case 'stagger':
      this.vx *= Math.exp(-6 * dt);
      if (this.t >= this.stT) { this.state = 'chase'; this.cd = 0.5; }
      break;
  }
  moveBody(this, dt);
}
```

Decide random branches once (at a state change), never per frame with a per-frame probability: per-frame rolls make behaviour depend on frame rate and are impossible to tune.

## 9. Telegraph timeline

For a wind-up of length `tw`:

| Time | Visual | Sound | Player should |
|---|---|---|---|
| 0 | wind pose (weapon drawn back), eye glow ×2, eye light on the room | grunt | notice |
| .4·tw | the held pose trembles 1 art px at 90 Hz | – | get ready |
| .6·tw | glint flare (r 46) + 4 white sparks at the weapon tip | high "tell" tone, 1.9→2.15 kHz | raise guard now for a parry, or roll |
| tw | strike frame, lunge, slash wake in the foe's colour, dust | heavy whoosh | – |
| tw + th | recovery pose | – | punish |

The weapon tip comes from per-frame points baked with the strip (see asset-pipeline), so the glint sits on the art. Use a warm wake colour for enemies (orange core, `#e0521a` edge) and a cool one for the player, so at a glance you know whose blade it was.

## 10. Attack token for groups

The starter has this (`holdsToken`), checked as the last condition before a wind-up starts, so a foe only takes the token when it is actually about to attack:

```js
let tokenHolder = null;
function holdsAttackToken(e) {
  if (tokenHolder && (tokenHolder.dead || !['wind', 'strike', 'recover'].includes(tokenHolder.state))) tokenHolder = null;
  if (tokenHolder && tokenHolder !== e) return false;
  tokenHolder = e; return true;
}
```

Ranged enemies take a separate token or none. Bosses ignore it.

Foes also push each other apart after their updates, each moving half the overlap (`separateFoes()`: keep `hwA + hwB + 12` between centres). Without it two foes chasing the same player merge into one sprite, and the one behind can never reach its range.

## 11. Poise, stagger, crits

```js
hurt(dmg, poiseDmg, fromX, heavy) {
  const fromBack = Math.sign(fromX - this.x) !== this.dir && this.state !== 'stagger';
  if (!(this.alert > 0)) { dmg *= 1.5; worldText(this, 'UNAWARE'); }
  if (this.state === 'stagger') {
    dmg *= 1.6;
    if (!this.popped) { this.popped = true; critPop(this, 'RIPOSTE', 1.6); }   // one big word per opening
  } else if (fromBack) { dmg *= 2.2; poiseDmg = 999; critPop(this, 'BACKSTAB', 2.2); }
  this.hp -= dmg; this.poise -= poiseDmg; this.hitAt = clock;
  this.vx = Math.sign(this.x - fromX) * (heavy ? 420 : 200);
  if (this.hp <= 0) return this.kill();
  if (this.poise <= 0 && this.state !== 'stagger') { this.stagger(1.2); worldText(this, 'STAGGERED'); }
}
stagger(seconds) { this.state = 'stagger'; this.t = 0; this.stT = seconds; this.poise = this.T.poise; this.atk = null; this.popped = false; }
```

Poise numbers: a foe with 80 poise staggers from three lights (34 each) or one heavy (90). Brutes at 120 need a heavy plus a light. Interrupting a wind-up with poise damage is the reward for aggression; interrupting with any hit (no poise) makes enemies trivial.

## 12. Hit feel recipes

```js
function hitFeel(e, heavy) {
  hitstop = Math.max(hitstop, heavy ? 0.14 : 0.08);
  shake   = Math.max(shake,   heavy ? 14 : 7);
  const cx = e.x + p.dir * e.hw * 0.15, cy = e.y - e.h * 0.55;     // on the struck body, not between the fighters
  flare(cx, cy, heavy ? 54 : 38, '#cfeaff', 0.1);
  sparks(cx, cy, heavy ? 8 : 4, '#ffe2a8', 700, p.dir > 0 ? 0 : Math.PI);  // along the swing, away from the attacker
  chips(cx, cy, heavy ? 10 : 6, e.T.col, p.dir, e.y);              // its own material, bouncing once
  lightPulse(cx, cy, 280, 'rgba(170,210,255,1)', 0.14, 0.25);
  if (heavy) streaks(e.x, e.y - e.h * 0.5, 4, '#c8d4e6', 1000);   // few, and not pure white
  sfx.hit();
}

// every flash request below is capped in the composite at FLASH_MAX (.05): the room never whites out, and the struck sprite only warms
let pop = null;                                                   // the crit banner has ONE slot
function critPop(e, word, mult) {
  for (const p of parts) if (p.kind === 'text' && p.tg === e) p.t = p.life;   // it supersedes that target's status words
  pop = { x: e.x, y: e.y - e.top - 240, str: word, sub: 'CRITICAL  ×' + mult, t: 0, life: 1.3 };   // replaces the old one at once
  ring(e.x, e.y - e.h * 0.5, 170, '#ffe9a8');
  flash = Math.max(flash, 0.1); hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 13);
}

function kill(fromX) {
  const away = Math.sign(this.x - fromX) || -this.dir;
  this.kb = away * 640; this.fallF = away === this.dir;           // thrown away from the blow; face down if struck from behind
  hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 12); flash = Math.max(flash, 0.12);
  slowmo = Math.max(slowmo, 0.35);                                // the last beat lingers
  for (let i = 0; i < 46; i++) mote({ home: i % 2 ? player : null });   // half fly to the player
}
```

Never crossfade two banners: a parry's STANCE BROKEN followed by a riposte's RIPOSTE, or two crits in a chain, then show as doubled ghost text. One slot, replaced the moment a new one arrives, drawn on the HUD layer, rising 26 px over its 1.3 s life.

The hit flash lasts two frames on the step `clock` (which runs through hitstop, so the freeze cannot stretch it into a white silhouette held for 8 frames), and it is a warm gain per channel, never a mix toward white, so the form and the material's hue still read:

```js
const hitFlash = since => since < 1.5 / 60 ? .6 : since < 2.5 / 60 ? .28 : 0;   // since = clock - e.wt
// in the composite, per pixel of tone t (1..4); outline pixels (tone 0) are skipped, so the shape keeps its edge.
// Scaling keeps dark darker than light (the form) and keeps the hue (iron stays iron, pushed warm), where a mix toward
// white or a one-tone lift turned a struck iron body pale silver on the frame people pause on
if (k > 0 && t > 0) c = rgb(r * (1 + .5 * k) + 12 * k, g * (1 + .25 * k) + 6 * k, b * (1 - .05 * k));   // clamp to 255
```

For painted strips, which have no tones, add a baked warm copy of the strip over itself (`warmCopy`, asset-pipeline.md section 7: the strip × #ffb070) with `'lighter'` at .35 then .18 for one frame each; a white silhouette loses the form and the hue. While the blade is buried in a body (hitstop), shrink its halo from 60 px to 30 and its strength from .8 to .4, and its cool light from 240 px at .35 to 140 at .18; make the hit light warm (`rgba(255,214,170)`). Lights do not decay during hitstop, so a cool light held over a struck body for 8 frames reads as a silver body.

A staggered enemy shakes `round(sin(t * 40) * 3)` px; a held wind-up trembles ±1 art px. Motion in an otherwise still pose is the cheapest readable signal there is.

## 13. Damage and status text

- World text is drawn on the HUD canvas (unlit, full resolution), positioned in world space.
- Damage numbers sit **above the head**, never on a body: x = target x + 22 px toward the side away from the attacker (drifting out 12 more), y = `top + 50` above the feet plus `32` per stack line, where `top` is the top ink of the pose the target is showing now (bake it per frame: `META.tops[f] = (ay − inkTop(frame f)) × PX`), eased at 12/s and clamped to 40…standing top + 60. Measured from the standing height, a crit lands on the blade of an axe raised overhead; rising 18 px over a .9 s life. They follow the target as it is knocked back. When a new number lands on a target that still shows one, the older ones step up a line (eased at rate 18/s), three at most; the fourth is dropped. Without the stack a chain's numbers print on top of each other; at the wound they print on both bodies.
- Numbers are 27 px bold serif, 32 px for a crit, with a 6 px dark stroke (`#090b12`) so they read over a white flash, a glow or a torch: white for normal, warm gold with a ✦ for crits, ▲ for a weakness hit, ▼ for a resisted one, red for damage taken.
- Status words: 22 px capitals (BLOCKED, STAGGERED, STANCE BROKEN, UNAWARE, BURNING, CHILLED) at the word lane, drifting up 32 px at most (vy −40 over .8 s) so they never rise into the banner 90 px above. A banner on the same target clears them.
- Big pop: 50 px bold gold with an 8 px dark stroke and a 3 px darker drop, scale `1 + .7 * (1 - min(1, t / .16))²`, life 1.3 s, with a 19 px "CRITICAL ×n" under it. One slot (section 12).
- Lanes, measured up from the sprite's top ink (`top`, see section 7), as one table so nothing collides: hp bar `top + 18`, numbers `top + 50` (from the current pose's top) stacking up 32 a line, words and "!" `top + 150`, the big pop `top + 240`. For the player, use the same lanes from `pl.top`.

## 14. Status effects

| Effect | On | Duration | Per second | Other | Word | Particles |
|---|---|---|---|---|---|---|
| burn | player / foe | 3.2 s | 5 hp (player never below 1 from burn) | cancelled by soak | BURNING | embers rising from the body |
| chill | player | 3.5 s | – | ground speed −42 %, −30 stamina on apply | CHILLED | frost motes, a pale tint |
| soak | player | 7 s | – | cancels burn, immune to burn | SOAKED | drips |
| freeze | foe | 2 s | – | halts AI; a heavy hit shatters it ×1.25 | FROZEN | ice shards on shatter |
| shock | foe | .8 s | 6 hp | stunned, flickering bolts on the body | ELECTROCUTED | 2-segment pixel bolts |
| weakness / resistance | foe type | – | – | ×1.5 / ×.5 for a damage kind | ▲ / ▼ prefix | – |

Rules:

- A status comes from data on the attack (`status: 'burn'`) and is applied only when the blow lands on the body: a block, a parry or an i-frame roll stops it.
- Re-applying refreshes the duration but keeps the running tick, so repeated hits never stack or restart the damage.
- Damage ticks once a second on game time (it pauses in hitstop like everything else), shown as small numbers in the status colour.
- The tint is a silhouette of the strip in the status colour, baked once on first use and drawn over the sprite at alpha .2 ± .08 on a fast sine. Never `ctx.filter` per frame.
- The word and a ring appear once, on the first application.

The starter's version, for the player:

```js
const STATUS = {
  burn:  { dur: 3.2, dps: 5, word: 'BURNING', col: '#ffb070', tint: '#ff7a2a' },
  chill: { dur: 3.5, slow: .58, sta: 30, word: 'CHILLED', col: '#cfeeff', tint: '#9fd8ff' },
};
function applyStatus(kind) {
  const S = STATUS[kind], had = pl.fx[kind];
  pl.fx[kind] = { t: S.dur, tick: had ? had.tick : 1 };          // refresh the time, keep the tick
  if (!had) { text(pl.x, pl.y - 196, S.word, S.col, 22); ring(pl.x, pl.y - 60, 110, S.col, .3, 2); }
  if (S.sta) { pl.sta -= S.sta; pl.staDelay = 1; }
}
function updStatus(dt) {                                          // called from the player's update
  for (const k in pl.fx) {
    const S = STATUS[k], s = pl.fx[k];
    if ((s.t -= dt) <= 0 || pl.dead) { delete pl.fx[k]; continue; }
    if (S.dps && (s.tick -= dt) <= 0) {
      s.tick += 1;
      const d = Math.min(S.dps, pl.hp - 1);                       // burn never takes the last point
      if (d > 0) { pl.hp -= d; dmgNum(pl, d, pl.x - pl.dir, '#ffa070'); }   // in the number lane, like any damage
    }
    if (k === 'burn' && rand() < .45) P({ kind: 'fire', x: pl.x + rnd(-16, 16), y: pl.y - rnd(20, 100), vy: -rnd(60, 130), life: rnd(.25, .45), size: rnd(5, 10) });
    if (k === 'chill' && rand() < .25) P({ kind: 'mote', x: pl.x + rnd(-24, 24), y: pl.y - rnd(10, 110), vy: rnd(10, 40), life: rnd(.5, .9), col: '#e6f6ff', wob: rnd(6) });
  }
}
// in hurtPlayer, after damage: if (o.status) applyStatus(o.status);
// in movement: target speed × (pl.fx.chill ? STATUS.chill.slow : 1)
// in drawPlayer: drawChar('knight', f, x, y, dir, { ..., tint: [packC(STATUS[k].tint), .2 + .08 * Math.sin(time * 12)] })   // mixed per pixel, outline kept
```

For enemies, the same shape lives on the enemy: freeze sets the state to a frozen pause, shock to a short stun, and both skip the AI while their timer runs.

## 15. Tuning order

1. Movement speed and jump, against a flat floor and one ledge.
2. Light attack windows and lunge, against a dummy that only takes hits.
3. Hitstop and shake values, until a light hit feels like a hit with the sound off.
4. One enemy with one attack: wind-up length until a new player can react on the second try.
5. Parry window against that wind-up.
6. Stamina costs until spamming runs dry in four to five actions.
7. Second attack, combo chance, cooldowns.
8. Damage so a fair fight lasts 15–30 s and the player survives four or five mistakes.
