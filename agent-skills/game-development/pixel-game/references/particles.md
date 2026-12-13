# Particles and effects

## Contents
1. The pool
2. Update
3. Drawing on the art grid
4. Kinds and their drawers
5. Emitters
6. Recipes
7. Hot and cool passes
8. Budget

## 1. The pool

One array for every effect in the game. Plain objects, defaults filled in, swap-remove on death (order does not matter, speed does).

```js
const parts = [];
function P(o) {
  if (parts.length >= 1400) return;                       // a hard cap: a busy fight peaks around 300
  if (o.g && o.fy === undefined) o.fy = level.floor;      // anything that falls lands on the floor
  parts.push(Object.assign({ t: 0, life: 0.5, vx: 0, vy: 0, g: 0, size: 1, col: '#fff', drag: 0, kind: 'px' }, o));
}
```

Give effects that belong to one moment a fixed life. Never make a particle that lives until something else happens; it will leak.

## 2. Update

```js
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.vy += p.g * dt;
    if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }   // frame-rate independent drag
    if (p.kind === 'mote') p.vx += Math.sin(time * 3 + p.wob) * 60 * dt;    // a slow wobble
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.fy !== undefined && p.y > p.fy && p.vy > 0) {                     // one bounce, then rest
      p.y = p.fy;
      if (p.bounced) { p.vx = p.vy = p.g = 0; }
      else { p.bounced = 1; p.vy *= -0.42; p.vx *= 0.55; }
    }
    if (p.home && !p.home.dead) {                                           // drift to a target late in life
      const k = Math.min(1, p.t / p.life);
      p.x = lerp(p.x, p.home.x, k * k * 0.25);
      p.y = lerp(p.y, p.home.y - 60, k * k * 0.25);
    }
  }
}
```

Particles update inside the fixed step, so they freeze during hitstop with everything else. That is what makes a hit read as one frozen picture.

## 3. Drawing on the art grid

Every effect draws on the fx canvas (640×360 for a 1920×1080 scene, PX = 3) at integer fx pixels:

```js
const fxX = x => Math.round((x - camX) / PX);
const fxY = y => Math.round((y - camY) / PX);
```

Sizes are in fx pixels: a 1 is one art pixel. Soft alpha is allowed while drawing; the ordered dither in the composite turns it into whole pixels. Draw cracks on the scene canvas (they are part of the floor and should be lit), world text on the HUD canvas, and timed lights into the light map.

## 4. Kinds and their drawers

`k = t / life`, `a = 1 - k`, `X, Y` = fx position.

**px / mote**: a 1 or 2 px square at alpha a.
```js
c.globalAlpha = a; c.fillStyle = p.col;
c.fillRect(X - (p.size >> 1), Y - (p.size >> 1), p.size, p.size);
```

**spark**: a 3-pixel trail back along its velocity.
```js
for (let i = 0; i < 3; i++) c.fillRect(fxX(p.x - p.vx * i * 0.008), fxY(p.y - p.vy * i * 0.008), 1, 1);
```

**puff** (dust): a main blob plus three offset blobs at a fixed random angle, growing ×2 over its life, alpha `min(1, 1.5a) * .55`, dithered. Blobs are scanline discs of whole pixels:
```js
function blob(c, x, y, r) {
  const n = Math.max(1, Math.round(r));
  for (let i = -n; i < n; i++) {
    const hw = Math.max(1, Math.round(Math.sqrt(n * n - (i + 0.5) ** 2)));
    c.fillRect(x - hw, y + i, hw * 2, 1);
  }
}
```

**ring**: stepped dots on a circle, every third one skipped, the gap pattern turning as it grows; 2 px dots in the first half of its life, 1 px after; `flat` squashes it into a floor ellipse.
```js
const r = lerp(p.r0, p.r1, 1 - (1 - k) ** 2) / PX, n = Math.max(10, Math.round(r * 1.2)), phase = (k * 6) | 0, q = a > 0.5 ? p.w : 1;
for (let i = 0; i < n; i++) {
  if ((i + phase) % 3 === 2) continue;
  const an = (i / n) * Math.PI * 2;
  c.fillRect(Math.round(X + Math.cos(an) * r), Math.round(Y + Math.sin(an) * r * p.flat), q, q);
}
```

