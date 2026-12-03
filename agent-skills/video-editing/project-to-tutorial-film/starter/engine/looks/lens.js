/* lens.js: L.lens(plane, t, { beats: [{ in, out, at: rect, ry, rx, push }] }): the camera's lens on a window. On the word that names a part, the
   window turns 8 to 14 degrees and comes closer, and only that part stays in focus; then it is flat again. L.lens.wc(el): paint this element once and only move it. */
(function () {
  'use strict';
  const L = window.L || (window.L = {});
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const io = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const sine = (x) => {
    x = clamp(x);
    return 0.5 - 0.5 * Math.cos(Math.PI * x);
  };
  const f = (v, d = 3) => +(+v).toFixed(d);
  const st = (el, p, v) => {
    const k = '_ln' + p;
    if (el[k] !== v) {
      el[k] = v;
      el.style[p] = v;
    }
  };
  const DEG = Math.PI / 180;
  const W = 1920,
    H = 1080;
  const rectAt = (r, t) => (typeof r === 'function' ? r(t) : r);
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];

  function fxOf(host, o) {
    if (host._lensFx) return host._lensFx;
    const N = o.slices || 16,
      Bmax = o.blur ?? 9;
    const box = document.createElement('div');
    box.className = 'lens-fx';
    box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: W + 'px',
      height: H + 'px',
      pointerEvents: 'none',
      zIndex: String(o.z ?? 20),
      display: 'none',
    });
    const sl = [];
    let prev = 0;
    for (let i = 0; i < N; i++) {
      const Bi = (Bmax * (i + 1)) / N,
        beta = Math.sqrt(Bi * Bi - prev * prev);
      prev = Bi;
      const bf = `blur(${f(beta, 3)}px) brightness(1.006) saturate(1.01)`;
      const d = document.createElement('i');
      Object.assign(d.style, {
        position: 'absolute',
        inset: '0',
        display: 'block',
        backdropFilter: bf,
        webkitBackdropFilter: bf,
      });
      box.appendChild(d);
      sl.push(d);
    }
    const vg = document.createElement('i');
    Object.assign(vg.style, {
      position: 'absolute',
      inset: '0',
      display: 'block',
      background: 'radial-gradient(ellipse 80% 84% at 50% 48%, transparent 56%, rgba(2,3,8,.34) 100%)',
    });
    box.appendChild(vg);
    host.appendChild(box);
    return (host._lensFx = { box, sl, vg, N });
  }

  function halfFrame(q, n) {
    const R = [
        [0, 0],
        [W, 0],
        [W, H],
        [0, H],
      ],
      out = [];
    const sd = (p) => (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1];
    for (let i = 0; i < 4; i++) {
      const a = R[i],
        b = R[(i + 1) % 4],
        da = sd(a),
        db = sd(b);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const k = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    }
    return out;
  }
  const pathOf = (polys) =>
    polys
      .filter((p) => p.length > 2)
      .map((p) => 'M' + p.map((q) => `${f(q[0], 1)} ${f(q[1], 1)}`).join('L') + 'Z')
      .join('');

  function flat(plane) {
    st(plane, 'transform', '');
    plane.removeAttribute('data-lens');
    if (plane._lnDeco) {
      plane.removeAttribute('data-deco');
      plane._lnDeco = false;
    }
  }

  function pose(t, o) {
    let best = null;
    for (const b of o.beats || []) {
      const dIn = b.dIn ?? 1.0,
        dOut = b.dOut ?? 0.8,
        a = b.in,
        z = b.out ?? Infinity;
      if (t < a || t > z + dOut) continue;
      const k = io((t - a) / dIn) * (1 - io((t - z) / dOut));
      if (!best || k > best.k) best = { b, k };
    }
    if (!best || best.k <= 0.0005) return { k: 0 };
    const { b, k } = best;

    const rk = [[b.in, b.at]].concat(b.racks || []);
    let S = rectAt(rk[0][1], t),
      F = S;
    for (let i = 1; i < rk.length; i++) {
      const a = rk[i][0];
      if (t < a) break;
      const R = rectAt(rk[i][1], t);
      const e1 = io((t - a) / 0.9),
        e2 = sine((t - a) / 0.5);
      S = lerpR(S, R, e1);
      F = lerpR(F, R, e2);
    }
    const keep = b.keep ? rectAt(b.keep, t) : F;

    const age = Math.max(0, t - b.in);
    const ry = (b.ry ?? 11) + 1.1 * Math.sin(age * 0.23 + 0.6) - 0.5,
      rx = (b.rx ?? 3) + 0.6 * Math.sin(age * 0.17 + 2.1);
    const push = (b.push ?? 1.18) * (1 + 0.004 * Math.min(age, 10));
    const c = mid(S),
      cy = b.carry ?? 0.34,
      land = typeof b.land === 'function' ? b.land(c) : b.land || [lerp(c[0], W / 2, cy), lerp(c[1], H / 2, cy)];
    return {
      k,
      S,
      F,
      keep,
      ry: ry * k,
      rx: rx * k,
      s: 1 + (push - 1) * k,
      c,
      to: [lerp(c[0], land[0], k), lerp(c[1], land[1], k)],
      dist: o.dist || b.dist || 2100,
    };
  }
  const lerpR = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

  function project(P, p) {
    const th = P.ry * DEG,
      ph = P.rx * DEG,
      s = P.s;
    const x = (p[0] - P.c[0]) * s,
      y = (p[1] - P.c[1]) * s;
    const y1 = y * Math.cos(ph),
      z1 = y * Math.sin(ph);
    const x2 = x * Math.cos(th) + z1 * Math.sin(th),
      z2 = -x * Math.sin(th) + z1 * Math.cos(th);
    const q = P.dist / (P.dist - z2);
    return [P.to[0] + x2 * q, P.to[1] + y1 * q, z2];
  }

  function lens(plane, t, o = {}) {
    const P = pose(t, o);
    const host = o.fx || plane.parentElement,
      FX = fxOf(host, o);
    if (P.k <= 0.0005) {
      flat(plane);
      st(FX.box, 'display', 'none');
      return P;
    }
    plane.setAttribute('data-lens', '');

    if (!plane.hasAttribute('data-deco')) {
      plane.setAttribute('data-deco', '');
      plane._lnDeco = true;
    }

    st(plane, 'transformOrigin', `${f(P.c[0], 4)}px ${f(P.c[1], 4)}px`);
    st(
      plane,
      'transform',
      `translate(${f(P.to[0] - P.c[0], 4)}px, ${f(P.to[1] - P.c[1], 4)}px) perspective(${f(P.dist, 2)}px) rotateY(${f(P.ry, 6)}deg) rotateX(${f(P.rx, 6)}deg) scale(${f(P.s, 7)})`,
    );
    bandOf(plane, P);

    const p0 = project(P, P.c),
      px = project(P, [P.c[0] + 500, P.c[1]]),
      py = project(P, [P.c[0], P.c[1] + 300]);
    const m11 = px[0] - p0[0],
      m12 = px[1] - p0[1],
      m21 = py[0] - p0[0],
      m22 = py[1] - p0[1],
      det = m11 * m22 - m12 * m21 || 1;
    const dz1 = px[2] - p0[2],
      dz2 = py[2] - p0[2];
    const ga = (dz1 * m22 - dz2 * m12) / det,
      gb = (dz2 * m11 - dz1 * m21) / det,
      gn = Math.hypot(ga, gb) || 1e-6;
    const d = [ga / gn, gb / gn];

    const pf = project(P, mid(P.F)),
      keepPts = [
        [P.keep.x, P.keep.y],
        [P.keep.x + P.keep.w, P.keep.y],
        [P.keep.x, P.keep.y + P.keep.h],
        [P.keep.x + P.keep.w, P.keep.y + P.keep.h],
      ].map((q) => project(P, q));
    const along = (q) => (q[0] - pf[0]) * d[0] + (q[1] - pf[1]) * d[1];
    const band0 = Math.max(24, ...keepPts.map((q) => Math.abs(along(q)) + 18));

    const reach = Math.max(260, (Math.abs(d[0]) * W + Math.abs(d[1]) * H) * 0.42),
      N = FX.N;
    st(FX.box, 'display', 'block');
    for (let i = 0; i < N; i++) {
      const del = band0 + (reach * (i + 0.5)) / N;
      const pa = halfFrame([pf[0] + d[0] * del, pf[1] + d[1] * del], d),
        pb = halfFrame([pf[0] - d[0] * del, pf[1] - d[1] * del], [-d[0], -d[1]]);
      const path = pathOf([pa, pb]),
        el = FX.sl[i];
      st(el, 'clipPath', path ? `path(evenodd, '${path}')` : 'inset(50%)');
      st(el, 'opacity', String(f(P.k, 4)));
    }
    st(FX.vg, 'opacity', String(f(P.k, 4)));
    P.ready = null;
    return P;
  }

  function bandOf(plane, P) {
    const root = plane.parentElement,
      B = root && root._ccaBand;
    if (!B) return;
    let M;
    try {
      M = new DOMMatrix().translate(P.c[0], P.c[1]).multiply(new DOMMatrix(plane.style.transform)).translate(-P.c[0], -P.c[1]);
    } catch (e) {
      return;
    }
    const W0 = root.offsetWidth || W,
      H0 = root.offsetHeight || H;
    const pt = (x, y) => {
      const q = M.transformPoint(new DOMPoint(x, y));
      return [q.x / q.w, q.y / q.w];
    };
    const y0 = B.top - 34,
      y1 = B.top,
      a0 = pt(0, y0),
      b0 = pt(W0, y0),
      a1 = pt(0, y1),
      b1 = pt(W0, y1);
    const ul = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1,
      u = [(b0[0] - a0[0]) / ul, (b0[1] - a0[1]) / ul];
    let n = [-u[1], u[0]];
    if (n[1] < 0) n = [-n[0], -n[1]];
    const th = Math.atan2(n[0], -n[1]),
      len = Math.abs(W0 * Math.sin(th)) + Math.abs(H0 * Math.cos(th));
    const along = (a, b) => ((a[0] + b[0]) / 2 - W0 / 2) * n[0] + ((a[1] + b[1]) / 2 - H0 / 2) * n[1] + len / 2;
    const al = f(B.a, 3),
      m = `linear-gradient(${f(th / DEG, 5)}deg, #000 0, #000 ${f(along(a0, b0), 3)}px, rgba(0,0,0,${al}) ${f(along(a1, b1), 3)}px, rgba(0,0,0,${al}) 100%)`;

    for (const p of ['webkitMaskImage', 'maskImage']) {
      if (root.style[p] !== m) root.style[p] = m;
      root['_s' + p] = m;
    }
  }
  lens.flat = flat;
  lens.pose = pose;
  lens.project = project;

  lens.beat = (a, b, at, o = {}) => Object.assign({ in: a, out: b, at }, o);

  lens.fit = (r, fill = 0.62, fx = 0.5, fy = 0.5) => {
    if (!r) return null;
    let z = (fill * W) / r.w;
    if (r.h * z > 0.86 * H) z = (0.86 * H) / r.h;
    const w = W / z,
      h = H / z;
    return { x: r.x + r.w / 2 - fx * w, y: r.y + r.h / 2 - fy * h, w, h };
  };

  lens.view = (t, keys, o = {}) => {
    const full = { x: 0, y: 0, w: W, h: H };

    const B = o.bounds,
      cl = (c, s, b0, bs) => (s <= bs ? clamp(c, b0 + s / 2, b0 + bs - s / 2) : b0 + bs / 2);
    const inB = (v) =>
      B ? { x: cl(v.x + v.w / 2, v.w, B.x, B.w) - v.w / 2, y: cl(v.y + v.h / 2, v.h, B.y, B.h) - v.h / 2, w: v.w, h: v.h } : v;
    const K = keys
      .filter((k) => k && k[1] !== undefined)
      .map((k) => {
        const p = k[2] || {};
        return { a: k[0], v: k[1] ? inB(lens.fit(k[1], p.fill, p.fx, p.fy)) : full, d: p.dur || 0.9 };
      });
    let i = -1;
    K.forEach((k, j) => {
      if (t >= k.a) i = j;
    });
    let v = full;
    if (i >= 0) v = lerpR(i > 0 ? K[i - 1].v : full, K[i].v, io((t - K[i].a) / K[i].d));
    const z = W / v.w;

    const zMax = K.reduce((m, k) => Math.max(m, W / k.v.w), 1);
    return Object.assign(v, {
      z,
      zMax,
      map: (r) => (r ? { x: (r.x - v.x) * z, y: (r.y - v.y) * z, w: r.w * z, h: r.h * z } : r),
      css:
        Math.abs(z - 1) < 1e-4 && Math.abs(v.x) < 0.01 && Math.abs(v.y) < 0.01
          ? ''
          : `translate(${f(-v.x * z, 4)}px, ${f(-v.y * z, 4)}px) scale(${f(z, 8)})`,
    });
  };

  lens.apply = (wrap, v, o = {}) => {
    if (!wrap) return;
    let pre = wrap._lzPre;
    if (!pre) {
      pre = document.createElement('div');
      pre.className = 'lz-pre';
      Object.assign(pre.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        width: (wrap.offsetWidth || W) + 'px',
        height: (wrap.offsetHeight || H) + 'px',
        transformOrigin: '0 0',
      });
      while (wrap.firstChild) pre.appendChild(wrap.firstChild);
      wrap.appendChild(pre);
      wrap._lzPre = pre;
      wrap._lzP = 1;
      wrap.style.willChange = 'transform';
      wrap.style.transformOrigin = '0 0';
    }

    const I = o.inner || { x: 0, y: 0, s: 1 };
    const want = o.P || Math.min(4, Math.ceil((v && v.zMax ? v.zMax * 1.1 : 1.1) * I.s * 10 - 1e-6) / 10);
    if (want > wrap._lzP * 1.15 || wrap._lzP === 1) wrap._lzP = Math.max(wrap._lzP, want);
    const P = wrap._lzP,
      z = v && v.css ? v.z : 1,
      tx = (v && v.css ? -v.x * z : 0) + z * I.x,
      ty = (v && v.css ? -v.y * z : 0) + z * I.y;
    st(pre, 'transform', P === 1 ? '' : `scale(${P})`);
    st(wrap, 'transform', `translate(${f(tx, 5)}px, ${f(ty, 5)}px) scale(${f((z * I.s) / P, 9)})`);
  };

  lens.ccRect = (C, v) => {
    const B = L.WIN || { w: 1804, h: 994 },
      cx = (v.x + v.w / 2 - C.X) / C.S,
      cy = (v.y + v.h / 2 - C.Y) / C.S,
      w = (v.w * B.w) / W / C.S,
      h = (v.h * B.h) / H / C.S;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  };

  lens.wc = (el) => {
    if (el && !el._r11wc) {
      el._r11wc = 1;
      el.style.willChange = 'transform';
    }
    return el;
  };

  lens.move = (el, css, o = {}) => {
    if (!el) return;
    let pre = el._mvPre;
    if (!pre) {
      pre = document.createElement('div');
      pre.className = 'mv-pre';
      Object.assign(pre.style, { position: 'absolute', inset: '0', transformOrigin: '0 0' });
      while (el.firstChild) pre.appendChild(el.firstChild);
      el.appendChild(pre);
      el._mvPre = pre;
      el._mvP = Math.max(0.25, o.P || 1);
      el.style.willChange = 'transform';
      el.style.transformOrigin = '0 0';
    }
    const P = el._mvP,
      [ox, oy] = o.origin || [0, 0];
    st(pre, 'transform', P === 1 ? '' : `scale(${P})`);
    st(
      el,
      'transform',
      `${css ? `translate(${f(ox, 4)}px, ${f(oy, 4)}px) ${css} translate(${f(-ox, 4)}px, ${f(-oy, 4)}px) ` : ''}scale(${f(1 / P, 9)})`,
    );
  };

  lens.box = (el, a, s, P) => {
    if (!el) return;
    let mv = el._mvBox;
    if (!mv) {
      mv = document.createElement('div');
      mv.className = 'mv-box';
      Object.assign(mv.style, {
        position: 'absolute',
        inset: '0',
        transformOrigin: '0 0',
        willChange: 'transform',
        pointerEvents: 'none',
      });
      el.parentNode.insertBefore(mv, el);
      mv.appendChild(el);
      el._mvBox = mv;
      el._mvBP = P;
      el.style.transformOrigin = '0 0';
    }

    if (!mv._sized && mv.parentElement && !(mv.parentElement.clientWidth > 0) && el.offsetWidth > 0) {
      const b0 = lens.boxOf(el);
      mv.style.right = 'auto';
      mv.style.bottom = 'auto';
      mv.style.width = b0.x + b0.w * P + 'px';
      mv.style.height = b0.y + b0.h * P + 'px';
      mv._sized = 1;
    }
    const Q = el._mvBP,
      q = s / Q,
      { x: Bx, y: By } = lens.boxOf(el);
    st(el, 'transform', `scale(${Q})`);
    st(mv, 'transform', `translate(${f(a[0] - q * Bx, 5)}px, ${f(a[1] - q * By, 5)}px) scale(${f(q, 9)})`);
  };

  lens.hold = (el, P) => {
    if (!el) return;
    const b = lens.boxOf(el);
    lens.box(el, [b.x, b.y], 1, P);
  };

  lens.dlg = (el, yPct, S, O = [0.5, 0.5], P = 2) => {
    if (!el) return;
    const b = lens.boxOf(el),
      ox = O[0] * b.w,
      oy = O[1] * b.h;
    lens.box(el, [b.x + ox - 0.5 * b.w - S * ox, b.y + oy + (yPct / 100) * b.h - S * oy], S, P);
  };

  lens.tr = (el, dx, dy, s = 1, P = 1, O = [0.5, 0.5]) => {
    if (!el) return;
    const b = lens.boxOf(el),
      ox = O[0] * b.w,
      oy = O[1] * b.h;
    lens.box(el, [b.x + dx + ox - s * ox, b.y + dy + oy - s * oy], s, P);
  };

  lens.lift = (el, host, cls, w = 0, h = 0) => {
    if (!el || !host || el._lifted) return el;
    const d = document.createElement('div');
    d.className = cls;
    Object.assign(d.style, {
      position: 'absolute',
      left: '0px',
      top: '0px',
      width: w + 'px',
      height: h + 'px',
      overflow: 'visible',
      background: 'none',
      boxShadow: 'none',
      border: '0',
      borderRadius: '0',
      pointerEvents: 'none',
    });
    for (let q = el.parentElement; q && q !== host && host.contains(q); q = q.parentElement)
      for (const m of ['data-ui', 'data-probe-skip', 'data-lens', 'data-deco'])
        if (q.hasAttribute(m) && !d.hasAttribute(m)) d.setAttribute(m, q.getAttribute(m));
    host.appendChild(d);
    d.appendChild(el);
    el._lifted = d;
    return el;
  };

  lens.boxOf = (el) => {
    const c = getComputedStyle(el),
      n = (k) => parseFloat(c[k]) || 0,
      bb = c.boxSizing === 'border-box';
    return {
      x: n('left'),
      y: n('top'),
      w: n('width') + (bb ? 0 : n('paddingLeft') + n('paddingRight') + n('borderLeftWidth') + n('borderRightWidth')),
      h: n('height') + (bb ? 0 : n('paddingTop') + n('paddingBottom') + n('borderTopWidth') + n('borderBottomWidth')),
    };
  };
  L.lens = lens;
})();
