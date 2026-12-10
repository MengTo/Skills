// All lengths are CSS pixels. The contact point follows the true rounded
// rectangle. Each bead carries volume and velocity across glass, rim and air.
export const beadsPerGlass = 9;
export const splashesPerGlass = 5;
const step = 1 / 90,
  gravity = 310;

function boundary(x, y, w, h, r, out) {
  const qx = Math.abs(x) - w + r,
    qy = Math.abs(y) - h + r;
  const ax = Math.max(qx, 0),
    ay = Math.max(qy, 0),
    n = Math.hypot(ax, ay);
  out.nx = (Math.sign(x) || 1) * (n ? ax / n : Number(qx > qy));
  out.ny = (Math.sign(y) || 1) * (n ? ay / n : Number(qy >= qx));
  return n + Math.min(Math.max(qx, qy), 0) - r;
}
export function rimPhysics(index) {
  const drops = Array.from({ length: beadsPerGlass }, () => ({
    state: 'empty',
  }));
  const splashes = Array.from({ length: splashesPerGlass }, () => ({
    radius: 0,
  }));
  let w = 0,
    h = 0,
    r = 0,
    delay = 0,
    remainder = 0,
    seed = 18317 + index * 2467;
  const normal = { nx: 0, ny: 0 };
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function place(d, state, x, y, radius) {
    Object.assign(d, {
      state,
      x,
      y,
      radius,
      volume: radius ** 3,
      vx: 0,
      vy: 0,
      age: 0,
      ax: x,
      ay: y,
      extension: 0,
      extensionV: 0,
      strain: 0,
      neck: 0,
      angle: 0,
      aspect: 1,
      hold: 0.85 + random() * 1.35,
    });
  }
  function splash(d, x, y, strength) {
    if (strength < 78 || d.radius < 2.2) return;
    let count = strength > 135 ? 3 : 2;
    for (const s of splashes) {
      if (s.radius > 0) continue;
      const radius = 0.62 + random() * 0.61;
      if (d.volume < 2 * radius ** 3) break;
      d.volume -= radius ** 3;
      d.radius = Math.cbrt(d.volume);
      const sign = count % 2 ? -1 : 1;
      Object.assign(s, {
        radius,
        x: x + sign * d.radius * 0.65,
        y: y - 0.6,
        vx: sign * (13 + random() * 25),
        vy: -strength * (0.17 + random() * 0.16),
        age: 0,
      });
      if (!--count) break;
    }
  }
  function flySplashes() {
    for (const s of splashes) {
      if (s.radius <= 0) continue;
      s.vy += gravity * 1.3 * step;
      s.x += s.vx * step;
      s.y += s.vy * step;
      s.age += step;
      if (s.vy > 0 && boundary(s.x, s.y, w, h, r, normal) <= s.radius) {
        const receiver = drops.find(
          (d) =>
            (d.state === 'crest' || d.state === 'rim' || d.state === 'face') &&
            Math.hypot(d.x - s.x, d.y - s.y) < d.radius + 5,
        );
        if (receiver) {
          receiver.volume += s.radius ** 3;
          receiver.radius = Math.cbrt(receiver.volume);
        } else {
          const spare = drops.find((d) => d.state === 'empty');
          if (spare) place(spare, 'face', s.x, s.y, s.radius);
        }
        s.radius = 0;
      } else if (s.age > 0.8 || s.y > h + 28) s.radius = 0;
    }
  }
  function emit() {
    const d = drops.find((d) => d.state === 'empty');
    if (!d) return;
    const side = random() < 0.5 ? -1 : 1;
    const wet = drops.filter(
      (d) => d.state === 'crest',
    );
    let x =
      side *
      (random() < 0.48
        ? w - r + r * (0.46 + 0.5 * random())
        : random() * (w - 2));
    if (wet.length && random() < 0.54) {
      const target = wet[Math.floor(random() * wet.length)];
      x = Math.max(-w + 2, Math.min(w - 2, target.x + (random() - 0.5) * 9));
    }
    place(d, 'fall', x, -h - 24 - random() * 33, 2.05 + random() * 1.75);
    d.vx = side * 2;
    d.vy = 85 + random() * 35;
  }
  function updateDrop(d, dt, touch) {
    d.age += dt;
    let dx = 0,
      dy = 0;
    if (touch && d.state !== 'fall' && d.state !== 'free') {
      const x = d.x - touch.x,
        y = d.y - touch.y,
        distance = Math.hypot(x, y);
      const k = Math.max(0, 1 - distance / 29) ** 2;
      dx = k * (x * (touch.down ? 31 : 4) + touch.vx * 0.8);
      dy = k * (y * (touch.down ? 31 : 4) + touch.vy * 0.8);
    }
    if (d.state === 'fall' || d.state === 'free') {
      d.vy += gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.neck = 0;
      const target =
        d.state === 'fall' ? 1.48 : 1 + 0.36 * Math.exp(-d.age * 8);
      d.aspect += (target - d.aspect) * 0.15;
      d.angle = Math.atan2(d.vx, Math.max(1, d.vy));
      if (d.state === 'fall') {
        const gap = boundary(d.x, d.y, w, h, r, normal);
        if (gap <= d.radius * 0.5 && normal.ny <= 0) {
          d.state = normal.ny < -0.49 ? 'crest' : 'rim';
          d.age = 0;
          d.ax = d.x - gap * normal.nx;
          d.ay = d.y - gap * normal.ny;
          const normalSpeed = d.vx * normal.nx + d.vy * normal.ny;
          d.vx = (d.vx - normalSpeed * normal.nx) * 0.24;
          d.vy = (d.vy - normalSpeed * normal.ny) * 0.24;
          d.aspect = 0.62;
          splash(d, d.ax, d.ay, -normalSpeed);
        }
      }
      if (d.y > h + 72 || Math.abs(d.x) > w + 26) d.state = 'empty';
      return;
    }
    if (d.state === 'crest') {
      // The contact line stays pinned on the upper lip. Along rounded corners
      // only the component of gravity tangent to the glass can pull it loose.
      boundary(d.ax, d.ay, w, h, r, normal);
      const tx = -normal.ny, ty = normal.nx;
      const acceleration = (gravity + dy) * ty + dx * tx;
      const speed = (d.vx * tx + d.vy * ty + acceleration * dt) / (1 + 24 * dt);
      d.ax += tx * speed * dt;
      d.ay += ty * speed * dt;
      const gap = boundary(d.ax, d.ay, w, h, r, normal);
      d.ax -= normal.nx * gap;
      d.ay -= normal.ny * gap;
      d.vx = -normal.ny * speed;
      d.vy = normal.nx * speed;
      d.x = d.ax + normal.nx * d.radius * 0.28;
      d.y = d.ay + normal.ny * d.radius * 0.28;
      d.angle = Math.atan2(-normal.nx, -normal.ny);
      d.aspect += (0.56 - d.aspect) * 0.13;
      const load = Math.max(1, d.radius / 4);
      const pressed = touch?.down && Math.hypot(d.x - touch.x, d.y - touch.y) < 18;
      if (!pressed && normal.ny < -0.42 && d.age * load < 3.9 * d.hold) return;
      d.state = normal.ny < -0.72 ? 'face' : 'rim';
      if (d.state === 'face') {
        d.x = d.ax - normal.nx * d.radius * 0.65;
        d.y = d.ay - normal.ny * d.radius * 0.65;
        d.vy += 5;
      }
      d.age = 0;
      return;
    }
    if (d.state === 'face') {
      // Fine splash residue spreads into the film, freeing the contact point.
      if (d.radius < 1.4 && d.age > 1.7) {
        d.radius = Math.max(0, d.radius - 1.3 * dt);
        d.volume = d.radius ** 3;
        if (d.radius < 0.12) { d.state = 'empty'; return; }
      }
      // Contact-line pinning allows shallow pools to collect on the glass.
      // Gravity wins sooner for a heavier drop, and a press releases the film.
      const pinned =
        d.age < d.hold &&
        d.radius < 5.6 &&
        !(touch?.down && Math.hypot(d.x - touch.x, d.y - touch.y) < 20);
      const drag = pinned ? 16 : 8;
      d.vx += (dx - drag * d.vx) * dt;
      d.vy += (gravity * (pinned ? 0.032 : 0.5) + dy - drag * d.vy) * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle = pinned ? d.angle * 0.88 : Math.atan2(d.vx, Math.max(1, d.vy));
      d.aspect += ((pinned ? 0.59 : 1.14) - d.aspect) * 0.12;
      const gap = boundary(d.x, d.y, w, h, r, normal);
      if (gap < -0.6 || d.vx * normal.nx + d.vy * normal.ny <= 0) return;
      d.ax = d.x - normal.nx * gap;
      d.ay = d.y - normal.ny * gap;
      d.age = 0;
      d.state = 'rim';
    }
    boundary(d.ax, d.ay, w, h, r, normal);
    const tx = -normal.ny,
      ty = normal.nx;
    let speed = d.vx * tx + d.vy * ty;
    speed += ((gravity + dy) * ty + dx * tx - 3.7 * speed) * dt;
    d.ax += tx * speed * dt;
    d.ay += ty * speed * dt;
    const gap = boundary(d.ax, d.ay, w, h, r, normal);
    d.ax -= gap * normal.nx;
    d.ay -= gap * normal.ny;
    d.vx = -normal.ny * speed;
    d.vy = normal.nx * speed;
    if (normal.ny < -0.88 && d.age > 0.28 && Math.abs(speed) < 26) {
      d.state = 'face';
      d.x = d.ax - normal.nx * d.radius * 0.8;
      d.y = d.ay - normal.ny * d.radius * 0.8;
      d.vy = 5;
      d.age = 0;
      d.neck = 0;
      return;
    }
    const underside = Math.max(0, normal.ny);
    // Weight scales with volume; adhesion with the length of the contact line.
    // Viscous creep thins the neck under sustained load. The spring damps recoil.
    const load = (underside * d.volume) / (5.5 * d.radius);
    d.strain += Math.max(0, load - 0.13) * dt;
    const rest =
      d.radius * (0.27 + underside * 0.28 + load * 0.78 + d.strain * 1.85);
    d.extensionV += (66 * (rest - d.extension) - 15 * d.extensionV) * dt;
    d.extension += d.extensionV * dt;
    d.x = d.ax + normal.nx * Math.min(d.extension, d.radius * 0.4);
    d.y =
      d.ay +
      normal.ny * Math.min(d.extension, d.radius * 0.4) +
      Math.max(0, d.extension - d.radius * 0.4);
    const pinch = Math.max(
      0,
      Math.min(1, (d.extension / d.radius - 2.3) / 0.95),
    );
    d.neck =
      Math.max(0, d.radius * (0.79 - 0.22 * d.strain)) *
      (1 - pinch * pinch * (3 - 2 * pinch));
    d.angle = Math.atan2(normal.nx * 0.6, 0.7 + underside);
    d.aspect +=
      (1 + 0.2 * underside + 0.17 * Math.min(2, d.strain) - d.aspect) * 0.12;
    if (d.extension > d.radius * 3.25 && underside > 0.42) {
      d.state = 'free';
      d.age = 0;
      d.vy += d.extensionV;
      d.neck = 0;
    }
  }
  function combine() {
    for (let i = 0; i < drops.length; i++) {
      const a = drops[i];
      if (a.state === 'empty') continue;
      for (let j = i + 1; j < drops.length; j++) {
        const b = drops[j];
        if (b.state !== a.state) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          distance = Math.hypot(dx, dy);
        const pooled = a.state === 'face' || a.state === 'crest';
        const reach = (a.radius + b.radius) * (pooled ? 1.35 : 1);
        if (distance >= reach) continue;
        // A capillary bridge draws both centres inward. Equal and opposite
        // impulses, weighted by mass, keep the common centre of mass on course.
        if (distance > 0.6 * reach) {
          const fraction = b.volume / (a.volume + b.volume);
          const pull = step * 125 * (1 - distance / reach);
          a.vx += dx * pull * fraction;
          a.vy += dy * pull * fraction;
          b.vx -= dx * pull * (1 - fraction);
          b.vy -= dy * pull * (1 - fraction);
          continue;
        }
        const volume = a.volume + b.volume,
          weight = b.volume / volume;
        for (const key of [
          'x',
          'y',
          'vx',
          'vy',
          'ax',
          'ay',
          'extension',
          'extensionV',
          'strain',
        ])
          a[key] += (b[key] - a[key]) * weight;
        a.volume = volume;
        a.radius = Math.cbrt(volume);
        if (pooled) {
          if (a.state === 'face') a.age = 0;
          a.aspect = 0.62;
        }
        b.state = 'empty';
      }
    }
  }
  function integrate(touch) {
    delay -= step;
    if (delay <= 0) {
      emit();
      delay = 0.35 + random() * 0.52;
    }
    for (const d of drops) if (d.state !== 'empty') updateDrop(d, step, touch);
    combine();
    flySplashes();
  }
  return {
    drops,
    splashes,
    fit(width, height, radius) {
      if (width === w && height === h && radius === r) return;
      w = width;
      h = height;
      r = radius;
      for (const d of drops) d.state = 'empty';
      for (const s of splashes) s.radius = 0;
      delay = remainder = 0;
      if (w && h) {
        for (const [i, side] of [-1, 1].entries()) {
          const x = side * Math.max(0, w - r * 0.9) * (0.74 + random() * 0.2);
          const corner = Math.max(0, Math.abs(x) - w + r);
          const y = -h + r - Math.sqrt(Math.max(0, r * r - corner * corner));
          place(drops[i], 'crest', x, y, 3.0 + random() * 1.2);
          drops[i].aspect = 0.59;
        }
        for (let i = 0; i < 90 + index * 9; i++) integrate(null);
      }
    },
    advance(dt, touch) {
      if (!w || !h) return;
      remainder += Math.min(dt, 0.1);
      while (remainder >= step) {
        integrate(touch);
        remainder -= step;
      }
    },
    press(x, y) {
      if (!w || !h) return;
      const gap = boundary(x, y, w, h, r, normal);
      x -= Math.max(0, gap + 1) * normal.nx;
      y -= Math.max(0, gap + 1) * normal.ny;
      const close = drops.find(
        (d) =>
          (d.state === 'face' || d.state === 'rim' || d.state === 'crest') &&
          Math.hypot(d.x - x, d.y - y) < 14,
      );
      if (close) {
        close.volume += 9;
        close.radius = Math.cbrt(close.volume);
        splash(close, close.x, close.y, 105);
        close.aspect = 0.56;
        if (close.state === 'crest') close.age = 4 * close.hold;
        close.vy += 14;
        return;
      }
      const d =
        drops.find((d) => d.state === 'empty') ||
        drops.find((d) => d.state === 'fall');
      if (d) {
        place(d, 'face', x, y, 2.35);
        d.vy = 10;
      }
    },
  };
}