**arc** (a blade's wake): three nested crescents, deep (alpha .42, widest), edge, core, and a hot white sliver in the first half of its life. Life is quantised into four steps so it thins in visible stages, like hand-drawn frames.
```js
// a crescent: the outer arc, then an inner arc pulled in by a sine so both ends taper to points
function crescent(c, r, a0, a1, thick) {
  const N = 22, T = r * thick * 1.5;
  c.beginPath();
  for (let i = 0; i <= N; i++) { const an = lerp(a0, a1, i / N); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  for (let i = N; i >= 0; i--) {
    const u = i / N, an = lerp(a0, a1, u), w = T * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.8), q = r - w;
    c.lineTo(Math.cos(an) * q - w * 0.25, Math.sin(an) * q);
  }
  c.closePath(); c.fill();
}

// draw:
const kq = Math.floor(k * 4) / 4;                          // 0, .25, .5, .75
const th = p.th * (1 - kq * 0.8), r = (p.r / PX) * (0.9 + kq * 0.12);
const a1 = p.a0 + (p.a1 - p.a0) * Math.min(1, kq * 2 + 0.5); // the leading edge sweeps out
const a0 = p.a0 + (p.a1 - p.a0) * kq * 0.75;               // the tail catches up
c.save(); c.translate(X, Y); c.scale(p.dir, 1);
c.globalAlpha = 0.42; c.fillStyle = p.deep; crescent(c, r, a0, a1, th * 1.8);
c.globalAlpha = 1;    c.fillStyle = p.edge; crescent(c, r, lerp(a0, a1, 0.04), a1, th * 1.35);
                      c.fillStyle = p.col;  crescent(c, r, lerp(a0, a1, 0.16), a1, th);
if (kq < 0.5) {       c.fillStyle = p.hot;  crescent(c, r, lerp(a0, a1, 0.45), a1, th * 0.3); }
c.restore();
```
Angles: 0 is forward, −π/2 is up (canvas convention), flipped by `dir`.

Measure the wake from the weapon, never guess it. Every frame bakes a `pivot` (the shoulder) and a `tip` point; the wake is centred on the mean pivot of the swing's frames, its outer edge sits on the farthest tip of the active frames, and it runs from the tip's angle on the last wind-up frame to its angle on the follow-through frame:

```js
function swingOf(sheet, wind, hits, follow) {           // frame numbers in, scene px out
  const pts = META[sheet].pts, all = [wind, ...hits, follow], piv = f => pts[f].pivot || pts[f].head;
  const c = all.reduce((s, f) => [s[0] + piv(f)[0] / all.length, s[1] + piv(f)[1] / all.length], [0, 0]);
  const ang = f => Math.atan2(pts[f].tip[1] - c[1], pts[f].tip[0] - c[0]);
  const reach = Math.max(...hits.map(f => Math.hypot(pts[f].tip[0] - c[0], pts[f].tip[1] - c[1])));
  return { x: c[0] * PX, y: c[1] * PX, r: (reach / .92 + 1) * PX, a0: ang(wind), a1: ang(follow) }; // the drawer starts at .9 r
}
// spawn: slashArc(p.x + p.dir * sw.x, p.y + 2 + sw.y, p.dir, sw.r, sw.a0, sw.a1, { life, th })
```

Measured in the starter: light 1 r 120 (−1.84 → .56), light 2 r 117 (.84 → −.83), heavy r 128 (−2.5 → .67), th .09 / .09 / .12, life .18 / .2 / .26. The heavy was a guessed r 160 before; at that size it floated as a separate crescent above the blade. The angles interpolate numerically, so choose wind and follow frames whose tips don't pass directly behind the pivot. Enemies get the same measurement per attack (`arc: false` removes the wake, `arc: [a0, a1]` overrides the angles). Player palette deep `#0f2a8c`, edge `#2a6bff`, core `#8fd0ff`, hot `#fff`. Enemy palette deep `#5a1a08`, edge `#e0521a`, core `#ffd0a0`, hot `#fff4dc`. Parry: gold, r 115, −1.35 → 1.35, th .035, life .45.

**streak**: a tapered triangle from the head back along its velocity, width shrinking with a.
```js
const ex = (p.x - p.vx * p.len - camX) / PX, ey = (p.y - p.vy * p.len - camY) / PX;
const nx = -p.vy, ny = p.vx, l = Math.hypot(nx, ny) || 1, w = (p.w * a * 0.5) / PX;
c.beginPath(); c.moveTo(X, Y);
c.lineTo(ex + (nx / l) * w, ey + (ny / l) * w); c.lineTo(ex - (nx / l) * w, ey - (ny / l) * w);
c.closePath(); c.fill();
```

**flare** (contact star): four stepped arms (lengths .8, .5, .26 of r at thickness 0, 1, 2), short diagonals, a 3×3 hot core. Radius shrinks with a. Keep it small (38–60): a long thin cross reads as a lens flare, and a big star over the attacker hides the attacker. Put it on the struck body, not between the fighters.

**fire**: a blob whose colour steps by age: `#fff6d8` (<.12), `#ffd35a` (<.3), `#ff9a2a` (<.5), `#e0521a` (<.68), `#7a2a1a` (<.84), `#2c2426` smoke; size grows to 25 % of life then shrinks; alpha fades only in the last 20 %. Spawn ~34 per second per brazier with vy −70..−150.

**crack**: a list of stepped floor segments (each PX tall, 2–4 PX long, wandering up by one PX at random), drawn dark on the scene at alpha `min(.75, 2.5a)`, life 4 s.

**light**: no pixels; adds a light to the light map with strength `a² * k`. Use for every flash that should light the room for a moment.

**text**: drawn on the HUD canvas (see combat.md, section 13).

## 5. Emitters

```js
function sparks(x, y, n, col = '#ffe9b0', speed = 600, dir = null) {
  for (let i = 0; i < n; i++) {
    const a = dir === null ? rand(Math.PI * 2) : dir + rand(-0.7, 0.7), v = rand(speed * 0.3, speed);
    P({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 1400, life: rand(0.15, 0.45), col, drag: 3 });
  }
}
function chips(x, y, n, col, dir, floorY) {                 // bits of the thing that was hit
  for (let i = 0; i < n; i++) P({ kind: 'px', x, y, vx: dir * rand(120, 520), vy: -rand(160, 620), g: 2200,
    life: rand(0.5, 0.9), col, size: rand() < 0.3 ? 2 : 1, fy: floorY });
}
function dust(x, y, n, vx = 0) {
  for (let i = 0; i < n; i++) P({ kind: 'puff', x: x + rand(-14, 14), y: y + rand(-6, 2), vx: vx + rand(-90, 90),
    vy: -rand(10, 90), life: rand(0.35, 0.8), col: '92,102,124', size: rand(9, 22), drag: 2.5 });
}
function motes(x, y, n, col, spread = 30, up = 120, home = null) {
  for (let i = 0; i < n; i++) P({ kind: 'mote', x: x + rand(-spread, spread), y: y + rand(-spread, spread),
    vx: rand(-40, 40), vy: -rand(up * 0.3, up), life: rand(0.5, 1.4), col, size: rand() < 0.3 ? 2 : 1, wob: rand(6.28), home });
}
```

Dust is a dark, desaturated version of the floor colour. A light grey dust on a dark floor glows and reads as smoke or magic.

## 6. Recipes

**Footstep**: 1 puff behind the trailing foot when running faster than 220 px/s, each half stride.
**Landing**: 5 puffs, a step sound.
**Skid**: 4 puffs thrown backwards when turning above 230 px/s.
**Roll**: 6 puffs at the start, 1 puff every other step, after-images every 2nd frame.

**Heavy gather** (before the active frame): on the first frame a flat ring (r 110, `flat .2`) at the feet; then each step 2 grit pixels that start 80–170 px from a point above and behind the player and fly into it in .14–.26 s. The energy visibly collects before it lands.

**Ground burst** (heavy hits the floor 150 px ahead):
```js
function groundBurst(x, y, width, dir) {
  const n = (width / 26) | 0;
  sparks(x, y - 10, n, '#ffb45a', 1100, -Math.PI / 2);
  dust(x, y, 6, dir * 60);
  crack(x, y, 46);
  for (let i = 0; i < n; i++) P({ kind: 'px', x: x + rand(-0.5, 0.5) * width, y: y - rand(20), vx: rand(-320, 520) * dir,
    vy: -rand(260, 900), g: 2300, life: rand(0.7, 1.2), col: i % 3 ? '#8f9fb8' : '#dfe9f6', size: i % 4 ? 1 : 2, fy: y });
  for (let i = 0; i < n; i++) P({ kind: 'mote', x: x + rand(-0.5, 0.5) * width, y: y - rand(140), vx: rand(-160, 260) * dir,
    vy: -rand(60, 380), life: rand(0.6, 1.4), col: i % 3 ? '#ff9a3c' : '#ffd890', wob: rand(6) });
  lightPulse(x, y - 20, 300, 'rgba(255,170,90,1)', 0.3, 0.3);
}
```

**Parry**:
```js
const cx = p.x + p.dir * 70, cy = p.y - 80;
slashArc(p.x + p.dir * 20, p.y - 74, p.dir, 115, -1.35, 1.35, { life: .45, col: '#ffd98a', edge: '#ff9a3c', deep: '#7a3a10', th: .035 });
for (let i = 0; i < 12; i++) {                               // a ring of short streaks flying outward
  const an = (i / 12) * Math.PI * 2;
  P({ kind: 'streak', x: cx + Math.cos(an) * 70, y: cy + Math.sin(an) * 70, vx: Math.cos(an) * 500, vy: Math.sin(an) * 500,
      life: .22, col: i % 2 ? '#fff6dc' : '#ffd98a', drag: 6, len: .12, w: 6 });
}
for (let i = 0; i < 90; i++) {                               // a fountain of falling sparks
  const an = rand(Math.PI * 2), v = rand(300, 1500);
  P({ kind: 'streak', x: cx, y: cy, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 250, g: 2200, life: rand(.5, 1.4),
      col: i % 3 ? '#ffb347' : i % 2 ? '#ff7a1a' : '#ffe2a8', drag: 1.2, len: .03, w: 5 });
}
flare(cx, cy, 60, '#ffd98a', .22); sparks(cx, cy, 26, '#fff0b8', 900);
lightPulse(cx, cy, 520, 'rgba(255,200,120,1)', .4, .75);
```

**Kill**: 46 motes over the body (2/3 cold `#bfe6ff`, 1/3 in the foe's colour), half homing to the player; a ring r 160; slow motion .35 s. The body is thrown away from the blow (knockback 640) and falls that way; on landing (.26 s) 10 dust and shake 6; after 1.2 s lying still it dissolves over .7 s through a 4×4 Bayer threshold (whole pixels, never alpha or a white overlay) while motes rise from it (combat.md section 1).

**Telegraph glint**: flare r 46 `#ffe2a8`, life .16, plus 4 white sparks at speed 260.

**Brazier**: fire at ~34/s, an ember mote at ~4/s, a flickering light (r 620) and a glow dot (r 110).

## 7. Hot and cool passes

Draw effects in two passes so the halo only blooms what should glow:

```js
drawParticles('hot');                                        // every kind except puff
gctx.globalCompositeOperation = 'lighter';
gctx.imageSmoothingEnabled = true;
gctx.globalAlpha = 0.22;                                    // more and the contact area blooms over both fighters
gctx.drawImage(fxC, 0, 0, W / 4, H / 4);                    // hot effects feed the halo
gctx.globalAlpha = 1;
drawParticles('cool');                                       // dust, on top, never glowing
```

## 8. Budget

- A quiet room: 50–100 particles (braziers, motes). A heavy hit adds ~40, a parry ~130, a kill ~60.
- The fx canvas is 230k pixels; the dither readback is the fixed cost (~1 ms). Particle count is rarely the bottleneck below 1000; per-particle `createRadialGradient` is, so never give each spark its own gradient. Use `glowDot` only for a handful of sources (eyes, blade tip, braziers).
- If you need thousands (rain, snow), draw them into a separate pre-baked layer: that belongs to `animated-pixel-backgrounds`.
