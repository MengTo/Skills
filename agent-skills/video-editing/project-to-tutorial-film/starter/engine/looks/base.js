/* base.js: the shared parts of the Saltmere look, on this engine. window.L holds them; window.F3 is the engine under the
   name these parts were written for.
     L.typeFx(el, t, { text, at, end })     a typed line: each letter gathers out of fine points
     L.tickHTML('250', ' prompts') · L.tick(el, t, when, { leave })      a number whose digits roll in
     L.window({ url, inner })               the film's one window        L.glass.html(inner, { pill })   its one glass
     L.homography(w, h, quad)               a page onto a screen in a photograph or a 3D shot
     L.pageDip · L.mediaDip · L.textFade    page to page inside a window    L.pointer(el, t, path)
   Beside it: reveal.js (L.scanReveal), lens.js (L.lens), icons3d.js (L.icon3d), app.js (CCApp), codex.js (the Codex window). */
(function () {
  'use strict';
  const F = window.F;
  const sel = (id) => (q) => document.getElementById(id).querySelector(q);
  const F3 = (window.F3 = Object.assign(Object.create(F), {
    X: { ease: F.ease, expo: F.expo, show: () => {} },
    MEDIA: F.MEDIA,
    section: (html) => document.getElementById('stage').insertAdjacentHTML('beforeend', html),
    add: (id, from, draw, o = {}) =>
      F.scene(id, from, { ...o, el: document.getElementById(id), draw: (t, $, s) => draw(t, $, s) }),
    pair: ($, q, t, cuts) => F.pair($(q), t, cuts),
    lamp: () => {},
  }));
  const { X, vis, all, f2, lerp, clamp } = F3;
  const { ease, expo } = X;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const L = (window.L = {});
  L.lens = { wc: (e) => e };
  function fitTitle(h, maxw) {
    const a = h.querySelector('.a'),
      bb = h.querySelector('.b');
    for (const el of [a, bb]) el.style.fontSize = '';
    const w = Math.max(a.scrollWidth, bb.scrollWidth);
    if (w <= maxw) return;
    const k = maxw / w;
    for (const el of [a, bb]) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * k).toFixed(1) + 'px';
  }
  L.fitTitle = fitTitle;

  function pointer(el, t, path) {
    if (!el || !path || !path.length) return null;
    const P = path.map((p) => [F3.at(p[0]), p[1], p[2], p[3]]);
    if (t < P[0][0]) {
      vis(el, false);
      return null;
    }
    vis(el, true);
    let x = P[0][1],
      y = P[0][2],
      press = 0;
    for (let i = 1; i < P.length; i++) {
      const k = ease(t, P[i - 1][0], P[i][0]);
      x = lerp(x, P[i][1], k);
      y = lerp(y, P[i][2], k);
    }
    for (const p of P) if (p[3]) press = Math.max(press, Math.exp(-((t - p[0]) ** 2) / 0.006));
    el.style.transform = `translate(${f2(x, 1)}px, ${f2(y, 1)}px) scale(${f2(1 - 0.12 * press, 3)})`;
    return { x, y, press };
  }
  L.pointer = pointer;

  const TF = { R0: 0.18, R1: 0.04, P: 14, sz: 1.4, tn: 3, life: 0.58, ex: 1, hal: 0.55, scan: 0.55 };
  const TS = { R0: 0.2, R1: 0.02, P: 18, sz: 1.5, tn: 4, life: 0.6, ex: 1.15, hal: 0.7, scan: 0.7 };
  const CALM = { max: 18, cps: 17, min: 15, fade: 0.22 };
  const hs = (a, b) => {
    let h = Math.imul((a | 0) + 0x632be5ab, 374761393) ^ Math.imul((b | 0) + 0x9e3779b9, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const seedOf = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const eo3 = (x) => 1 - (1 - x) ** 3,
    eo2 = (x) => 1 - (1 - x) ** 2;

  function calm(raw) {
    const n = raw.length,
      T = raw.slice();
    let m = -1;
    for (let i = 0; i < n; i++) if (Number.isFinite(raw[i])) m = i;
    if (m < 1 || !Number.isFinite(raw[0])) return { T, h: 0 };
    const a = raw[0],
      D = raw[m] - a;
    let h = 0;
    if (!(D > 0) || m / D > CALM.max) {
      const K = Math.min(m + 1, Math.floor(Math.max(0, D) * CALM.cps) + 1),
        g = K > 1 ? D / (K - 1) : 0;
      h = m + 1 - K;
      for (let i = 0; i <= m; i++) T[i] = i < h ? a : a + (i - h) * g;
    } else if (m / D < CALM.min) for (let i = 0; i <= m; i++) T[i] = a + i / CALM.min;
    else for (let i = 0; i <= m; i++) T[i] = a + (i * D) / m;
    return { T, h };
  }

  const PC = Array.from({ length: 8 }, (_, i) =>
    [236 + ((165 - 236) * i) / 7, 244 + ((185 - 244) * i) / 7, 255].map(Math.round).join(','),
  );

  const pt = (x, y, s, a, k) => {
    const c = PC[Math.min(7, Math.floor(k * 8))];
    return `<i style="width:${f2(s, 2)}px;height:${f2(s, 2)}px;transform:translate(${f2(x - s / 2, 2)}px,${f2(y - s / 2, 2)}px);background:rgba(${c},${f2(a, 3)});box-shadow:0 0 ${f2(s * 1.5, 2)}px rgba(${c},${f2(a * 0.5, 3)})"></i>`;
  };

  const INK = new Map();
  let inkCv = null;
  function inkOf(ch, font, fsz) {
    const key = font + '|' + ch;
    let r = INK.get(key);
    if (r) return r;
    if (!inkCv) inkCv = document.createElement('canvas');
    const g = inkCv.getContext('2d', { willReadFrequently: true });
    g.font = font;
    const m = g.measureText(ch);
    const A = m.fontBoundingBoxAscent || fsz * 0.92,
      D = m.fontBoundingBoxDescent || fsz * 0.24,
      pad = Math.ceil(fsz * 0.25);
    const W = Math.max(2, Math.ceil(m.width + 2 * pad)),
      H = Math.max(2, Math.ceil(A + D + 2 * pad));
    inkCv.width = W;
    inkCv.height = H;
    g.font = font;
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#fff';
    g.fillText(ch, pad, pad + A);
    const d = g.getImageData(0, 0, W, H).data,
      pts = [],
      stp = Math.max(1, Math.round(fsz / 40));
    for (let y = 0; y < H; y += stp)
      for (let x = 0; x < W; x += stp) if (d[(y * W + x) * 4 + 3] > 110) pts.push([x - pad, y - pad - A]);
    r = { pts, A, D };
    if (!document.fonts || document.fonts.check(font, ch)) INK.set(key, r);
    return r;
  }
  F3.css(`t-w { white-space: nowrap; } t-c { position: relative; display: inline-block; } t-c.f { display: inline; }
    t-q { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
    t-q > i { position: absolute; left: 0; top: 0; border-radius: 50%; pointer-events: none; mix-blend-mode: plus-lighter; }
    t-p { position: absolute; left: 0; top: 0; width: .065em; height: .065em; border-radius: 50%; display: block; pointer-events: none; mix-blend-mode: plus-lighter; }
    .cx-tx, .cca-ctext { font-kerning: none; font-variant-ligatures: none; } /* a letter in its own box never shifts its neighbours */
    t-k { position: absolute; left: calc(100% + .045em); top: 50%; width: .055em; min-width: 1.5px; height: 1em; margin-top: -.5em; border-radius: .03em; display: block; pointer-events: none;
      background: linear-gradient(180deg, #f4f7ff, #a5b9ff); box-shadow: 0 0 .2em #a5b9ff80, 0 0 .05em #ffffffb3; }
    .tfx-s t-k { width: .065em; box-shadow: 0 0 .28em #a5b9ffb3, 0 0 .07em #ffffff; }`);
  const sty = (e, k, v) => {
    if (e['_' + k] !== v) {
      e['_' + k] = v;
      e.style[k] = v;
    }
  };
  const setQ = (c, h) => {
    if (c._qh !== h) {
      c._qh = h;
      c.q.innerHTML = h;
    }
  };

  const tint = (g) => (g >= 0.999 ? '' : `color-mix(in srgb, currentColor ${f2(100 * Math.max(0, g), 2)}%, transparent)`);

  function tfxBuild(el, text, words2, strong) {
    const st = { text, sd: seedOf(text), flat: [], words: [], el, strong: !!strong };
    const fill = (w, txt) => {
      const cs = [...txt];
      w.style.whiteSpace = 'nowrap';
      w.innerHTML = cs.map((c) => `<t-c>${esc(c)}<t-q data-probe-skip></t-q></t-c>`).join('');
      return [...w.children].map((e, i) => ({ e, ch: cs[i] }));
    };
    if (words2)
      words2.forEach((w) => {
        const solid = !!w.querySelector('.tk, .cd-tk');
        st.words.push({ el: w, solid, chars: solid ? [] : fill(w, w.textContent) });
      });
    else {
      el.innerHTML = String(text)
        .split(/(\s+)/)
        .map((p) => (!p ? '' : /^\s+$/.test(p) ? esc(p) : '<t-w></t-w>'))
        .join('');
      const ws = [...el.querySelectorAll('t-w')],
        parts = String(text).split(/\s+/).filter(Boolean);
      ws.forEach((w, i) => st.words.push({ el: w, solid: false, chars: fill(w, parts[i]) }));
    }
    let gi = 0;
    st.words.forEach((w, wi) => {
      if (wi && !w.solid) gi++;
      w.g0 = gi;
      w.chars.forEach((c, ci) => st.flat.push({ el: c.e, q: c.e.lastElementChild, ch: c.ch, wi, ci, gi: gi++ }));
      if (w.solid) gi++;
    });
    st.N = Math.max(1, gi);
    st.caret = document.createElement('t-k');
    st.caret.setAttribute('data-probe-skip', '');
    st.first = st.flat.length ? st.flat[0].el : el.firstChild;
    return st;
  }
  L.typeFx = (el, t, o = {}) => {
    if (!el) return { n: 0, done: Infinity, k: 0 };
    const text = String(o.text ?? '');
    let st = el._tfx;
    const SG = !!o.strong,
      C = SG ? TS : TF;
    if (!st || st.text !== text || st.strong !== SG || !st.first || !el.contains(st.first)) {
      st = el._tfx = tfxBuild(el, text, o.words2, SG);
      el.classList.toggle('tfx-s', SG);
    }
    const { flat, words, sd, N } = st,
      nW = words.length;

    if (st.ish === undefined) {
      const v = getComputedStyle(el).textShadow;
      st.ish = v && v !== 'none' ? v : null;
    }
    const ishK = (g) =>
      st.ish.replace(/rgba?\(([^)]+)\)/g, (m, s) => {
        const q = s.split(/[\s,/]+/).filter(Boolean);
        return `rgba(${q[0]}, ${q[1]}, ${q[2]}, ${f2((q.length > 3 ? +q[3] : 1) * g, 3)})`;
      });

    const wAt = new Array(nW);
    if (o.beats) {
      let w = 0;
      for (const [a0, b0, k] of o.beats) {
        const a = F3.at(a0),
          b = F3.at(b0);
        for (let m = 0; m < k && w < nW; m++, w++) wAt[w] = a + (m * Math.max(0.05, b - a)) / k;
      }
      for (; w < nW; w++) wAt[w] = Infinity;
    } else if (o.words) {
      const a = F3.at(o.words[0]),
        b = F3.at(o.words[1]);
      for (let w = 0; w < nW; w++) wAt[w] = a + (w * Math.max(0.05, b - a)) / nW;
    }
    const lAt = (c) => {
      if (o.at) return o.at(c.gi);
      if (o.chars) {
        const a = F3.at(o.chars[0]);
        return c.gi === 0 ? a : a + (c.gi + 1) / o.chars[1];
      }
      const w0 = wAt[c.wi],
        w1 = c.wi + 1 < nW ? wAt[c.wi + 1] : w0 + 0.4,
        m = words[c.wi].chars.length;
      return w0 + c.ci * Math.min(0.018, (Math.max(0, w1 - w0) * 0.7) / Math.max(1, m), 0.07 / Math.max(1, m));
    };

    const raw = new Array(N);
    for (const c of flat) raw[c.gi] = lAt(c);
    words.forEach((w, wi) => {
      if (w.solid) raw[w.g0] = wAt[wi] ?? Infinity;
    });
    for (let i = N - 1; i >= 0; i--) if (raw[i] == null || Number.isNaN(raw[i])) raw[i] = i + 1 < N ? raw[i + 1] : Infinity;
    const { T, h } = calm(raw);
    const Rof = (gi) => (gi < h ? CALM.fade : C.R0 + C.R1 * hs(gi, sd + 1));
    const dens = clamp(o.dots ?? 1),
      P = Math.round(C.P * dens);
    let n = 0,
      last = null,
      first = Infinity,
      done = -Infinity,
      lastA = -Infinity;
    for (const c of flat) {
      const a = T[c.gi];
      first = Math.min(first, a);
      if (Number.isFinite(a)) lastA = Math.max(lastA, a);
      done = Math.max(done, a + Rof(c.gi));
    }
    words.forEach((w, wi) => {
      if (w.solid) done = Math.max(done, T[w.g0]);
    });

    let leave = o.leave != null ? F3.at(o.leave) : Infinity,
      out = o.out ?? 0.35;
    const by = o.by != null ? F3.at(o.by) : Infinity;
    if (by < Infinity) {
      leave = Math.min(by - 0.12, Math.max(by - out, done - 0.05));
      out = by - leave;
    }
    const dl = Math.min(0.32, out * 0.75),
      spread = Math.max(0, out - dl - 0.01);
    words.forEach((w, wi) => {
      if (w.solid) {
        const on = t >= T[w.g0] && t < leave + out;
        sty(w.el, 'visibility', on ? '' : 'hidden');
        sty(w.el, 'opacity', t >= leave ? f2(1 - clamp((t - leave) / (out * 0.8)), 3) : '');
      }
    });
    const cut = o.end != null ? F3.at(o.end) - 0.3 : Infinity,
      sd2 = Math.min(C.scan, leave - done, cut - done),
      scanK = sd2 >= 0.2 && t >= done && t < done + sd2 ? (t - done) / sd2 : -1;

    const live = P > 0 && t < leave + out && ((t >= first - 0.01 && t < lastA + C.life + 0.06) || t >= leave);
    let fs = 0,
      sc = 1;
    if (live && st.first && st.first.nodeType === 1) {
      const cs = getComputedStyle(st.first);
      fs = parseFloat(cs.fontSize) || 0;
      st.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if (st.mfs !== fs) {
        let ok = false;
        for (const c of flat) {
          c.W = c.el.offsetWidth;
          c.H = c.el.offsetHeight;
          ok = ok || c.W > 0;
        }
        if (ok) st.mfs = fs;
      }
      const r = el.getBoundingClientRect(),
        w0 = el.offsetWidth;
      sc = w0 > 0 && r.width > 0 ? r.width / w0 : 1;
    }
    const on = live && fs > 0 && st.mfs === fs,
      ps = C.sz / Math.max(0.2, sc),
      cw = (c) => clamp(c.W || fs * 0.55, fs * 0.35, fs * 0.8);

    const inkPts = (c, s0) => {
      const k = inkOf(c.ch, st.font, fs);
      if (!k.pts.length) return null;
      const base = (c.H - (k.A + k.D)) / 2 + k.A,
        out2 = [];
      for (let p = 0; p < P; p++) {
        const q = k.pts[Math.floor(hs(c.gi * 37 + p, sd + s0) * k.pts.length) % k.pts.length];
        out2.push([q[0], base + q[1]]);
      }
      return out2;
    };
    for (let j = 0; j < flat.length; j++) {
      const c = flat[j],
        e = c.el,
        a = T[c.gi],
        u = t - a,
        hd = c.gi < h;
      if (!(u >= 0) || t >= leave + out) {
        sty(e, 'visibility', 'hidden');
        sty(e, 'color', '');
        sty(e, 'textShadow', '');
        setQ(c, '');
        continue;
      }
      sty(e, 'visibility', '');
      n++;
      if (!last || a >= last.a) last = { e, a };
      const R = Rof(c.gi);
      let col = '',
        sh = '',
        ph = '';
      if (t >= leave) {
        const d0 = leave + spread * clamp(0.55 * (c.gi / N) + 0.45 * hs(c.gi, sd + 5)),
          v = (t - d0) / dl;
        if (v >= 0) {
          const ga = 1 - eo2(clamp(v / 0.45));
          col = tint(ga);
          if (st.ish && ga < 0.999) sh = ishK(ga);
          if (v < 1 && on) {
            const I = inkPts(c, 51);
            if (I)
              for (let p = 0; p < P; p++) {
                const k1 = hs(c.gi * 37 + p, sd + 52),
                  k2 = hs(c.gi * 37 + p, sd + 53),
                  w = clamp(v * (1.1 + 0.3 * k2) - 0.1 * k1);
                if (w <= 0 || w >= 1) continue;
                const up = (0.3 + 0.7 * k1) * fs * C.ex * eo2(w),
                  sx = (k2 - 0.5) * 0.6 * fs * w + Math.sin(w * 3 + k1 * 6) * 0.04 * fs;
                ph += pt(
                  I[p][0] + sx,
                  I[p][1] - up,
                  ps * (1 - 0.35 * w),
                  0.85 * (1 - w) ** 1.3 * Math.min(1, 0.45 + w / 0.1),
                  k2,
                );
              }
          }
        }
      } else if (u < R) {
        const g = eo3(u / R);
        col = tint(g);
        const hk = (1 - g) * Math.min(1, u / 0.04);
        if (hk > 0.02) sh = `0 0 ${f2(0.05 + 0.3 * (1 - g), 3)}em rgba(165,185,255,${f2(C.hal * hk, 3)})`;
        if (st.ish && g < 0.999) sh = sh ? sh + ', ' + ishK(g) : ishK(g);
        if (!hd && on) {
          const I = inkPts(c, 41),
            W1 = cw(c);
          if (I)
            for (let p = 0; p < P; p++) {
              const k1 = hs(c.gi * 37 + p, sd + 21),
                k2 = hs(c.gi * 37 + p, sd + 22),
                k3 = hs(c.gi * 37 + p, sd + 23),
                th = 2 * Math.PI * k1,
                rho = (0.3 + 0.7 * k2) * 0.8 * W1,
                Rp = R * (0.72 + 0.28 * k3),
                k = eo3(clamp(u / Rp)),
                sw = Math.sin(Math.PI * k) * 0.18 * rho * (k3 < 0.5 ? -1 : 1);
              const x0 = I[p][0] + Math.cos(th) * rho,
                y0 = I[p][1] + Math.sin(th) * rho * 0.8,
                x = x0 + (I[p][0] - x0) * k - Math.sin(th) * sw,
                y = y0 + (I[p][1] - y0) * k + Math.cos(th) * sw;
              const al = 0.9 * Math.min(1, u / 0.035) * (1 - clamp((u / R - 0.5) / 0.5)) ** 1.2;
              if (al > 0.01) ph += pt(x, y, ps * (0.8 + 0.4 * k3), al, hs(c.gi * 37 + p, sd + 24));
            }
        }
      }

      if (!hd && on && t < leave && u < C.life + 0.06)
        for (let q = 0; q < C.tn; q++) {
          const b = 0.022 * q,
            L0 = C.life * (0.7 + 0.3 * hs(c.gi, sd + 11 + q)),
            pv = (u - b) / L0;
          if (!(pv >= 0 && pv < 1) || hs(c.gi, sd + 3 + q) > 0.85 * dens) continue;
          const x = (c.W || fs * 0.55) + 0.06 * fs - (0.25 + 1.1 * hs(c.gi, sd + 13 + q)) * fs * eo2(pv),
            y = (c.H || fs * 1.2) / 2 + (hs(c.gi, sd + 15 + q) - 0.5) * 0.5 * fs - 0.1 * fs * pv;
          ph += pt(
            x,
            y,
            ps * (0.75 + 0.35 * hs(c.gi, sd + 17 + q)),
            0.7 * (1 - pv) ** 1.6 * Math.min(1, pv / 0.08),
            hs(c.gi, sd + 19 + q),
          );
        }
      sty(e, 'color', col);
      sty(e, 'textShadow', sh);
      setQ(c, ph);
    }

    const ck =
      o.caret === false || !last || t >= leave
        ? 0
        : Math.min(1 - clamp((t - done) / 0.25), o.caretBy != null ? clamp((F3.at(o.caretBy) - t) / 0.12) : 1);
    if (ck > 0) {
      if (st.caret.parentNode !== last.e) last.e.appendChild(st.caret);
      sty(st.caret, 'opacity', f2(ck, 3));
    } else if (st.caret.parentNode) st.caret.remove();
    if (o.num)
      L.tick(o.num, t, Math.min(done + 0.12, leave - 0.25, cut - 0.1), {
        leave: leave < Infinity ? Math.min(leave, leave + out - 0.3) : undefined,
        lead: 0.28,
      });
    return {
      n,
      done,
      first,
      last: lastA,
      h,
      leave,
      by: leave + out,
      k: flat.length ? n / flat.length : 1,
      scan: scanK,
      wT: words.map((w) => T[w.g0]),
    };
  };

  L.typeFx.field = (shown, t, at, o = {}) => {
    const s = String(shown),
      n = s.length,
      sd = seedOf(o.seed ?? (o.full || s).slice(0, 64)),
      trail = o.trail !== false,
      H0 = o.h || 0;
    let i0 = n;
    while (i0 > 0 && n - i0 < 160 && t - at(i0 - 1) < 0.62) i0--;

    const paste = n - i0 > 2 && (at(n - 1) - at(i0)) / (n - 1 - i0) < 0.025;
    let h = esc(s.slice(0, i0));
    for (let i = i0; i < n; i++) {
      const ch = s[i];
      if (/\s/.test(ch)) {
        h += esc(ch);
        continue;
      }
      const u = t - at(i),
        R = TF.R0 + TF.R1 * hs(i, sd + 1),
        quiet = paste || i < H0;
      let style = '',
        q = '';
      if (u < R) {
        const g = eo3(clamp(u / R));
        style = `color:${tint(g)}`;
        if (!quiet)
          for (let p = 0; p < 5; p++) {
            const k1 = hs(i * 37 + p, sd + 21),
              k2 = hs(i * 37 + p, sd + 22),
              k = eo3(clamp(u / (R * (0.75 + 0.25 * k2)))),
              tx = 15 + 70 * hs(i * 37 + p, sd + 25),
              ty = 0.3 + 0.6 * hs(i * 37 + p, sd + 26),
              th = 2 * Math.PI * k1,
              rho = (0.25 + 0.4 * k2) * (1 - k),
              al = 0.32 * Math.min(1, u / 0.035) * (1 - clamp((u / R - 0.5) / 0.5));
            if (al > 0.01)
              q += `<t-p data-probe-skip style="left:${f2(tx, 1)}%;top:${f2(ty, 3)}em;transform:translate(${f2(Math.cos(th) * rho - 0.0325, 3)}em,${f2(Math.sin(th) * rho * 0.8 - 0.0325, 3)}em);background:rgba(${PC[Math.floor(k1 * 8) % 8]},${f2(al, 3)})"></t-p>`;
          }
      }
      if (trail && !quiet && hs(i, sd + 3) < 0.5) {
        const pv = u / 0.58;
        if (pv >= 0 && pv < 1) {
          const k = eo2(pv);
          q += `<t-p data-probe-skip style="left:100%;top:${f2(0.45 + 0.3 * (hs(i, sd + 15) - 0.5), 3)}em;transform:translate(${f2(0.04 - (0.3 + 0.8 * hs(i, sd + 13)) * k, 3)}em,${f2(-0.1 * pv, 3)}em);background:rgba(${PC[Math.floor(hs(i, sd + 19) * 8) % 8]},${f2(0.3 * (1 - pv) ** 1.5 * Math.min(1, pv / 0.08), 3)})"></t-p>`;
        }
      }
      h += `<t-c class="f"${style ? ` style="${style}"` : ''}>${esc(ch)}${q}</t-c>`;
    }
    return h;
  };
  L.typeFx.lin = (len, a, d) => (i) => a + (d * (i + 0.5)) / Math.max(1, len);
  L.typeFx.calm = calm;
  L.typeFx.text = (text, t, at) => {
    const full = String(text),
      raw = Array.from({ length: full.length }, (_, i) => at(i)),
      { T, h } = calm(raw);
    let m = 0;
    while (m < T.length && T[m] <= t) m++;
    return { s: full.slice(0, m), at: (i) => T[i], h, done: T.length ? T[T.length - 1] : -Infinity };
  };

  const typeWords = (el, text, t, a, b2, o = {}) => {
    const w = String(text).split(/\s+/).filter(Boolean),
      n = t < a ? 0 : t >= b2 ? w.length : Math.floor((w.length * (t - a)) / Math.max(0.05, b2 - a)) + 1;
    if (el && el.closest && el.closest('.cx, .box, .cx-in')) {
      const full = w.join(' '),
        d = Math.max(0.05, b2 - a) / Math.max(1, w.length);
      const starts = [];
      let p = 0;
      w.forEach((x) => {
        starts.push(p);
        p += x.length + 1;
      });
      const raw = (i) => {
        let j = 0;
        while (j + 1 < starts.length && starts[j + 1] <= i) j++;
        return a + j * d + Math.min(0.018, (d * 0.7) / Math.max(1, w[j].length)) * (i - starts[j]);
      };
      const c = L.typeFx.text(full, t, raw);
      const html = '<span>' + L.typeFx.field(c.s, t, c.at, { full, h: c.h }) + '</span>';
      if (el._h !== html) {
        el._h = html;
        el.innerHTML = html;
      }
      return n;
    }
    if (t < a && !el._tfx) {
      if (el._h !== '') {
        el._h = '';
        el.innerHTML = '';
      }
      return 0;
    }
    el._h = null;
    L.typeFx(el, t, { text: String(text), words: [a, b2], ...o });
    return n;
  };
  L.typeWords = typeWords;

  function homography(w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dx3 = x0 - x1 + x2 - x3,
      dy1 = y1 - y2,
      dy2 = y3 - y2,
      dy3 = y0 - y1 + y2 - y3;
    let g = 0,
      hh = 0;
    if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
      const den = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / den;
      hh = (dx1 * dy3 - dx3 * dy1) / den;
    }
    const a = x1 - x0 + g * x1,
      bb = x3 - x0 + hh * x3,
      c = x0,
      d = y1 - y0 + g * y1,
      e = y3 - y0 + hh * y3,
      f = y0;
    const m = [a / w, bb / h, c, d / w, e / h, f, g / w, hh / h, 1];
    return `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].map((v) => +v.toFixed(9)).join(',')})`;
  }
  L.homography = homography;

  F3.css(`.tk { display: inline-block; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .tk .tk-n { display: inline-block; white-space: nowrap; }
    .tk .tk-d, .tk .tk-c { position: relative; display: inline-block; vertical-align: top; height: 1lh; line-height: 1lh; overflow: hidden; }
    .tk .tk-d .tk-w { visibility: hidden; } .tk .tk-d .tk-r { position: absolute; left: 0; top: 0; display: block; will-change: transform; }
    .tk .tk-d .tk-r i { display: block; height: 1lh; font-style: normal; text-align: center; }
    .tk .tk-u { display: inline-block; white-space: pre; } .tk .tk-c { white-space: pre; } /* a date's spaces (21 Nov · 15:28) keep their width */`);
  L.tickHTML = (value, unit = '', o = {}) => {
    const n = o.from ?? 3,
      cols = [...String(value)]
        .map((ch) => {
          if (!/[0-9]/.test(ch)) return `<span class="tk-c">${esc(ch)}</span>`;
          const d = +ch,
            seq = [];
          for (let j = n; j >= 0; j--) seq.push((d - j + 10) % 10);
          return `<span class="tk-d" data-n="${n}"><span class="tk-w">${d}</span><span class="tk-r">${seq.map((v) => `<i>${v}</i>`).join('')}</span></span>`;
        })
        .join('');
    return `<span class="tk${o.cls ? ' ' + o.cls : ''}" data-v="${esc(value)}"><span class="tk-n">${cols}</span>${unit ? `<span class="tk-u">${unit}</span>` : ''}</span>`;
  };
  L.tick = (el, t, at, o = {}) => {
    if (!el) return 0;
    const els = el.classList && el.classList.contains('tk') ? [el] : [...el.querySelectorAll('.tk')];
    const a0 = F3.at(at),
      lead = o.lead ?? 0.3,
      dur = o.dur ?? 0.45,
      gap = o.gap ?? 0.04,
      leave = o.leave ?? Infinity;
    let all1 = 0;
    for (const tk of els) {
      let a = a0;
      for (let p = tk.parentElement; p && p !== document.body; p = p.parentElement)
        if (p._pin != null) {
          a = Math.min(a0, p._pin + 0.3);
          break;
        }
      const on = t >= a - lead - 1e-6 && t < leave + 0.3;
      vis(tk, on);
      if (!on) continue;
      const q = ease(t, leave, leave + 0.3),
        parts = [...tk.querySelectorAll(':scope > .tk-n > span')];
      let last = 0;
      parts.forEach((sp, i) => {
        const s0 = a - lead + i * gap,
          p = clamp((t - s0) / dur),
          k = 1 - (1 - p) ** 3;
        if (sp.classList.contains('tk-d')) {
          const r = sp.querySelector('.tk-r'),
            n = +sp.dataset.n,
            v = r.style;
          v.transform = k >= 1 ? `translateY(${-n}lh)` : `translateY(${f2(-n * k, 4)}lh)`;
          const b = (1 - k) * 6;
          v.filter = b > 0.02 ? `blur(${f2(b, 2)}px)` : '';
        } else {
          const b = (1 - k) * 6;
          sp.style.filter = b > 0.02 ? `blur(${f2(b, 2)}px)` : '';
        }
        sp.style.opacity = f2(Math.min(1, p * 1.6) * (1 - q), 3);
        last = k;
      });
      const u = tk.querySelector(':scope > .tk-u');
      if (u) {
        const u0 = a - lead + (parts.length - 1) * gap + dur * 0.5,
          ku = 1 - (1 - clamp((t - u0) / 0.35)) ** 3;
        u.style.opacity = f2(ku * (1 - q), 3);
        L.lens.wc(u).style.transform = ku >= 1 ? '' : `translateY(${f2((1 - ku) * 12, 2)}px)`;
        last = Math.min(last, ku);
      }
      all1 = Math.max(all1, last * (1 - q));
    }
    return all1;
  };

  (function absorbFilter() {
    if (document.getElementById('tg-defs')) return;
    const n = 32,
      tab = Array.from({ length: n + 1 }, (_, i) => {
        const l = i / n;
        return (0.88 / (1 + 3 * Math.max(l - 0.18, 0))).toFixed(4);
      }).join(' ');
    const svg = `<svg id="tg-defs" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
      <filter id="tg-absorb" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 0 1" result="lum"/>
        <feComponentTransfer in="lum" result="fac"><feFuncR type="table" tableValues="${tab}"/><feFuncG type="table" tableValues="${tab}"/><feFuncB type="table" tableValues="${tab}"/></feComponentTransfer>
        <feComposite in="SourceGraphic" in2="fac" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="dim"/>
        <feComponentTransfer in="dim"><feFuncR type="linear" slope="1" intercept=".027"/><feFuncG type="linear" slope="1" intercept=".032"/><feFuncB type="linear" slope="1" intercept=".045"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      </filter></defs></svg>`;
    const put = () => document.body.insertAdjacentHTML('afterbegin', svg);
    if (document.body) put();
    else document.addEventListener('DOMContentLoaded', put);
  })();

  L.glass = (el, o = {}) => {
    if (!el) return el;
    el.classList.add('tglass');
    if (o.dots) el.classList.add('dots');
    if (o.r === 'pill') el.classList.add('pill');
    else if (o.r != null) el.style.borderRadius = o.r + 'px';
    if (o.blur != null) el.style.setProperty('--tg-blur', o.blur + 'px');
    return el;
  };

  L.glass.html = (inner, o = {}) =>
    `<${o.tag || 'div'} class="tglass${o.dots ? ' dots' : ''}${o.pill ? ' pill' : ''}${o.cls ? ' ' + o.cls : ''}"${o.style ? ` style="${o.style}"` : ''}>${inner}</${o.tag || 'div'}>`;

  L.WIN = Object.freeze({ x: 58, y: 43, w: 1804, h: 994, r: 27, bar: 52, blur: 26, frameW: 1920, frameH: 1080 });

  L.window = (o = {}) => {
    const W = L.WIN,
      x = o.x ?? W.x,
      y = o.y ?? W.y,
      w = o.w ?? W.w,
      h = o.h ?? W.h;
    const label = o.url != null ? esc(o.url) : o.title != null ? esc(o.title) : '';
    const pill = label ? `<div class="twin-pill${o.url != null ? '' : ' sans'}">${label}</div>` : '';
    return `<div class="twin${o.under ? ' under' : ''}${o.cls ? ' ' + o.cls : ''}" data-window data-ui style="left:${x}px;top:${y}px;width:${w}px;height:${h}px${o.style ? ';' + o.style : ''}"${o.attrs ? ' ' + o.attrs : ''}>
      <div class="twin-body">${o.inner || ''}</div><div class="twin-bar"><div class="twin-dots"><i></i><i></i><i></i></div>${pill}</div><i class="twin-rim"></i></div>`;
  };

  L.window.mount = (parent, o = {}) => {
    parent.insertAdjacentHTML('beforeend', L.window(o));
    const el = parent.lastElementChild;
    el.body = el.querySelector('.twin-body');
    return el;
  };

  L.window.body = (o = {}) => {
    const W = L.WIN,
      w = o.w ?? W.w,
      h = o.h ?? W.h;
    return o.under ? { x: 0, y: 0, w, h } : { x: 0, y: W.bar, w, h: h - W.bar };
  };

  L.window.fit = (el, nw, nh, o = {}) => {
    const B = L.window.body(o),
      fit = o.fit || 'width';
    const k = fit === 'contain' ? Math.min(B.w / nw, B.h / nh) : fit === 'cover' ? Math.max(B.w / nw, B.h / nh) : B.w / nw;
    const dx = fit === 'contain' ? (B.w - nw * k) / 2 : fit === 'cover' ? (B.w - nw * k) / 2 : 0;
    const dy = fit === 'contain' ? (B.h - nh * k) / 2 : fit === 'cover' ? (B.h - nh * k) / 2 : -(o.scroll || 0) * k;
    Object.assign(el.style, {
      position: 'absolute',
      left: '0px',
      top: '0px',
      width: nw + 'px',
      height: nh + 'px',
      transformOrigin: '0 0',
      transform: `translate(${f2(dx)}px,${f2(dy)}px) scale(${f2(k, 5)})`,
    });
    return { k, w: nw * k, h: nh * k };
  };

  L.PAGE_DIP = 0.3;

  L.pageDip = (t, times, o = {}) => {
    const h = (o.dur ?? L.PAGE_DIP) / 2,
      up = o.up ?? 0;
    let i = 0;
    times.forEach((w) => {
      if (t >= w) i++;
    });
    for (let j = 0; h > 0 && j < times.length; j++) {
      if (o.skip && o.skip.has(j)) continue;
      const w = times[j];
      if (t >= w - h && t < w + h) {
        const k = ease(t, w - h, w + h),
          pre = t < w;
        return {
          i: j + 1,
          k,
          u: j,
          dy: (1 - k) * up,
          a: j,
          b: j + 1,
          m: k,
          ti: pre ? j : j + 1,
          tk: pre ? 1 - ease(t, w - h, w) : ease(t, w, w + h),
        };
      }
    }
    return { i, k: 1, u: -1, dy: 0, a: i, b: i, m: 1, ti: i, tk: 1 };
  };

  L.dipLayers = (view, D, sel = 'img') => {
    if (!view._dl) {
      const a = view.querySelector(sel),
        b = document.createElement('img');
      b.alt = '';
      b.className = a.className;
      a.after(b);
      view._dl = [a, b];
    }
    const top = view._dl[D.i % 2],
      under = D.u >= 0 ? view._dl[D.u % 2] : null;
    view._dl.forEach((im) => vis(im, im === top || im === under));
    top.style.zIndex = '2';
    top.style.opacity = f2(D.k, 4);
    if (under) {
      under.style.zIndex = '1';
      under.style.opacity = '1';
      under.style.translate = '';
    }
    return { top, under };
  };

  L.textFade = (el, k) => {
    if (!el) return;
    if (el._tc == null) {
      el.style.color = '';
      el._tc = getComputedStyle(el).color;
    }
    const m = /rgba?\(([^)]+)\)/.exec(el._tc),
      c = m ? m[1].split(',').map((v) => v.trim()) : null;
    const v = k >= 0.999 || !c ? '' : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${f2((c[3] != null ? +c[3] : 1) * k, 4)})`;
    if (el._tv !== v) {
      el._tv = v;
      el.style.color = v;
    }
  };

  L.mediaDip = (a, b, t, segs, o = {}) => {
    const S = segs.map((g) => [F3.at(g[0]), g[1], g[2] || 0, g[3] ?? 1, g[4] || {}]),
      ch = S.slice(1).map((g) => g[0]);
    const isDip = (j) => !o.dip || o.dip.has(j + 1);
    const D = L.pageDip(t, ch, { dur: o.dur, up: o.up, skip: new Set(ch.map((_, j) => j).filter((j) => !isDip(j))) });
    const set = (img, g) =>
      F3.frame(img, g[1], g[4] && g[4].loop === false ? Math.max(0, g[2] + (t - g[0]) * g[3]) : g[2] + (t - g[0]) * g[3], g[4]);
    let i = 0;
    ch.forEach((w, j) => {
      if (t >= w) i = j + 1;
    });
    const ps = [];
    if (D.u >= 0 && a) {
      i = Math.min(D.i, S.length - 1);
      a.style.visibility = 'visible';
      a.style.opacity = '1';
      b.style.opacity = f2(D.k, 4);
      ps.push(set(a, S[Math.min(D.u, S.length - 1)]));
    } else if (D.k < 1) {
      i = Math.min(D.i, S.length - 1);
      if (a) a.style.visibility = 'hidden';
      b.style.opacity = f2(D.k, 4);
    } else if (i > 0 && !isDip(i - 1) && (o.xf || 0) > 0 && t < S[i][0] + o.xf && a) {
      b.style.opacity = f2(ease(t, S[i][0], S[i][0] + o.xf), 4);
      a.style.visibility = 'visible';
      ps.push(set(a, S[i - 1]));
    } else {
      if (a) a.style.visibility = 'hidden';
      b.style.opacity = '1';
    }
    b.style.translate = D.k < 1 && D.dy > 0.01 ? `0 ${f2(D.dy, 2)}px` : '';
    ps.push(set(b, S[i]));
    return all(ps);
  };
})();
