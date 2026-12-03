/* reveal.js: L.scanReveal(tile, t, { gen, at, dur, pick }): a made picture arrives by a scan of fine dots. First it forms in dots sized by its own
   brightness, then a slanted edge of light crosses it in 0.7 s and the sharp picture is there behind it. pick: a quicker scan that lights its rim. */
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
  const smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };

  const hash = (a, b = 0) => {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const PERI = [165, 185, 255],
    ICE = [236, 243, 255];

  const XA = 0.22,
    XD = 0.32,
    VG = 1 / (1 - XA / 2 - XD / 2);
  const glide = (x) => {
    x = clamp(x);
    if (x < XA) return (VG * x * x) / (2 * XA);
    if (x <= 1 - XD) return VG * (XA / 2 + x - XA);
    const y = 1 - x;
    return 1 - (VG * y * y) / (2 * XD);
  };
  const glideInv = (e) => {
    e = clamp(e);
    if (e < (VG * XA) / 2) return Math.sqrt((2 * XA * e) / VG);
    if (e <= 1 - (VG * XD) / 2) return e / VG - XA / 2 + XA;
    return 1 - Math.sqrt((2 * XD * (1 - e)) / VG);
  };
  const WAKE_PX = 35;
  const PITCH = 5.5,
    RAD = 0.85;
  const PASS = 1.7,
    REST = 0;
  const SLANT = 0.2;
  const NB = 32;
  const TOWARD = 0.3;
  const TRAIL = 0.95;

  const PC = Array.from({ length: 8 }, (_, i) =>
    [236 + ((165 - 236) * i) / 7, 244 + ((185 - 244) * i) / 7, 255].map(Math.round).join(','),
  );

  const CSS = `.srv-cv { position: absolute; left: 0; top: 0; pointer-events: none; display: none; }
.srv-cv.in { width: 100%; height: 100%; z-index: 2; }
.srv-mk { position: absolute; width: 0; height: 0; pointer-events: none; }
.srv-rim { position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 3; opacity: 0;
  background: conic-gradient(from calc(var(--glint-turn, 0deg) + 30deg), var(--panel-glints, #a5b9ff 0deg, #d6f7ff 120deg, #a5b9ff 360deg));
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask-composite: exclude; }`;
  const inject = () => {
    if (document.getElementById('srv-css')) return;
    const s = document.createElement('style');
    s.id = 'srv-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  function parts(tile) {
    let P = tile._srv;
    if (P && P.tile === tile) return P;
    inject();
    if (getComputedStyle(tile).position === 'static') tile.style.position = 'relative';
    const cv = document.createElement('canvas');
    cv.className = 'srv-cv';
    cv.setAttribute('aria-hidden', 'true');
    cv.setAttribute('data-probe-skip', '');
    const mk = [0, 1, 2, 3].map(() => {
      const m = document.createElement('i');
      m.className = 'srv-mk';
      m.setAttribute('aria-hidden', 'true');
      tile.appendChild(m);
      return m;
    });
    const rim = document.createElement('i');
    rim.className = 'srv-rim';
    tile.appendChild(cv);
    tile.appendChild(rim);
    P = tile._srv = { tile, cv, ctx: cv.getContext('2d'), mk, rim, bw: 0, bh: 0, gk: '', G: null, lum: null };
    return P;
  }
  const st = (el, p, v) => {
    const k = '_srv' + p;
    if (el[k] !== v) {
      el[k] = v;
      el.style[p] = v;
    }
  };
  const imgOf = (tile, o) => o.img || tile.querySelector('img');
  const ready = (img) => !!(img && img.complete && img.naturalWidth > 0);
  const hideCv = (P) => st(P.cv, 'display', 'none');

  function placeOf(tile) {
    let e = tile.parentElement,
      A = null;
    while (e && e !== document.body && e.tagName !== 'SECTION') {
      if (e._lntransform !== undefined || (getComputedStyle(e).transform || '').startsWith('matrix3d')) A = e;
      e = e.parentElement;
    }
    if (!A || !A.parentElement) return { host: tile, after: null, A: null };

    let lf = null;
    for (let f = A.parentElement; f && f !== document.body && !lf; f = f.parentElement)
      for (const k of f.children)
        if (k.classList && k.classList.contains('lens-fx')) {
          lf = k;
          break;
        }
    if (lf) return { host: lf.parentElement, after: lf, z: (parseInt(lf.style.zIndex, 10) || 20) + 1, A };
    return { host: A.parentElement, after: A, z: null, A };
  }

  function maskOf(el) {
    const m = el.style.maskImage || el.style.webkitMaskImage;
    if (!m || !m.startsWith('linear-gradient(')) return null;
    const parts = [];
    let dpt = 0,
      cur = '';
    for (const ch of m.slice(16, -1)) {
      if (ch === '(') dpt++;
      if (ch === ')') dpt--;
      if (ch === ',' && !dpt) {
        parts.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    parts.push(cur.trim());
    let th = Math.PI,
      i0 = 0;
    if (/deg$/.test(parts[0])) {
      th = (parseFloat(parts[0]) * Math.PI) / 180;
      i0 = 1;
    } else if (parts[0] === 'to bottom') i0 = 1;
    else if (parts[0] === 'to top') {
      th = 0;
      i0 = 1;
    }
    const stops = [];
    for (const q of parts.slice(i0)) {
      const mm = q.match(/^(#000|black|rgba?\([^)]*\))\s*(-?[\d.]+)(px|%)?$/);
      if (!mm) return null;
      const a = mm[1].startsWith('rgba') ? parseFloat(mm[1].split(',')[3]) : 1;
      stops.push([a, parseFloat(mm[2]), mm[3] || 'px']);
    }
    return stops.length ? { th, stops } : null;
  }

  function sq2quad(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q,
      sx = x0 - x1 + x2 - x3,
      sy = y0 - y1 + y2 - y3;
    if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) return [x1 - x0, x2 - x1, x0, y1 - y0, y2 - y1, y0, 0, 0];
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dy1 = y1 - y2,
      dy2 = y3 - y2,
      den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / den,
      h = (dx1 * sy - sx * dy1) / den;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
  }

  function grid(P, w, h, q, rr) {
    const key = w + 'x' + h + '|' + q.toFixed(5) + '|' + rr.toFixed(2);
    if (P.gk === key) return P.G;
    const X0 = w / 2,
      Y0 = h / 2,
      ni = Math.floor(X0 / q) + 1,
      nj = Math.floor(Y0 / q) + 1,
      n = (2 * ni + 1) * (2 * nj + 1);
    const xs = new Float32Array(n),
      ys = new Float32Array(n),
      ds = new Float32Array(n);
    const hx = w / 2 - rr,
      hy = h / 2 - rr;
    let m = 0;
    for (let j = -nj; j <= nj; j++)
      for (let i = -ni; i <= ni; i++) {
        const x = X0 + i * q,
          y = Y0 + j * q;
        const qx = Math.abs(x - X0) - hx,
          qy = Math.abs(y - Y0) - hy;
        const d = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr);
        if (d <= 0) continue;
        xs[m] = x;
        ys[m] = y;
        ds[m] = d;
        m++;
      }
    P.G = { xs, ys, ds, n: m };
    P.gk = key;
    return P.G;
  }

  function picGeo(tile, img, w, h) {
    let x = 0,
      y = 0,
      e = img,
      inside = false;
    for (let k = 0; k < 10 && e; k++) {
      x += e.offsetLeft;
      y += e.offsetTop;
      const op = e.offsetParent;
      if (op === tile) {
        inside = true;
        break;
      }
      if (!op || !tile.contains(op)) break;
      x += op.clientLeft;
      y += op.clientTop;
      e = op;
    }
    const bw = inside ? img.offsetWidth : w,
      bh = inside ? img.offsetHeight : h;
    if (!inside) {
      x = 0;
      y = 0;
    }
    const cs = getComputedStyle(img),
      fit = cs.objectFit || 'fill',
      nw = img.naturalWidth || bw,
      nh = img.naturalHeight || bh;
    let cw = bw,
      chh = bh;
    if (fit !== 'fill') {
      let s = fit === 'cover' ? Math.max(bw / nw, bh / nh) : fit === 'none' ? 1 : Math.min(bw / nw, bh / nh);
      if (fit === 'scale-down') s = Math.min(1, s);
      cw = nw * s;
      chh = nh * s;
    }
    const pos = (cs.objectPosition || '50% 50%').split(/\s+/),
      pv = (v, free) => (v && v.endsWith('%') ? (parseFloat(v) / 100) * free : v ? parseFloat(v) || 0 : free / 2);
    const cx = pv(pos[0], bw - cw),
      cy = pv(pos[1] || pos[0], bh - chh);
    let T = [1, 0, 0, 1, x, y];
    const tr = cs.transform;
    if (tr && tr !== 'none') {
      const v = (tr.match(/\(([^)]+)\)/) || [])[1],
        a = v ? v.split(',').map(parseFloat) : null;
      const M = a && a.length === 16 ? [a[0], a[1], a[4], a[5], a[12], a[13]] : a && a.length === 6 ? a : null;
      if (M) {
        const og = (cs.transformOrigin || '0 0').split(/\s+/).map(parseFloat),
          ox = og[0] || 0,
          oy = og[1] || 0;
        T = [M[0], M[1], M[2], M[3], x + ox + M[4] - M[0] * ox - M[2] * oy, y + oy + M[5] - M[1] * ox - M[3] * oy];
      }
    }
    return { T, cx, cy, cw, ch: chh };
  }

  let lumCv = null;
  function lumOf(img, cols) {
    const W = Math.max(48, Math.min(640, Math.round(cols * 2))),
      H = Math.max(2, Math.round((W * img.naturalHeight) / img.naturalWidth));
    const key = (img.currentSrc || img.src) + '|' + W;
    const c = lumOf.cache || (lumOf.cache = new Map());
    let r = c.get(key);
    if (r) return r;
    if (!lumCv) lumCv = document.createElement('canvas');
    lumCv.width = W;
    lumCv.height = H;
    const g = lumCv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, W, H);
    g.drawImage(img, 0, 0, W, H);
    let d;
    try {
      d = g.getImageData(0, 0, W, H).data;
    } catch (e) {
      return null;
    }
    const Y = new Float32Array(W * H),
      Cr = new Float32Array(W * H),
      Cg = new Float32Array(W * H),
      Cb = new Float32Array(W * H),
      hist = new Uint32Array(256);
    for (let i = 0; i < W * H; i++) {
      Cr[i] = d[4 * i] / 255;
      Cg[i] = d[4 * i + 1] / 255;
      Cb[i] = d[4 * i + 2] / 255;
      const v = 0.2126 * Cr[i] + 0.7152 * Cg[i] + 0.0722 * Cb[i];
      Y[i] = v;
      hist[Math.min(255, Math.round(v * 255))]++;
    }
    const pc = (p) => {
      let n = 0;
      const m = p * W * H;
      for (let i = 0; i < 256; i++) {
        n += hist[i];
        if (n >= m) return i / 255;
      }
      return 1;
    };
    const lo = pc(0.05),
      hi = Math.max(lo + 0.1, pc(0.95));
    for (let i = 0; i < W * H; i++) Y[i] = Math.pow(clamp((Y[i] - lo) / (hi - lo)), 0.6);
    r = { W, H, Y, Cr, Cg, Cb };
    if (c.size > 64) c.clear();
    c.set(key, r);
    return r;
  }

  function scanReveal(tile, t, o = {}) {
    if (!tile) return null;
    const img = imgOf(tile, o);
    const P = parts(tile);
    P.t = t;
    const at = o.at,
      dur = o.dur ?? 0.7,
      gen = o.gen ?? -Infinity,
      pd = o.pickDur ?? 0.42;

    const picks = Array.isArray(o.pick) ? o.pick.filter((x) => x != null) : o.pick != null ? [o.pick] : [];
    let pick = null;
    for (const x of picks) if (t >= x) pick = x;
    const pickLast = picks.length ? picks[picks.length - 1] : null;

    const dimK = o.dim != null && t >= o.dim ? io((t - o.dim) / 0.35) : 0;

    if (o.dim != null || (tile._srvopacity != null && tile._srvopacity !== ''))
      st(tile, 'opacity', dimK > 0 ? String(+(1 - (1 - (o.dimTo ?? 0.45)) * dimK).toFixed(3)) : '');
    const lit = o.lit != null ? clamp(o.lit) : pickLast != null && t >= pickLast ? io((t - pickLast - 0.05) / 0.32) : 0;
    st(P.rim, 'opacity', lit > 0.001 ? String(+lit.toFixed(3)) : '0');
    if (o.off) {
      hideCv(P);
      if (img) {
        st(img, 'opacity', '');
        st(img, 'clipPath', '');
      }
      P.req = null;
      return null;
    }

    const placeholder = at != null && t < at && t >= gen;
    const arriving = at != null && t >= at && t < at + dur;
    const trail = at != null && t >= at + dur && t < at + dur + TRAIL;
    const picking = pick != null && t >= pick && t < pick + pd + TRAIL;
    const hidden = at != null && t < gen;
    if (img) {
      if (placeholder || hidden) {
        st(img, 'opacity', '0');
        st(img, 'clipPath', '');
      } else st(img, 'opacity', '');
      if (!arriving) st(img, 'clipPath', '');
    }
    if (!placeholder && !arriving && !trail && !picking) {
      hideCv(P);
      P.req = null;
      return null;
    }

    P.req = { t, o, img, at, dur, gen, pd, pick, placeholder, arriving, trail, picking };

    if (!P.pending)
      P.pending = new Promise((res) =>
        queueMicrotask(() => {
          P.pending = null;
          const r = P.req;
          let v = null;
          try {
            v = r ? paint(P, r) : null;
          } catch (e) {
            console.error('scanReveal', (e && e.stack) || e);
            hideCv(P);
          }
          res(v);
        }),
      );
    return P.pending;
  }

  function paint(P, r) {
    const { tile, cv, mk } = P,
      { t, o, img, at, dur, gen, pd, pick, placeholder, arriving, trail, picking } = r;
    if (!tile.isConnected) return null;
    const w = tile.offsetWidth,
      h = tile.offsetHeight;
    if (!w || !h) {
      hideCv(P);
      return null;
    }
    const ps = [];
    if (img && !ready(img) && img.decode && (arriving || picking || placeholder)) {
      ps.push(
        img
          .decode()
          .catch(() => {})
          .then(() => {
            try {
              return P.req === r && P.t === t && ready(img) ? paint(P, r) : null;
            } catch (e) {
              console.error('scanReveal', (e && e.stack) || e);
              return null;
            }
          }),
      );
    }

    const pl = placeOf(tile),
      { host, after } = pl,
      dpr = window.devicePixelRatio || 1;
    const corners = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ];
    corners.forEach(([x, y], i) => {
      st(mk[i], 'left', x + 'px');
      st(mk[i], 'top', y + 'px');
    });
    const hr = host.getBoundingClientRect(),
      hk = hr.width / (host.offsetWidth || hr.width) || 1;
    const Q = mk.map((m) => {
      const b = m.getBoundingClientRect();
      return [(b.left - hr.left) / hk - host.clientLeft, (b.top - hr.top) / hk - host.clientTop];
    });
    const Hm = sq2quad(Q),
      Dk = hk * dpr;
    const proj = (x, y) => {
      const u = x / w,
        v = y / h,
        z = Hm[6] * u + Hm[7] * v + 1;
      return [(Hm[0] * u + Hm[1] * v + Hm[2]) / z, (Hm[3] * u + Hm[4] * v + Hm[5]) / z, z];
    };

    let bx,
      by,
      bW,
      bH,
      kX = Dk,
      kY = Dk;
    if (host === tile) {
      if (cv.parentElement !== tile || cv.nextSibling !== P.rim) tile.insertBefore(cv, P.rim);
      cv.classList.add('in');
      bx = 0;
      by = 0;
      bW = Math.min(4096, Math.max(2, Math.round(w * Dk)));
      bH = Math.min(4096, Math.max(2, Math.round(h * Dk)));
      kX = bW / w;
      kY = bH / h;
      st(cv, 'left', '');
      st(cv, 'top', '');
      st(cv, 'width', '');
      st(cv, 'height', '');
      st(cv, 'zIndex', '');
      st(cv, 'transform', '');
    } else {
      if (cv.parentElement !== host || cv.previousSibling !== after) after.after(cv);
      cv.classList.remove('in');
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const xs4 = Q.map((q) => q[0]),
        ys4 = Q.map((q) => q[1]);
      let x0 = Math.max(Math.min(...xs4) - 2, -host.offsetWidth),
        y0 = Math.max(Math.min(...ys4) - 2, -host.offsetHeight);
      const x1 = Math.min(Math.max(...xs4) + 2, 2 * host.offsetWidth),
        y1 = Math.min(Math.max(...ys4) + 2, 2 * host.offsetHeight);

      x0 = (Math.floor((hr.left + x0 * hk) * dpr) / dpr - hr.left) / hk;
      y0 = (Math.floor((hr.top + y0 * hk) * dpr) / dpr - hr.top) / hk;

      bW = Math.min(4096, Math.max(2, Math.ceil((x1 - x0) * Dk)));
      bH = Math.min(4096, Math.max(2, Math.ceil((y1 - y0) * Dk)));
      bx = x0;
      by = y0;
      st(cv, 'left', '0px');
      st(cv, 'top', '0px');
      st(cv, 'width', bW + 'px');
      st(cv, 'height', bH + 'px');
      st(cv, 'transform', `translate(${bx.toFixed(4)}px, ${by.toFixed(4)}px) scale(${(1 / Dk).toFixed(7)})`);
      st(cv, 'transformOrigin', '0 0');

      const z = getComputedStyle(after).zIndex;
      st(cv, 'zIndex', pl.z != null ? String(pl.z) : z && z !== 'auto' ? z : '');

      let op = 1,
        seen = true;
      for (let e = tile; e && e !== host; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden') {
          seen = false;
          break;
        }
        op *= +cs.opacity;
      }
      if (!seen || op < 0.002) {
        hideCv(P);
        return ps.length ? Promise.all(ps) : null;
      }
      st(cv, 'opacity', op > 0.999 ? '' : op.toFixed(4));
    }
    st(cv, 'display', 'block');
    if (bW !== P.bw || bH !== P.bh) {
      cv.width = bW;
      cv.height = bH;
      P.bw = bW;
      P.bh = bH;
    }
    const g = P.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, bW, bH);

    const dev =
      host === tile
        ? (x, y) => [x * kX, y * kY, 1]
        : (x, y) => {
            const p = proj(x, y);
            return [(p[0] - bx) * kX, (p[1] - by) * kY, p[2]];
          };
    const c0 = dev(w / 2, h / 2),
      cA = dev(w / 2 - 0.5, h / 2),
      cB = dev(w / 2 + 0.5, h / 2),
      cC = dev(w / 2, h / 2 - 0.5),
      cD = dev(w / 2, h / 2 + 0.5);
    const kd = Math.max(0.05, (Math.hypot(cB[0] - cA[0], cB[1] - cA[1]) + Math.hypot(cD[0] - cC[0], cD[1] - cC[1])) / 2);
    const stg = document.getElementById('stage'),
      E = dpr * ((stg && stg.getBoundingClientRect().width / 1920) || 1);

    const qd = Math.max(2, Math.round((o.pitch || PITCH) * E)),
      q = qd / kd;
    const R = Math.max(0.55, (o.rad || RAD) * E);
    const rr = Math.min(o.r != null ? o.r : parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0, w / 2, h / 2);

    {
      const pts = [],
        N8 = 7,
        arc = (cx, cy, a0) => {
          for (let k = 0; k <= N8; k++) {
            const a = a0 + (Math.PI / 2) * (k / N8);
            pts.push(dev(cx + rr * Math.cos(a), cy + rr * Math.sin(a)));
          }
        };
      arc(w - rr, rr, -Math.PI / 2);
      arc(w - rr, h - rr, 0);
      arc(rr, h - rr, Math.PI / 2);
      arc(rr, rr, Math.PI);
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
      g.save();
      g.clip();
    }
    const G = grid(P, w, h, q, rr),
      N = G.n,
      xs = G.xs,
      ys = G.ys,
      ds = G.ds;
    const edge = (d) => smooth((d * kd - 1.1 * R) / (0.9 * qd));
    const SL = SLANT + 0.09 * (hash(o.seed || 1, 21) - 0.5) * 2;
    const sOf = (i) => xs[i] + SL * (ys[i] - h / 2);
    const s0 = (-SL * h) / 2,
      s1 = w + (SL * h) / 2;

    let LY = null,
      LC = null,
      LR = null,
      lumAt = null;
    const want = placeholder || arriving || trail || picking;
    if (want && ready(img)) {
      const lm = lumOf(img, w / q),
        geo = lm && picGeo(tile, img, w, h);
      if (lm && geo) {
        const M = geo.T,
          det = M[0] * M[3] - M[1] * M[2] || 1;

        const samp = (A, x, y) => {
          const X = x - M[4],
            Y = y - M[5],
            ix = (M[3] * X - M[2] * Y) / det,
            iy = (-M[1] * X + M[0] * Y) / det;
          const u = clamp((ix - geo.cx) / geo.cw) * (lm.W - 1),
            v = clamp((iy - geo.cy) / geo.ch) * (lm.H - 1),
            u0 = Math.floor(u),
            v0 = Math.floor(v),
            fu = u - u0,
            fv = v - v0;
          const a = (aa, bb) => A[Math.min(lm.H - 1, bb) * lm.W + Math.min(lm.W - 1, aa)];
          return (
            (a(u0, v0) * (1 - fu) + a(u0 + 1, v0) * fu) * (1 - fv) + (a(u0, v0 + 1) * (1 - fu) + a(u0 + 1, v0 + 1) * fu) * fv
          );
        };
        lumAt = (x, y) => samp(lm.Y, x, y);
        LY = new Float32Array(N);
        LC = new Uint8Array(N * 3);
        LR = new Uint8Array(N * 3);
        for (let i = 0; i < N; i++) {
          const Lv = samp(lm.Y, xs[i], ys[i]);
          LY[i] = Lv;

          let cr = samp(lm.Cr, xs[i], ys[i]),
            cg = samp(lm.Cg, xs[i], ys[i]),
            cb = samp(lm.Cb, xs[i], ys[i]);
          LR[3 * i] = Math.round(255 * cr);
          LR[3 * i + 1] = Math.round(255 * cg);
          LR[3 * i + 2] = Math.round(255 * cb);
          const mx = Math.max(cr, cg, cb, 1e-3),
            tg = 0.62 + 0.38 * Lv;
          cr *= tg / mx;
          cg *= tg / mx;
          cb *= tg / mx;
          LC[3 * i] = Math.round(255 * lerp(cr, ICE[0] / 255, 0.22));
          LC[3 * i + 1] = Math.round(255 * lerp(cg, ICE[1] / 255, 0.22));
          LC[3 * i + 2] = Math.round(255 * lerp(cb, ICE[2] / 255, 0.22));
        }
      }
    }

    const RMIN = (1.2 * E) / 2,
      RMAX = (2.0 * E) / 2,
      HALO = (0.45 * E) / 2;
    const B = Array.from({ length: NB }, () => null),
      BH = Array.from({ length: NB }, () => null);
    const dot = (lv, x, y, rad) => {
      if (rad < 0.1) return;
      rad = Math.min(rad, RMAX);
      let lv2 = lv;
      if (rad < RMIN) {
        lv2 = lv * (rad / RMIN) * (rad / RMIN);
        rad = RMIN;
      }
      const b = Math.round(clamp(lv2) * (NB - 1));
      let p = B[b];
      if (!p) {
        p = B[b] = new Path2D();
        BH[b] = new Path2D();
      }
      p.moveTo(x + rad, y);
      p.arc(x, y, rad, 0, Math.PI * 2);
      BH[b].moveTo(x + rad + HALO, y);
      BH[b].arc(x, y, rad + HALO, 0, Math.PI * 2);
    };

    const flush = (col) => {
      for (let b = 0; b < NB; b++)
        if (B[b]) {
          const c = col(b / (NB - 1)),
            m = c.match(/^(rgba\([^,]+,[^,]+,[^,]+,)([\d.]+)\)$/);
          if (m) {
            g.fillStyle = `${m[1]}${(+m[2] * 0.3).toFixed(3)})`;
            g.fill(BH[b]);
            g.fillStyle = `${m[1]}${(+m[2] * 0.85).toFixed(3)})`;
          } else g.fillStyle = c;
          g.fill(B[b]);
          B[b] = null;
          BH[b] = null;
        }
    };

    const CB = new Map();
    const cdot = (cr, cg, cb, a, x, y, rad) => {
      if (rad < 0.1 || a < 0.02) return;
      rad = Math.min(rad, RMAX);
      if (rad < RMIN) {
        a *= (rad / RMIN) * (rad / RMIN);
        rad = RMIN;
      }
      if (a < 0.02) return;
      const key =
        ((Math.min(31, cr >> 3) << 10) | (Math.min(31, cg >> 3) << 5) | Math.min(31, cb >> 3)) * 16 +
        Math.min(11, Math.round(clamp(a) * 11));
      let p = CB.get(key);
      if (!p) CB.set(key, (p = [new Path2D(), new Path2D()]));
      p[0].moveTo(x + rad + HALO, y);
      p[0].arc(x, y, rad + HALO, 0, Math.PI * 2);
      p[1].moveTo(x + rad, y);
      p[1].arc(x, y, rad, 0, Math.PI * 2);
    };
    const flushC = () => {
      for (const [key, p] of CB) {
        const a = (key % 16) / 11,
          c = key >> 4,
          col = `${((((c >> 10) & 31) * 255) / 31) | 0},${((((c >> 5) & 31) * 255) / 31) | 0},${(((c & 31) * 255) / 31) | 0}`;
        g.fillStyle = `rgba(${col},${(a * 0.3).toFixed(3)})`;
        g.fill(p[0]);
        g.fillStyle = `rgba(${col},${(a * 0.72).toFixed(3)})`;
        g.fill(p[1]);
      }
      CB.clear();
    };

    const K0 = 0.4,
      dotCol = (k) => {
        const c = Math.pow(k, 1.6);
        return `rgba(${Math.round(lerp(PERI[0], ICE[0], c))},${Math.round(lerp(PERI[1], ICE[1], c))},${Math.round(lerp(PERI[2], ICE[2], c))},${(0.22 + 0.78 * Math.pow(k, 0.85)).toFixed(3)})`;
      };

    const htR = (Lv) => (0.75 + 1.25 * Lv) / 1.7,
      htV = (Lv) => 0.06 + 0.86 * Math.pow(Lv, 0.85),
      htA = (Lv) => 0.25 + 0.75 * Math.pow(Lv, 0.7);
    const prof = (dl, a1, a2) => (dl < 0 ? Math.exp(-(dl / a1) * (dl / a1)) : Math.exp(-(dl / a2) * (dl / a2)));
    const fadeIn = placeholder && Number.isFinite(gen) ? io((t - gen) / 0.3) : 1;

    const scanLight = (c, env, F, glow, sd, t0, tdur, nP) => {
      const ln = (s, y) => dev(s - SL * (y - h / 2), y);
      g.globalCompositeOperation = 'lighter';

      const NS = 18;
      for (let k = 0; k < NS; k++) {
        const a0 = k / NS,
          a1 = (k + 1) / NS,
          am = (a0 + a1) / 2,
          sA = c - a0 * F,
          sB = c - a1 * F;
        const al = glow * env * Math.exp(-3.2 * am);
        if (al < 0.004) continue;
        const p0 = ln(sA, -2),
          p1 = ln(sA, h + 2),
          p2 = ln(sB, h + 2),
          p3 = ln(sB, -2);
        g.beginPath();
        g.moveTo(p0[0], p0[1]);
        g.lineTo(p1[0], p1[1]);
        g.lineTo(p2[0], p2[1]);
        g.lineTo(p3[0], p3[1]);
        g.closePath();
        g.fillStyle = `rgba(${lerp(ICE[0], PERI[0], am).toFixed(0)},${lerp(ICE[1], PERI[1], am).toFixed(0)},255,${al.toFixed(4)})`;
        g.fill();
      }
      for (let k = 0; k < 6; k++) {
        const sA = c + (k / 6) * F * 0.22,
          sB = c + ((k + 1) / 6) * F * 0.22,
          al = 0.6 * glow * env * Math.pow(1 - (k + 0.5) / 6, 1.6);
        const p0 = ln(sA, -2),
          p1 = ln(sA, h + 2),
          p2 = ln(sB, h + 2),
          p3 = ln(sB, -2);
        g.beginPath();
        g.moveTo(p0[0], p0[1]);
        g.lineTo(p1[0], p1[1]);
        g.lineTo(p2[0], p2[1]);
        g.lineTo(p3[0], p3[1]);
        g.closePath();
        g.fillStyle = `rgba(${ICE.join(',')},${al.toFixed(4)})`;
        g.fill();
      }

      if (env > 0.002) {
        const a = ln(c, -2),
          b = ln(c, h + 2);
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.lineWidth = 1.2 * E;
        g.strokeStyle = `rgba(212,226,255,${(0.7 * env).toFixed(3)})`;
        g.stroke();

        const yh = h * (((t - t0) * 0.9 + hash(sd, 99)) % 1) * 1.4 - 0.2 * h,
          NSG = 24;
        for (let k = 0; k < NSG; k++) {
          const ya = (k / NSG) * (h + 4) - 2,
            yb2 = ((k + 1) / NSG) * (h + 4) - 2,
            hk2 = Math.exp(-Math.pow(((ya + yb2) / 2 - yh) / (0.22 * h), 2));
          if (hk2 < 0.03) continue;
          const p0 = ln(c, ya),
            p1 = ln(c, yb2);
          g.beginPath();
          g.moveTo(p0[0], p0[1]);
          g.lineTo(p1[0], p1[1]);
          g.lineWidth = 1.2 * E;
          g.strokeStyle = `rgba(240,246,255,${(0.55 * hk2 * env).toFixed(3)})`;
          g.stroke();
        }

        const off = 1.6 / kd;
        for (const [dd, col, al] of [
          [off, '170,222,255', 0.28],
          [-off, '196,176,255', 0.22],
        ]) {
          const a2 = ln(c + dd, -2),
            b2 = ln(c + dd, h + 2);
          g.beginPath();
          g.moveTo(a2[0], a2[1]);
          g.lineTo(b2[0], b2[1]);
          g.lineWidth = 1;
          g.strokeStyle = `rgba(${col},${(al * env).toFixed(3)})`;
          g.stroke();
        }
      }

      const sp = 1 / kd;
      for (let k = 0; k < nP; k++) {
        const drifter = hash(sd + 12, k) < 0.12;
        const ub = 0.02 + 0.96 * hash(sd, k),
          tb = t0 + ub * tdur,
          life = drifter ? 0.6 + 0.3 * hash(sd + 1, k) : 0.3 + 0.2 * hash(sd + 1, k),
          age = t - tb;
        if (age < 0 || age > life) continue;
        const yb = (0.01 + 0.98 * hash(sd + 2, k)) * h,
          sb = sOf0(ub, yb);
        const lk = age / life,
          vE = (sOf0(Math.min(1, ub + 0.01)) - sOf0(Math.max(0, ub - 0.01))) / (0.02 * tdur);

        const kick = drifter
          ? (vE * (0.22 + 0.3 * hash(sd + 3, k)) * (1 - Math.exp(-7 * age))) / 7
          : sOf0(Math.min(1, (t - t0) / tdur)) - sb - (20 + 40 * hash(sd + 3, k)) * E * sp * Math.pow(lk, 0.7);
        const vb = (10 + 26 * hash(sd + 8, k)) * E * sp,
          rise = (4 + 12 * hash(sd + 4, k)) * E * sp * (hash(sd + 5, k) < 0.7 ? -1 : 1);
        const cw_ = 3.5 + 4 * hash(sd + 9, k),
          ca = (2 + 5 * hash(sd + 10, k)) * E * sp * (hash(sd + 11, k) < 0.5 ? -1 : 1);
        const sp_ = sb + kick - (drifter ? vb * age * (1 - 0.25 * age) + ca * Math.sin(cw_ * age) * 0.7 : 0);
        const yp =
          yb + (drifter ? rise * age + ca * (1 - Math.cos(cw_ * age)) : -(6 + 16 * hash(sd + 4, k)) * E * sp * Math.pow(lk, 0.8));
        const x = sp_ - SL * (yp - h / 2),
          y = yp;
        const glint = lumAt ? 0.85 + 0.35 * lumAt(clamp(x, 0, w), clamp(y, 0, h)) : 1;
        const al = Math.min(1, age / 0.03) * Math.pow(1 - lk, 1.5) * (drifter ? 0.8 : 1) * Math.min(1.15, glint),
          sz = (0.5 + 0.35 * hash(sd + 6, k)) * E * (1 - 0.35 * lk);
        const p = dev(x, y),
          col = PC[Math.min(7, Math.floor(hash(sd + 7, k) * 8))];
        g.beginPath();
        g.arc(p[0], p[1], sz * 2.6, 0, Math.PI * 2);
        g.fillStyle = `rgba(${col},${(al * 0.2).toFixed(3)})`;
        g.fill();
        g.beginPath();
        g.arc(p[0], p[1], sz, 0, Math.PI * 2);
        g.fillStyle = `rgba(${col},${al.toFixed(3)})`;
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    };

    let sOf0 = () => 0;

    if (placeholder) {
      const PER = PASS + REST,
        anchor = Number.isFinite(at) ? at : hash(o.seed || 1, 3) * PER;
      const m = ((((t - anchor) / PER) % 1) + 1) % 1;

      const a1 = 0.05 * w,
        a2 = 0.13 * w,
        lam = s1 - s0 + 2.2 * a1,
        cS = s0 - 2.2 * a1;

      g.fillStyle = `rgba(5,8,14,${(0.08 * fadeIn).toFixed(3)})`;
      g.fillRect(0, 0, bW, bH);
      const crest = cS + m * lam;
      const tw = Number.isFinite(at) ? io((t - (at - TOWARD)) / TOWARD) : 0,
        calm = 1 - tw;
      const gk = LY ? Math.max(0.7, tw) : 0,
        colK = LC ? smooth(tw) : 0;
      g.globalAlpha = fadeIn;
      for (let i = 0; i < N; i++) {
        const e = edge(ds[i]);
        if (e <= 0.01) continue;
        let dl = (((crest - sOf(i)) % lam) + lam) % lam;
        if (dl > lam - 2.2 * a1) dl -= lam;
        const k = prof(dl, a1, a2) * calm,
          p = dev(xs[i], ys[i]),
          ps_ = (1 / p[2]) * c0[2];
        const Lv = LY ? LY[i] : 0,
          base = gk > 0 ? lerp(K0, htV(Lv), gk) : K0,
          lv = lerp(base, 1, k);
        const rad = R * lerp(gk > 0 ? lerp(1.0, htR(Lv) * 1.08, gk) : 1.0, 1.25, k) * e * ps_;
        if (colK > 0.001) {
          const c = Math.pow(lv, 1.6),
            pr = lerp(PERI[0], ICE[0], c),
            pg = lerp(PERI[1], ICE[1], c),
            pb = lerp(PERI[2], ICE[2], c),
            pa = 0.22 + 0.78 * Math.pow(lv, 0.85);
          cdot(
            Math.round(lerp(pr, LC[3 * i], colK)),
            Math.round(lerp(pg, LC[3 * i + 1], colK)),
            Math.round(lerp(pb, LC[3 * i + 2], colK)),
            lerp(pa, htA(Lv), colK) * fadeIn,
            p[0],
            p[1],
            rad,
          );
        } else dot(lv, p[0], p[1], rad);
      }
      flushC();
      flush(dotCol);
      g.globalAlpha = 1;
    }
    if (arriving || trail) {
      const u = arriving ? glide((t - at) / dur) : 1,
        a1 = Math.max(1.6 * q, 0.03 * w),
        F = (22 * E) / kd;
      const cStart = s0 - 3 * a1,
        cEnd = s1 + 2,
        c = lerp(cStart, cEnd, u),
        span = cEnd - cStart;
      sOf0 = (ub) => lerp(cStart, cEnd, glide(Math.min(1, ub)));
      if (arriving) {
        const ln = (sv, y) => dev(sv - SL * (y - h / 2), y),
          q0 = ln(c, -4),
          q1 = ln(c, h + 4),
          q2 = ln(s1 + 0.5 * w, h + 4),
          q3 = ln(s1 + 0.5 * w, -4);
        g.beginPath();
        g.moveTo(q0[0], q0[1]);
        g.lineTo(q1[0], q1[1]);
        g.lineTo(q2[0], q2[1]);
        g.lineTo(q3[0], q3[1]);
        g.closePath();
        g.fillStyle = 'rgba(5,8,14,0.08)';
        g.fill();
      }
      {
        for (let i = 0; i < N; i++) {
          const e = edge(ds[i]);
          if (e <= 0.01) continue;
          const si = sOf(i),
            dl = c - si,
            Lv = LY ? LY[i] : 0.5;
          const cr = LC ? LC[3 * i] : PERI[0],
            cg = LC ? LC[3 * i + 1] : PERI[1],
            cb = LC ? LC[3 * i + 2] : PERI[2];
          if (dl < 0) {
            if (!arriving) continue;

            const k = prof(dl, a1, a1),
              p = dev(xs[i], ys[i]),
              ps_ = (1 / p[2]) * c0[2],
              m = 0.8 * k;
            cdot(
              Math.round(lerp(cr, ICE[0], m)),
              Math.round(lerp(cg, ICE[1], m)),
              Math.round(lerp(cb, ICE[2], m)),
              lerp(LY ? htA(Lv) : 0.5, 1, k),
              p[0],
              p[1],
              R * (LY ? Math.max(htR(Lv), 0.8 * k) : 1) * (1 + 0.5 * k) * e * ps_,
            );
          } else {
            const age = t - (at + glideInv((si - cStart) / span) * dur),
              dd = dl * kd;
            if (age < 0 || dd >= WAKE_PX * E) continue;

            const wk = smooth(dd / (WAKE_PX * E)),
              p = dev(xs[i], ys[i]),
              ps_ = (1 / p[2]) * c0[2],
              m = Math.pow(1 - wk, 1.2);
            const rr_ = LR ? LR[3 * i] : cr,
              rg_ = LR ? LR[3 * i + 1] : cg,
              rb_ = LR ? LR[3 * i + 2] : cb;
            const rad = R * (LY ? htR(Lv) : 1) * (1.15 - 0.6 * wk) * e * ps_;
            cdot(
              Math.round(lerp(rr_, ICE[0], m)),
              Math.round(lerp(rg_, ICE[1], m)),
              Math.round(lerp(rb_, ICE[2], m)),
              Math.pow(1 - wk, 1.6) * 0.9,
              p[0],
              p[1],
              rad,
            );
          }
        }
        flushC();
      }
      if (arriving) {
        if (img) {
          const geo = picGeo(tile, img, w, h),
            M = geo.T,
            det = M[0] * M[3] - M[1] * M[2] || 1;
          const toImg = (x, y) => {
            const X = x - M[4],
              Y = y - M[5];
            return [(M[3] * X - M[2] * Y) / det, (-M[1] * X + M[0] * Y) / det];
          };
          const xAt = (y) => c - SL * (y - h / 2);
          const pts = [
            [-w, -4],
            [xAt(-4), -4],
            [xAt(h + 4), h + 4],
            [-w, h + 4],
          ].map(([x, y]) => toImg(x, y));
          st(img, 'clipPath', `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(', ')})`);
        }
      }
      const env = arriving ? clamp(Math.min((t - at) / 0.06, (at + dur - t) / 0.1)) : 0;
      const nP = Math.round(clamp((h * kd) / (1.5 * E), 80, 520));
      scanLight(c, env, F, 0.32, (o.seed || 1) * 31 + 5, at, dur, nP);
    } else if (picking) {
      const inPass = t < pick + pd,
        u = glide((t - pick) / pd),
        a1 = 0.025 * w,
        a2 = 0.12 * w,
        F = Math.max(8 / kd, 0.06 * w);
      const cStart = s0 - 3 * a1,
        cEnd = s1 + 2.6 * a2,
        c = lerp(cStart, cEnd, u);
      sOf0 = (ub) => lerp(cStart, cEnd, glide(Math.min(1, ub)));
      if (inPass) {
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < N; i++) {
          const k = prof(c - sOf(i), a1, a2);
          if (k < 0.02) continue;
          const e = edge(ds[i]);
          if (e <= 0.01) continue;
          const p = dev(xs[i], ys[i]),
            ps_ = (1 / p[2]) * c0[2],
            Lv = LY ? LY[i] : 0.5;
          dot(k * (0.45 + 0.55 * Lv), p[0], p[1], R * (LY ? htR(Lv) : 1) * (0.8 + 0.5 * k) * e * ps_);
        }
        flush((k) => `rgba(${ICE.join(',')},${(0.75 * k).toFixed(3)})`);
        g.globalCompositeOperation = 'source-over';
      }
      const env = inPass ? clamp(Math.min((t - pick) / 0.05, (pick + pd - t) / 0.08)) : 0;
      scanLight(c, env, F, 0.2, (o.seed || 1) * 37 + 11, pick, pd, Math.round(clamp((h * kd) / (6 * E), 16, 120)));
    }

    if (pl.A)
      for (let e = pl.A.parentElement; e && e !== host; e = e.parentElement) {
        const mk_ = maskOf(e);
        if (!mk_) continue;
        const er = e.getBoundingClientRect(),
          ek = er.width / (e.offsetWidth || er.width) || 1,
          W0 = e.offsetWidth,
          H0 = e.offsetHeight;
        const n = [Math.sin(mk_.th), -Math.cos(mk_.th)],
          len = Math.abs(W0 * n[0]) + Math.abs(H0 * n[1]),
          cx = W0 / 2,
          cy = H0 / 2;
        const toCv = (x, y) => [((er.left + x * ek - hr.left) / hk - bx) * kX, ((er.top + y * ek - hr.top) / hk - by) * kY];
        const S = toCv(cx - (n[0] * len) / 2, cy - (n[1] * len) / 2),
          T = toCv(cx + (n[0] * len) / 2, cy + (n[1] * len) / 2);
        const gr = g.createLinearGradient(S[0], S[1], T[0], T[1]);
        for (const [a, v, u] of mk_.stops) gr.addColorStop(clamp(u === '%' ? v / 100 : v / len), `rgba(0,0,0,${clamp(a)})`);
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = gr;
        g.fillRect(0, 0, bW, bH);
        g.globalCompositeOperation = 'source-over';
      }
    g.restore();
    return ps.length ? Promise.all(ps) : null;
  }

  scanReveal.row = (tiles, t, o = {}) => {
    const ps = [];
    [...tiles].forEach((el, i) => {
      const at = Array.isArray(o.at) ? o.at[i] : o.at != null ? o.at + i * (o.gap ?? 0.15) : null;
      ps.push(
        scanReveal(
          el,
          t,
          Object.assign({}, o, {
            at,
            seed: (o.seed || 1) + i * 17,
            pick: o.pickIndex === i ? o.pick : o.pickIndex != null ? null : o.pick,
            dim: o.pickIndex != null && o.pickIndex !== i ? (o.dim ?? o.pick) : o.dim,
          }),
        ),
      );
    });
    return Promise.all(ps.filter(Boolean));
  };

  scanReveal.phase = (t, o) =>
    o.at == null
      ? 'shown'
      : t < (o.gen ?? -Infinity)
        ? 'hidden'
        : t < o.at
          ? 'generating'
          : t < o.at + (o.dur ?? 0.7)
            ? 'scanning'
            : 'shown';
  L.scanReveal = scanReveal;
})();
