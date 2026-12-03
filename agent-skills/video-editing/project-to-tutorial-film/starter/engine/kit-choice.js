/* kit-choice.js: choices, comparisons and teaching.
     K.grid     many pictures, one (or a few) chosen          K.values    an inspector moving the real values of the real thing
     K.pair     the picture and what it became                K.timing    a timing instrument: words, bars, the ease curve
     K.compare  before and after on one picture               K.settings  the same thing at three settings, one kept
     K.dodont   do and don't: side by side, or one place      K.sharp     zoom until one breaks: pixels beside shapes
     K.site     real sites in the one window, a post beside   K.marks     pins, gaps and angles drawn on the page
     K.wall     a wall of examples the camera flies over      K.live      a live answer to a spoken question
   Times are phrases. Places on a page are px of its own 1920 × 1080 frame. o.chips here: [[phrase, words, key words, until?], …];
   ':: words ::' is a small mono label, numbers roll in, the key words take the accent colour. */
(function () {
  'use strict';
  const { at, ease, expo, mj, clamp, lerp, f2, esc, set, vis, all } = F;
  const K = window.K,
    L = window.L;
  const { mk, cutsOf } = K.parts;
  const PRE = 0.5; // what is there at the cut started to arrive half a second before it
  const AB = '<img class="a" alt=""><img class="b" alt="">';
  const MOOD = { plate: 0.7, grains: 1, field: 0.7 },
    CALM = { plate: 0.4, grains: 0.6, field: 0.4, dim: 0.2 };
  /** Two panels side by side, 16:9, 12 px apart: the film's one pair. */
  const PR = { x: [120, 966], w: 834, h: 469.125, li: 24 };
  const move = (el, v) => set(L.lens.wc(el), 'transform', v);
  const box = (el, r) => ['left', 'top', 'width', 'height'].forEach((k, i) => set(el, k, f2(r[i], 2) + 'px'));
  const css4 = (r) => `left:${f2(r[0], 2)}px;top:${f2(r[1], 2)}px;width:${f2(r[2], 2)}px;height:${f2(r[3], 2)}px`;
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const play = (host, t, m, t0) => F.pair(host, t, cutsOf(m, t0));
  const num = (s) => String(s).replace(/\d+(?:[.,]\d+)*/g, (n) => L.tickHTML(n));
  /** Plain words; a number in braces rolls in: 'more than {100} prompts'. */
  const plain = (s) => esc(s ?? '').replace(/\{([^}]*)\}/g, (m, n) => L.tickHTML(n));
  /** Words for a label: ':: x ::' in mono, numbers as rolling digits. */
  const rich = (s) =>
    String(s ?? '')
      .split(/(::.*?::| · )/)
      .map((x) =>
        x === ' · ' ? '<span class="eb dot">·</span>' : /^::/.test(x) ? `<span class="eb">${esc(x)}</span>` : num(esc(x.trim())),
      )
      .join('');

  /** A part arriving in place: 0.55 s, 18 px up. Returns whether it is on. */
  function rise(el, t, a, z = Infinity, o = {}) {
    const on = t >= a - 1e-6 && t < z + 0.35;
    vis(el, on);
    if (!on) return 0;
    const k = expo(t, a, a + (o.dur ?? 0.55)),
      q = ease(t, z, z + 0.35);
    set(el, 'opacity', f2(Math.min(1, k * 1.3) * (1 - q) * (o.dim ?? 1), 3));
    move(el, `translateY(${f2((1 - k) * (o.y ?? 18), 1)}px) ${o.after || ''}`);
    return k * (1 - q);
  }
  /** The label at the lower left: 0.5 s in, 16 px; its numbers roll as it lands; 0.3 s out. */
  function label(el, t, a, z = Infinity) {
    if (!el) return 0;
    el._pin = a;
    const on = t >= a - 1e-6 && t < z + 0.3;
    vis(el, on);
    if (!on) return 0;
    const k = expo(t, a, a + 0.5),
      q = ease(t, z, z + 0.3);
    set(el, 'opacity', f2(Math.min(1, k * 1.3) * (1 - q), 3));
    move(el, `translateY(${f2((1 - k) * 16, 1)}px)`);
    L.tick(el, t, a + 0.3);
    return k * (1 - q);
  }
  /** One scene of this family: the parts of K.mk, with this family's labels. */
  function scene(id, o, html, draw, d = {}) {
    const C = (o.chips || []).map((c) => ({
        a: at(c[0]),
        z: c[3] != null ? at(c[3]) : Infinity,
        h: `${rich(c[1])}${c[2] ? ` <em>${rich(c[2])}</em>` : ''}`,
      })),
      off = o.chipsOff ? at(o.chipsOff) : Infinity;
    C.forEach((c, i) => {
      F.sfx('tick', c.a);
      c.z = Math.min(c.z, off, C[i + 1] ? C[i + 1].a - 0.35 : Infinity);
    });
    const r = mk(
      id,
      { ...o, chips: null },
      html +
        C.map(
          (c, i) => `<p class="kc-lab lb${i}"${d.labelTop ? ` style="top:${d.labelTop}px;bottom:auto"` : ''}>${c.h}</p>`,
        ).join(''),
      (t, $, s, b) => {
        const p = draw(t, $, s, b);
        C.forEach((c, i) => label($('.lb' + i), t, c.a, c.z));
        return p;
      },
      { drift: false, mood: MOOD, ...d, cls: 'kc ' + (d.cls || '') },
    );
    r.labels = C;
    return r;
  }

  // ── many pictures, one chosen ────────────────────────────────────────────────────────────────────────────────────────
  // the places of 4, 6, 9 to 12 and 10 tiles: [width, gap, left, top]; with the person on screen the tiles keep clear of the box
  const LAY = {
    '2x1': [834, 12, 120, 305],
    '3x1': [568, 8, 100, 380],
    '2x2': [706, 8, 250, 60],
    '3x2': [568, 8, 100, 100],
    '3x3': [512, 8, 184, 100],
    '3x4': [419.5, 8, 322.75, 56],
    '4x2': [424, 8, 100, 240],
    '5x2': [336, 10, 100, 264],
  };
  const CAMLAY = { '3x1': [520, 8, 172, 200], '3x2': [520, 8, 172, 120], '2x2': [596, 8, 360, 120] };
  function cells(n, o) {
    const cols = o.cols || (n === 3 ? 3 : n <= 4 ? 2 : n <= 6 ? 3 : n === 8 ? 4 : n === 10 ? 5 : 3),
      rows = Math.ceil(n / cols),
      ar = o.ratio || 16 / 9,
      key = cols + 'x' + rows;
    let [w, gap, x, y] = o.place || (ar === 16 / 9 && ((o.cam && CAMLAY[key]) || LAY[key])) || [];
    if (!w) {
      gap = 10;
      const H = o.cam ? 600 : 780;
      w = Math.min((1720 - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * ar);
      x = 960 - (cols * w + (cols - 1) * gap) / 2;
      y = 80 + (H - (rows * w) / ar - (rows - 1) * gap) / 2;
    }
    const h = w / ar,
      last = n - cols * (rows - 1); // a short last row sits in the middle
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols),
        dx = r === rows - 1 ? ((cols - last) * (w + gap)) / 2 : 0;
      return [x + (i % cols) * (w + gap) + dx, y + r * (h + gap), w, h];
    });
  }
  /** o: { items: [media keys], cols, ratio, place: [tile width, gap, left, top], at: { items: phrase or [phrases] },
          pick: { i, at, stay, hold } or [{ i, at }, …], focus: [[phrase, [two tiles]], …], then: [{ items, at, pick }, …] }
      The tiles are there at the cut; with at.items they arrive by a scan. On the pick a quick scan crosses the chosen one, its rim
      lights, the others go to 35 %; 0.9 s later it comes forward to the whole frame (stay: true keeps it in place). */
  K.grid = (id, o) => {
    const SETS = [
      { items: o.items, cols: o.cols, ratio: o.ratio, place: o.place, scan: o.at && o.at.items, pick: o.pick, focus: o.focus },
    ].concat((o.then || []).map((x) => ({ ...x, from: at(x.at), scan: x.scan ?? x.at })));
    const t0 = at(o.from);
    SETS.forEach((S, j) => {
      S.R = cells(S.items.length, { ...S, cam: o.cam && o.cam !== false });
      S.P = [].concat(S.pick || []).map((p) => ({ ...p, t: at(p.at) }));
      S.P.forEach((p, i) => i && p.t <= S.P[i - 1].t && (p.t = S.P[i - 1].t + 0.08)); // picked on one word: one after the other
      S.F = (S.focus || []).map((f) => [at(f[0]), f[1]]);
      S.a0 = j ? S.from : t0;
      S.z = SETS[j + 1] ? at(SETS[j + 1].at) : Infinity;
      S.grow = S.P.length === 1 && !S.P[0].stay ? S.P[0].t + (S.P[0].hold ?? 0.9) : Infinity;
      S.cx = (Math.min(...S.R.map((r) => r[0])) + Math.max(...S.R.map((r) => r[0] + r[2]))) / 2;
      S.cy = (S.R[0][1] + S.R[S.R.length - 1][1] + S.R[0][3]) / 2;
      const many = Array.isArray(S.scan) && typeof S.scan[0] === 'string' && typeof S.scan[1] !== 'number',
        list = many ? S.scan.map((x) => at(x)) : null;
      // when tile i arrives: at the cut, by a scan from one phrase row by row, or each on its own phrase
      S.arr = (i) =>
        !S.scan
          ? t0 - 0.55 + i * 0.05
          : list
            ? (list[i] ?? list[list.length - 1] + (i - list.length + 1) * 0.12)
            : at(S.scan) - 0.15 + Math.floor(i / (S.cols || 3)) * 0.16 + (i % (S.cols || 3)) * 0.05;
      S.items.forEach((_, i) => (S.scan ? i % 3 === 0 && F.sfx('scan', Math.max(t0, S.arr(i) + 0.2)) : null));
      S.P.forEach((p) => F.sfx('tick', p.t));
      if (S.grow < Infinity) F.sfx('whoosh', S.grow);
    });
    const two = (i) => [PR.x[i], 305, PR.w, PR.h];
    const chips = (o.chips || []).map((c) => [...c]);
    if (SETS[0].grow < Infinity)
      chips.forEach(
        (c) => at(c[0]) < SETS[0].P[0].t - 0.3 && (c[3] = Math.min(c[3] != null ? at(c[3]) : Infinity, SETS[0].grow)),
      );
    const low = Math.max(...SETS[0].R.map((r) => r[1] + r[3]));
    return scene(
      id,
      { ...o, chips },
      SETS.map((S, j) =>
        S.items.map((_, i) => `<div class="kc-tile s${j} g${j}-${i}" data-pic><img alt=""><i class="rim"></i></div>`).join(''),
      ).join(''),
      (t, $, s) => {
        const ps = [];
        SETS.forEach((S, j) => {
          const on = t >= S.a0 - 0.2 && t < S.z + 0.1;
          S.items.forEach((key, i) => {
            const e = $(`.g${j}-${i}`),
              a = S.arr(i);
            vis(e, on && t >= a - 1e-6);
            if (!on || t < a - 1e-6) return;
            const me = S.P.find((p) => p.i === i),
              first = S.P.length ? Math.min(...S.P.map((p) => p.t)) : Infinity,
              kg = me ? ease(t, S.grow, S.grow + 0.9) : 0,
              ki = S.scan ? ease(t, a, a + 0.3) : expo(t, a, a + 0.5);
            let r = S.R[i],
              op =
                Math.min(1, ki * 1.3) * (me ? 1 : 1 - 0.65 * ease(t, first, first + 0.4)) * (1 - ease(t, S.z - 0.3, S.z + 0.1));
            if (!me) op *= 1 - ease(t, S.grow, S.grow + 0.5);
            let lift = 0;
            S.F.forEach(([fa, duo], q) => {
              const d = duo.indexOf(i),
                z = S.F[q + 1] ? S.F[q + 1][0] : Infinity;
              if (t < fa) return;
              if (d < 0) op *= S.F.slice(q + 1).some((f) => f[1].includes(i) && t >= f[0]) ? 1 : 1 - ease(t, fa, fa + 0.35);
              else if (q === 0) ((r = mix(r, two(d), ease(t, fa, fa + 0.8))), (op *= 1 - ease(t, z, z + 0.35)));
              else if (t < z + 0.35)
                ((r = two(d)),
                  (op = expo(t, fa, fa + 0.5) * (1 - ease(t, z, z + 0.35))),
                  (lift = 16 * (1 - expo(t, fa, fa + 0.5))));
            });
            vis(e, op > 0.002);
            if (op <= 0.002) return;
            if (kg) r = mix(r, [0, 0, 1920, 1080], kg);
            box(e, r);
            set(e, 'borderRadius', f2(12 * (1 - kg), 1) + 'px');
            set(e, 'opacity', f2(op, 3));
            set(e, 'zIndex', me ? '3' : '');
            // the whole block grows about its own middle, so the gaps stay equal
            const g = 1 + (S.push ?? o.push ?? 0.006) * (1 - kg) * Math.max(0, t - S.a0);
            set(
              e,
              'transform',
              `translate(${f2((g - 1) * (r[0] + r[2] / 2 - S.cx))}px,${f2((S.scan ? 0 : (1 - ki) * 18) + lift + (g - 1) * (r[1] + r[3] / 2 - S.cy))}px) scale(${f2(g, 5)})`,
            );
            ps.push(F.frame(e.firstElementChild, key, kg ? t - S.grow : 0));
            const plain = me && me.stay && o.cam; // beside the person: a plain lit rim, nothing crossing the picture
            set(e.querySelector('.rim'), 'opacity', plain ? f2(ease(t, me.t, me.t + 0.3), 3) : '0');
            if (!plain && (S.scan || S.P.length))
              ps.push(
                L.scanReveal(e, t, {
                  ...(S.scan ? { at: a + 0.2, gen: a } : {}),
                  pick: me ? me.t : null,
                  lit: me ? ease(t, me.t + 0.05, me.t + 0.37) * (1 - kg) : 0,
                  seed: 40 + 20 * j + i,
                  r: 12 * (1 - kg),
                }),
              );
          });
        });
        return all(ps);
      },
      { labelTop: low < 752 && !(o.cam && o.cam !== false) ? Math.round(low + 149) : 0 },
    );
  };

  // ── the picture and what it became ───────────────────────────────────────────────────────────────────────────────────
  /** o: { left, right: media, labels: ['the picture', 'the page'], at: { left, right } }: two 834 px panels, the same subject at the
      same scale, ':: label ::' over each; the left is there at the cut, the right rises in on its word. */
  K.pair = (id, o) => {
    const top = o.cam && o.cam !== false ? 150 : 305,
      lab = (i) =>
        `<p class="eb abs e${i}" style="left:${PR.x[i] + PR.li}px;top:${top === 150 ? 108 : 239}px">:: ${esc((o.labels || ['the picture', 'the page'])[i])} ::</p>`;
    return scene(
      id,
      o,
      [0, 1]
        .map(
          (i) =>
            `${lab(i)}<div class="kc-pic h${i}" data-pic style="${css4([PR.x[i], top, PR.w, PR.h])}"><div class="kc-fb">${AB}</div></div>`,
        )
        .join(''),
      (t, $, s, b) => {
        const l = b.v('left', -PRE),
          r = b('right', 1.4);
        rise($('.h0'), t, l);
        rise($('.h1'), t, r);
        F.words($('.e0'), t, l + 0.15);
        F.words($('.e1'), t, r + 0.15);
        ['.h0 .kc-fb', '.h1 .kc-fb'].forEach((q, i) =>
          set($(q), 'transform', `scale(${f2(1 + 0.002 * clamp(t - (i ? r : l), 0, 10), 5)})`),
        );
        return all(play($('.h0'), t, o.left, s.from), t >= r - 0.05 ? play($('.h1'), t, o.right, r) : null);
      },
    );
  };

  // ── the page in the one window, with a prompt bar docked in its foot ─────────────────────────────────────────────────
  const TB = L.WIN.bar,
    SEATS = { wide: { x: 192, y: 82, w: 1536 }, cam: { x: 96, y: 200, w: 1280 }, side: { x: 144, y: 96, w: 1172 } },
    BARS = {
      wide: { x: 270, y: 844, w: 1380, h: 132 },
      cam: { x: 161, y: 818, w: 1150, h: 132 },
      side: { x: 144, y: 844, w: 1172, h: 132 },
    };
  const SEND = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M17 27V7M8.5 15.5 17 7l8.500 8.500"/></svg>';
  const seat = (o) => (o.cam && o.cam !== false ? 'cam' : 'wide');
  /** The window's markup: the page at its own 1920 × 1080 px inside it; inner sits on the page and moves with it, dock on top. */
  function pageHTML(g, o = {}) {
    const k = g.w / 1920,
      h = TB + (g.w * 9) / 16;
    return L.window({
      url: o.url,
      x: g.x,
      y: g.y,
      w: g.w,
      h: +f2(h, 2),
      cls: 'kc-win',
      inner: `<div class="kc-view" data-pic><div class="kc-pg" style="--k:${f2(k, 5)};transform:scale(${f2(k, 5)})"><div class="kc-zoom m">${o.page || AB}${o.inner || ''}</div></div></div>${o.dock ? `<div class="kc-dock" style="left:${-g.x}px;top:${-g.y - TB}px"><i class="kc-shelf" style="left:${g.x}px;top:${o.b.y - 72}px;width:${g.w}px;height:${f2(g.y + h - o.b.y + 72, 1)}px"></i>${o.dock}</div>` : ''}`,
    });
  }
  /** Where page px (x, y) is on the stage, after the page's own zoom. */
  const onStage = (g, z, x, y) => [
    g.x + ((x - z.cx) * z.s + 960) * (g.w / 1920),
    g.y + TB + ((y - z.cy) * z.s + 540) * (g.w / 1920),
  ];
  /** The camera on a page: keys [[phrase, rect of page px | null, { fill, dur }], …] → { cx, cy, s }. It never shows past the edge. */
  function look(t, keys, t0, held) {
    const fit = (k) => {
      const r = k[1],
        p = k[2] || {};
      if (!r) return { cx: 960, cy: 540, s: 1 };
      const s = clamp(Math.min(((p.fill ?? 0.8) * 1920) / r[2], (0.86 * 1080) / r[3]), 1, p.max ?? 2.6);
      return { cx: clamp(r[0] + r[2] / 2, 960 / s, 1920 - 960 / s), cy: clamp(r[1] + r[3] / 2, 540 / s, 1080 - 540 / s), s };
    };
    let v = { cx: 960, cy: 540, s: 1 },
      last = t0;
    for (const k of keys || []) {
      const a = at(k[0]),
        q = fit(k),
        e = a <= t0 + 0.05 ? (t >= t0 - 1 ? 1 : 0) : mj(t, a, a + ((k[2] || {}).dur ?? 1.2));
      if (e <= 0) break;
      last = a;
      v = { cx: lerp(v.cx, q.cx, e), cy: lerp(v.cy, q.cy, e), s: lerp(v.s, q.s, e) };
    }
    const push = held ? 1 : 1 + 0.0035 * clamp(t - Math.max(t0, last), 0, 12); // a held page is never a frozen frame
    v.s *= push;
    return v;
  }
  const aim = (el, v) =>
    set(el, 'transform', `translate(${f2(960 - v.cx * v.s, 3)}px,${f2(540 - v.cy * v.s, 3)}px) scale(${f2(v.s, 6)})`);

  /** Prompts typed into the glass bar, one after the other: rows [{ at, text, n, date, end, to: [x, y] on the page }], caps [[phrase, words], …]. */
  function bar(b, rows = [], caps = [], o = {}) {
    const R = rows.map((r) => ({ ...r, a: at(r.at), e: r.end != null ? at(r.end) : null })),
      C = caps.map((c) => ({ a: at(c[0]), h: c[1] }));
    R.forEach((r, i) => {
      r.by = Math.min(
        R[i + 1] ? R[i + 1].a - 0.2 : Infinity,
        ...C.filter((c) => c.a > r.a).map((c) => c.a - 0.15),
        o.until ?? Infinity,
      );
      if (r.e == null) r.e = r.a + r.text.length / 17;
      r.e = Math.max(r.a + 0.3, Math.min(r.e, r.by - 1.2));
      K.keySounds(r.text, r.a, r.e, true);
      F.sfx('send', r.e + 0.1);
    });
    C.forEach((c, i) => {
      c.z = Math.min(
        C[i + 1] ? C[i + 1].a - 0.3 : Infinity,
        ...R.filter((r) => r.a > c.a).map((r) => r.a - 0.65),
        o.until ?? Infinity,
      );
    });
    const html = `${
      R.length
        ? `<div class="kc-bar tglass" style="${css4([b.x, b.y, b.w, b.h])}"><div class="clip"><i class="sweep"></i></div><i class="kc-caret"></i>${R.map((r, i) => `<div class="kc-tag tg${i}"><span>${esc(r.label || 'prompt')}</span><b>${esc(r.n ?? String(i + 1).padStart(2, '0'))}</b>${r.date ? `<s>· ${esc(r.date)}</s>` : ''}</div><p class="kc-tx tx${i}"></p>`).join('')}<i class="rg"></i><i class="kc-send">${SEND}</i></div>`
        : ''
    }${C.length ? `<div class="kc-cap tglass" style="${css4([b.x, b.y, b.w, b.h])}">${C.map((c, i) => `<p class="cp${i}">${c.h}</p>`).join('')}</div>` : ''}<div class="kc-fly">${'<i></i>'.repeat(R.length ? 36 : 0)}</div><i class="kc-rip"></i>`;
    const draw = ($, t, end, map) => {
      let k0 = 0,
        done = Infinity,
        cur = -1;
      const el = $('.kc-bar');
      if (el) {
        const a0 = R[0].a - 0.4,
          z0 = R[R.length - 1].by,
          on = t >= a0 && t < z0 + 0.3;
        vis(el, on);
        if (on) {
          k0 = ease(t, a0, a0 + 0.35) * (1 - ease(t, z0, z0 + 0.3));
          set(el, 'opacity', f2(k0, 3));
          move(el, `translateY(${f2((1 - expo(t, a0, a0 + 0.5)) * 18, 2)}px)`);
        }
        R.forEach((r, i) => {
          const tx = $('.tx' + i),
            tg = $('.tg' + i),
            show = on && t >= r.a - 0.18 && t < r.by;
          vis(tg, show);
          vis(tx, show && t >= r.a - 0.01);
          if (!show) return;
          const q = L.typeFx(tx, t, {
            text: r.text,
            words: [r.a, r.e],
            by: r.by < Infinity ? r.by : undefined,
            out: 0.42,
            strong: true,
          });
          if (!tx._fit) {
            tx._fit = 1;
            for (const s of [40, 37, 34, 32]) {
              tx.style.font = `400 ${s}px/${Math.round(s * 1.3)}px var(--sans)`;
              if (tx.offsetHeight <= 2 * Math.round(s * 1.3) + 2) break;
            }
            tx.style.top = f2((b.h - tx.offsetHeight) / 2, 1) + 'px';
          }
          const kt = ease(t, r.a - 0.18, r.a + 0.1) * (1 - ease(t, r.by - 0.32, r.by - 0.02));
          set(tg, 'opacity', f2(kt, 3));
          set(tg, 'transform', `translateY(${f2((1 - ease(t, r.a - 0.18, r.a + 0.2)) * 8, 2)}px)`);
          if (r.date) {
            const d = tg.lastElementChild,
              kd = q.done < Infinity ? ease(t, q.done - 0.1, q.done + 0.25) * (1 - ease(t, r.by - 0.45, r.by - 0.15)) : 0;
            if (!d._w) d._w = d.scrollWidth; // the pill grows with its date once the line is typed
            set(d, 'maxWidth', f2(kd * d._w, 1) + 'px');
            set(d, 'marginLeft', f2((kd - 1) * 12, 1) + 'px');
            set(d, 'opacity', f2(kd, 3));
          }
          done = q.done;
          cur = i;
          const sc = $('.kc-bar .sweep');
          set(sc, 'opacity', f2(q.scan >= 0 ? Math.sin(Math.PI * q.scan) : 0, 3));
          set(sc, 'transform', `translateX(${f2(-100 + 350 * F.SOFT(Math.max(0, q.scan)), 2)}%)`);
        });
        const r = R[cur],
          sk = r && t >= r.a ? ease(t, r.a, r.a + 0.25) * (1 - ease(t, r.by - 0.42, r.by - 0.05)) : 0,
          pk = clamp((t - done) / 0.42),
          rk = clamp((t - done) / 0.8),
          send = $('.kc-send');
        set($('.kc-caret'), 'opacity', f2(!r || t < r.a ? k0 * (0.5 + 0.4 * Math.cos(5.65 * t)) : 0, 3));
        send.style.setProperty('--on', f2(sk, 3));
        set(send, 'transform', `scale(${f2(1 + 0.17 * (pk > 0 && pk < 1 ? Math.sin(Math.PI * pk) : 0), 4)})`);
        set($('.kc-bar .rg'), 'opacity', f2(rk > 0 && rk < 1 ? 0.9 * (1 - rk) : 0, 3));
        set($('.kc-bar .rg'), 'transform', `scale(${f2(1 + 1.3 * F.SOFT(rk), 4)})`);
      }
      // the sent prompt goes to the thing it changes: fine points on a curve, then a ring where they land
      const r = R[cur],
        rip = $('.kc-rip'),
        fly = r && r.to && done + 1.35 < Math.min(r.by, end);
      let pr = 0;
      [...$('.kc-fly').children].forEach((d, i) => {
        const k1 = F.rnd(i, 1),
          k2 = F.rnd(i, 2),
          u = fly ? clamp((t - done - 0.12 - 0.3 * (i / 36) - 0.04 * k1) / (0.62 * (0.85 + 0.3 * k2))) : 0;
        if (u <= 0 || u >= 1) return set(d, 'opacity', '0');
        const e = F.SOFT(u),
          A = [b.x + b.w - 66, b.y + 4],
          Z = map(r.to[0], r.to[1]),
          M = [lerp(A[0], Z[0], 0.12), lerp(Z[1], A[1], 0.45)],
          p = [0, 1].map((j) => (1 - e) ** 2 * A[j] + 2 * (1 - e) * e * M[j] + e * e * Z[j]),
          off = (F.rnd(i, 3) - 0.5) * 24 * Math.sin(Math.PI * u);
        set(d, 'transform', `translate(${f2(p[0] + off, 1)}px,${f2(p[1] + off * 0.6, 1)}px) scale(${f2(0.45 + 0.4 * k2, 3)})`);
        set(d, 'opacity', f2(Math.sin(Math.PI * u) ** 0.6 * (0.55 + 0.45 * k1), 3));
      });
      if (fly) pr = clamp((t - done - 0.74) / 0.65);
      if (pr > 0 && pr < 1) {
        const Z = map(r.to[0], r.to[1]);
        set(rip, 'left', f2(Z[0], 1) + 'px');
        set(rip, 'top', f2(Z[1], 1) + 'px');
        set(rip, 'transform', `scale(${f2(1 + 5 * expo(pr, 0, 1), 3)})`);
      }
      set(rip, 'opacity', f2(pr > 0 && pr < 1 ? 0.95 * (1 - pr) : 0, 3));
      let kc = 0;
      C.forEach((c, i) => {
        F.words($('.cp' + i), t, c.a + 0.1, { leave: c.z });
        kc = Math.max(
          kc,
          ease(t, c.a - 0.15, c.a + 0.15) *
            (1 -
              ease(
                t,
                C[i + 1] && C[i + 1].a - c.z < 0.8 ? C[i + 1].a : c.z,
                (C[i + 1] && C[i + 1].a - c.z < 0.8 ? C[i + 1].a : c.z) + 0.3,
              )),
        );
      });
      const cap = $('.kc-cap'),
        sh = $('.kc-shelf');
      if (cap) (vis(cap, kc > 0.001), set(cap, 'opacity', f2(kc, 3)));
      if (sh) set(sh, 'opacity', f2(Math.max(kc, k0), 3));
    };
    return { html, draw, R };
  }

  // ── before and after on one picture ──────────────────────────────────────────────────────────────────────────────────
  /** o: { before, after: media, labels: ['before', 'after'], at: { after }, caption, sync, url, card, half, soft }
      A line of light crosses the picture and the after is there behind it. url: in the page window, with its labels in the glass at its
      foot. half: it stops in the middle and keeps swaying, both halves readable. card: a 1392 px picture with room for a label below.
      soft: no line, a wide soft edge (0.8 s). Neither url nor card: the whole frame. */
  K.compare = (id, o) => {
    const win = o.url != null,
      g = SEATS[seat(o)],
      b = BARS[seat(o)],
      lb = o.labels || ['before', 'after'],
      pics = `<div class="kc-fb p1">${AB}</div><div class="kc-fb p2">${AB}</div><i class="kc-line"></i>`,
      foot = `<div class="kc-foot tglass" style="${css4([b.x, b.y, b.w, b.h])}"><p class="eb l1">:: ${esc(lb[0])} ::</p><p class="cc">${o.caption ? esc(o.caption) : ''}</p><p class="eb l2">:: ${esc(lb[1])} ::</p></div>`;
    const t0 = at(o.from),
      ta = o.at && o.at.after != null ? at(o.at.after) : t0 + 2.5,
      chips =
        win || o.chips
          ? o.chips
          : [
              [t0 + 0.3, lb[0]],
              [ta + 0.5, '', lb[1]],
            ];
    const r = scene(
      id,
      { ...o, chips },
      win
        ? pageHTML(g, { url: o.url, page: pics, dock: foot, b })
        : o.card
          ? `<div class="kc-pic one" data-pic style="${css4([264, 52, 1392, 783])}">${pics}</div>`
          : `<div class="kc-full" data-pic>${pics}</div>`,
      (t, $, s, bt) => {
        const a = bt('after', 2.5),
          ln = $('.kc-line'),
          p2 = $('.p2'),
          W = win ? 1920 : o.card ? 1392 : 1920;
        let x, k;
        if (o.half) {
          x = lerp(100, 50, expo(t, a, a + 1.2)) + 14 * Math.sin(Math.max(0, t - a - 1.2) * 0.8) * ease(t, a + 1.2, a + 2.2);
          set(p2, 'clipPath', `inset(0 0 0 ${f2(x, 2)}%)`);
          k = x < 99.5 ? 1 : 0;
        } else if (o.soft) {
          const e = ease(t, a - 0.3, a + 0.5) * (W + 180),
            m = e >= W + 179 ? 'none' : `linear-gradient(90deg,#000 ${f2(e - 180, 1)}px,transparent ${f2(e, 1)}px)`;
          set(p2, 'maskImage', m);
          k = 0;
        } else {
          x = 100 * ease(t, a - 0.2, a + (o.dur ?? (o.card ? 0.5 : 1.1)));
          set(p2, 'clipPath', x >= 100 ? 'none' : `inset(0 ${f2(100 - x, 3)}% 0 0)`);
          k = x > 0 && x < 100 ? 1 : 0;
        }
        vis(p2, t >= a - 0.35);
        vis(ln, k > 0 && t >= a - 0.25);
        if (k) set(ln, 'left', f2(x, 2) + '%');
        if (win) {
          const kf = ease(t, s.from - 0.35, s.from - 0.05);
          set($('.kc-foot'), 'opacity', f2(kf, 3));
          set($('.kc-shelf'), 'opacity', f2(kf, 3));
          F.words($('.l1'), t, bt('before', 0.1));
          F.words($('.l2'), t, a + 0.4);
          if (o.caption) F.words($('.cc'), t, bt('caption', 0.8));
          aim($('.kc-zoom'), look(t, o.zoom, s.from));
        } else {
          const sc = `scale(${f2(1 + 0.0035 * clamp(t - s.from, 0, 12), 5)})`;
          set($('.p1'), 'transform', sc);
        }
        return all(play($('.p1'), t, o.before, s.from), t >= a - 0.35 ? play(p2, t, o.after, o.sync ? s.from : a - 0.3) : null);
      },
      { ground: win || !!o.card, mood: CALM },
    );
    F.sfx('whoosh', r.b('after', 2.5));
    return r;
  };

  // ── do and don't ─────────────────────────────────────────────────────────────────────────────────────────────────────
  // two halves 840 px wide, 40 px apart, a hairline between; or one 1160 px place where the second wipes softly over the first
  const DD = {
    x: [100, 980],
    w: 840,
    ti: [44, 0],
    te: [0, 44],
    top: 214,
    wx: 380,
    ww: 1160,
    wt: 152,
    soft: 180,
    wd: 0.8,
    NW: 1680,
    NH: 1000,
    WNH: 926,
    CW: 420,
    CL: 435.75,
  };
  /** The agent's window inside a half: the prompt as a bubble, the page in its pane; laid out once at 1680 px. */
  const agentHTML = (a, n) =>
    window.CX.window({
      title: a.title || a.project || 'Project',
      chats: a.chats || [a.title || a.project || 'Project'],
      on: 0,
      tabs: [a.tab || a.title || 'Preview'],
      url: a.url || 'index.html',
      ph: a.placeholder || 'Work with Codex',
      msgs: Array.from({ length: n }, () => '<p class="u"></p>').join(''),
    });
  function seatAgent(pic, w, nh, a) {
    const cx = pic.querySelector('.cx'),
      k = w / DD.NW;
    if (!cx || cx._seat) return;
    cx._seat = 1;
    Object.assign(cx.style, {
      position: 'absolute',
      left: 0,
      top: 0,
      width: DD.NW + 'px',
      height: nh + 'px',
      transformOrigin: '0 0',
      transform: `scale(${f2(k, 5)})`,
    });
    cx.querySelector('.cx-chat').style.width = DD.CW + 'px';
    cx.querySelector('.cx-web').style.left = DD.CL + DD.CW + 1.5 + 'px';
    for (const u of cx.querySelectorAll('.cx-chat > .u'))
      Object.assign(u.style, { fontSize: '30px', lineHeight: '1.3', maxWidth: '88%' });
    const v = cx.querySelector('.cx-view');
    v.classList.add('kc-pane');
    if (a.under) {
      v.insertAdjacentHTML('afterbegin', '<img class="under" alt="">');
      v._u = v.firstElementChild;
    }
  }
  /** o: { dont, do: { media | agent: { media, under, title, url } | prompt | code (title: its file) | html, label, prompt (at, end) or prompts: [{ at, text, end }], strip: false, h, draw }, at: { dont, do },
          wipe, top }
      Each half is a whole picture, never a crop and never dimmed. With a prompt beside a picture or an agent, the prompt is typed into a glass
      strip under it. wipe: both take the same place, the second wiping over the first with a soft edge. */
  K.dodont = (id, o) => {
    const wp = !!o.wipe,
      W = wp ? DD.ww : DD.w,
      H = {},
      top = o.top ?? (wp ? DD.wt : DD.top),
      t0 = at(o.from);
    // what is typed in each half, and when: one line, or several one after the other
    const SAID = {};
    for (const [c, h] of [
      ['dont', o.dont],
      ['do', o.do],
    ]) {
      const a0 = (o.at && o.at[c] != null ? at(o.at[c]) : t0 + (c === 'do' ? 2.5 : 0)) + 0.35,
        W = h.prompts || (h.prompt ?? h.code) != null ? h.prompts || [{ text: h.prompt ?? h.code, at: h.at, end: h.end }] : [];
      SAID[c] = W.map((w) => ({ text: String(w.text), a: w.at != null ? at(w.at) : a0 })).map((w, i) => ({
        ...w,
        b: W[i].end != null ? at(W[i].end) : w.a + w.text.length / 17,
      }));
      // code has its first lines already there and is done before the other half comes
      if (h.code != null && h.end == null)
        SAID[c][0].b = Math.min(
          SAID[c][0].b,
          c === 'do' ? SAID[c][0].a + 3 : Math.max(a0 + 1, (o.at && o.at.do != null ? at(o.at.do) : t0 + 2.5) - 0.3),
        );
      if (h.code == null) SAID[c].forEach((w) => K.keySounds(w.text, w.a, w.b, true));
    }
    const half = (c, h, j) => {
      const x = wp ? DD.wx : DD.x[j],
        ti = wp ? 0 : DD.ti[j],
        te = wp ? 0 : DD.te[j],
        words = SAID[c].length,
        alone = !h.media && !h.agent && !h.html;
      H[c] = h.h || alone ? ((h.h || 446) * W) / 792 : h.agent ? (W * (wp ? DD.WNH : DD.NH)) / DD.NW : (W * 9) / 16;
      const inner = h.agent
        ? agentHTML(h.agent, SAID[c].length)
        : h.html
          ? `<div class="sc" style="width:792px;height:${f2((H[c] * 792) / W, 1)}px;transform:scale(${f2(W / 792, 5)})">${h.html}</div>`
          : alone
            ? `<div class="sc" style="width:792px;height:446px;transform:scale(${f2(W / 792, 5)})">${L.window({ x: 0, y: 0, w: 792, h: 446, title: h.title || (h.code != null ? 'code' : 'prompt'), inner: `<pre class="kc-said${h.code == null ? ' big' : ''}"></pre>` })}</div>`
            : `<div class="kc-fb">${AB}</div>`;
      return `<div class="kc-half ${c}"><p class="tag" style="left:${x + ti}px;top:${top - 48}px">:: ${esc((o.labels || {})[c] || (c === 'do' ? 'do' : 'don’t'))} ::</p>
        <div class="pic${h.agent ? ' ag' : ''}${alone ? ' win' : ''}" data-pic${h.agent ? ' data-skip' : ''} style="${css4([x, top, W, H[c]])}">${inner}<i class="rim"></i></div>
        <div class="below" style="left:${x}px;top:${f2(top + H[c] + 16, 1)}px;width:${W}px;padding:0 ${te}px 0 ${ti}px">${!alone && words && h.strip !== false ? `<div class="tglass strip" style="margin:0 ${-te}px 0 ${-ti}px;padding-left:${24 + ti}px;padding-right:${24 + te}px"><p></p></div>` : ''}${h.label || h.caption ? `<p class="cap">${plain(h.label || h.caption)}</p>` : ''}</div></div>`;
    };
    const r = scene(
      id,
      o,
      half('dont', o.dont, 0) + half('do', o.do, 1) + (wp ? '' : '<i class="kc-hair"></i>'),
      (t, $, s, b) => {
        const aD = b.v('dont', 0),
          aO = b('do', 2.5) - (wp ? 0.3 : 0),
          w1 = aO + DD.wd,
          ps = [];
        const hair = $('.kc-hair');
        if (hair) (vis(hair, t >= aD), set(hair, 'transform', `scaleY(${f2(expo(t, aD, aD + 0.5), 4)})`));
        [
          ['dont', o.dont, aD],
          ['do', o.do, aO],
        ].forEach(([c, h, a], j) => {
          const el = $('.kc-half.' + c),
            on = t >= a - 1e-6 && !(wp && !j && t >= w1);
          vis(el, on);
          if (!on) return;
          const pic = el.querySelector('.pic');
          if (wp && j) {
            const e = ease(t, aO, w1) * (W + DD.soft),
              m = t >= w1 ? 'none' : `linear-gradient(90deg,#000 ${f2(e - DD.soft, 1)}px,transparent ${f2(e, 1)}px)`;
            set(el, 'opacity', '1');
            set(pic, 'maskImage', m);
            set(el, 'transformOrigin', `960px ${f2(top + H[c] / 2, 1)}px`);
            move(el, t > w1 ? `scale(${f2(1 - 0.003 * Math.min(12, t - w1), 5)})` : 'none');
          } else {
            const ki = clamp((t - a) / 0.5);
            set(el, 'opacity', f2(1 - (1 - ki) ** 2, 3));
            move(el, `translateY(${f2((1 - ki) ** 3 * 20, 1)}px)`);
          }
          if (wp) {
            const kf = j ? ease(t, aO + 0.36, w1) : 1 - ease(t, aO, aO + 0.36);
            for (const x of el.querySelectorAll('.tag,.below')) {
              set(x, 'opacity', f2(kf, 3));
              set(x, 'transform', `translateY(${f2((j ? 1 - kf : kf - 1) * 6, 1)}px)`);
            }
          }
          const said = SAID[c],
            n = Math.max(0, said.filter((w) => t >= w.a - 0.3).length - 1),
            w = said[n];
          if (h.agent) {
            seatAgent(pic, W, wp ? DD.WNH : DD.NH, h.agent);
            const v = pic.querySelector('.kc-pane');
            pic.querySelectorAll('.cx-chat > .u').forEach((u, i) => {
              set(u, 'display', t >= said[i].a && i > n - 2 ? '' : 'none'); // the chat keeps the last two
              if (t >= said[i].a) L.typeWords(u, said[i].text, t, said[i].a, said[i].b);
            });
            if (v._u) ps.push(F.frame(v._u, h.agent.under, 0));
            ps.push(play(v, t, h.agent.media, a));
            if (window.CX.spin) window.CX.spin(pic, t);
          } else if (h.media) {
            set(pic.querySelector('.kc-fb'), 'transform', `scale(${f2(1 + 0.002 * clamp(t - a, 0, 10), 5)})`);
            ps.push(play(pic, t, h.media, a));
          } else if (!h.html) L.typeFx(pic.querySelector('.kc-said'), t, { text: w.text, words: [w.a, w.b] });
          if (h.draw) ps.push(h.draw(t, pic, $, a));
          const st = el.querySelector('.strip');
          if (st) {
            const k = ease(t, said[0].a - 0.3, said[0].a);
            vis(st, t >= said[0].a - 0.3);
            set(st, 'opacity', f2(k, 3));
            set(st, 'transform', `translateY(${f2((1 - k) * 8, 1)}px)`);
            L.typeFx(st.firstElementChild, t, {
              text: `“${w.text}”`,
              words: [w.a, w.b],
              by: said[n + 1] ? said[n + 1].a - 0.31 : undefined,
            });
          }
          const cp = el.querySelector('.cap');
          if (cp) ((cp._pin = a), L.tick(cp, t, a + 0.3));
        });
        return all(ps);
      },
      { mood: CALM },
    );
    return r;
  };

  // ── real sites ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const SITE = {
    full: { x: 122, y: 43, w: 1676, h: 994 },
    low: { x: 280, y: 50, w: 1360, h: 817 },
    post: { x: 111.5, y: 201, w: 1113, h: 678 },
  };
  const PTR =
    '<svg class="kc-ptr" viewBox="0 0 34 48" aria-hidden="true"><path d="M3 2L3 37L11.500 29L17.500 43L22.800 40.800L16.900 27L28 27Z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>';
  const tall = (key) => {
    const m = F.MEDIA[key];
    return m && m.still && m.h / m.w > 0.62 ? m.h / m.w : 0;
  };
  /** o: { sites: [{ at, media, url, from, rate, ptr: [[phrase, x, y, click?], …] }], post: { at, until, media | html } }
      One window for every site; each page comes up over the last in 0.3 s and its address types in. A tall capture scrolls 60 px a second.
      The pointer's places are px of the page. A post stands beside the site it names: the window makes room, then takes it back. A label
      (o.chips) moves the window up, so it is never over the page, unless the person is on screen. */
  K.site = (id, o) => {
    const S = (o.sites || [{ at: o.from, media: o.media, url: o.url }]).map((x) => ({ ...x, t: at(x.at ?? o.from) })),
      t0 = at(o.from),
      cam = o.cam && o.cam !== false,
      P = o.post && { a: at(o.post.at), z: o.post.until != null ? at(o.post.until) : Infinity };
    S.forEach((x, i) => i && F.sfx('tick', x.t));
    const post = P ? `<div class="kc-post tglass">${o.post.html || '<img alt="">'}</div>` : '';
    const res = scene(
      id,
      o,
      L.window({
        url: S[0].url || (S.some((x) => x.url) ? ' ' : undefined),
        ...SITE.full,
        cls: 'kc-site',
        inner: `<div class="kc-fb m">${AB}</div>${PTR}`,
      }) + post,
      (t, $, s) => {
        const w = $('.kc-site');
        let g = SITE.full;
        const to = (r, k) => (g = Object.fromEntries(Object.keys(g).map((q) => [q, lerp(g[q], r[q], k)])));
        if (P) to(SITE.post, ease(t, P.a, P.a + 1.2) * (1 - ease(t, P.z + 0.3, P.z + 1.35)));
        if (!cam) {
          // labels that follow each other keep the window up; it goes back down when the last one leaves
          const up = [];
          (res ? res.labels : []).forEach((c) => {
            const l = up[up.length - 1];
            if (l && c.a - l[1] < 1.2) l[1] = c.z;
            else up.push([c.a, c.z]);
          });
          to(SITE.low, Math.max(0, ...up.map(([a, z]) => ease(t, a - 0.8, a) * (1 - ease(t, z + 0.35, z + 1.15)))));
        }
        box(w, [g.x, g.y, g.w, g.h]);
        let i = 0;
        S.forEach((x, j) => t >= x.t && (i = j));
        const u = S[i].url || '',
          pill = w.querySelector('.twin-pill'),
          txt = i ? u.slice(0, Math.max(1, Math.ceil(u.length * clamp((t - S[i].t) / 0.35)))) : u,
          D = L.pageDip(
            t,
            S.slice(1).map((x) => x.t),
          );
        if (pill) {
          if (pill.textContent !== txt) pill.textContent = txt;
          L.textFade(pill, D.tk);
        }
        const [a, b] = w.querySelectorAll('.kc-fb img'),
          H = w.clientHeight - TB,
          put = (img, x) => {
            const r = tall(x.media),
              q = Math.max(0, t - Math.max(t0, x.t));
            img.classList.toggle('tall', !!r);
            set(
              img,
              'transform',
              r
                ? `translateY(${f2(-Math.min(r * w.clientWidth - H, 60 * Math.max(0, q - 0.8)), 2)}px)`
                : (F.MEDIA[x.media] || {}).n
                  ? ''
                  : `scale(${f2(1 + 0.006 * q, 5)})`,
            );
            return F.frame(img, x.media, (x.from || 0) + Math.max(0, t - x.t) * (x.rate ?? 1));
          };
        const ps = [put(b, S[D.i])];
        set(b, 'opacity', f2(D.k, 4));
        vis(a, D.k < 1 && D.u >= 0);
        if (D.k < 1 && D.u >= 0) ps.push(put(a, S[D.u]));
        const ptr = w.querySelector('.kc-ptr');
        if (S[i].ptr)
          L.pointer(
            ptr,
            t,
            S[i].ptr.map((p) => [p[0], (p[1] / 1920) * g.w, TB + (p[2] / 1080) * (g.h - TB), p[3]]),
          );
        else vis(ptr, false);
        if (P) {
          const e = $('.kc-post'),
            pa = P.a + 1,
            on = t >= pa && t < P.z + 0.4;
          vis(e, on);
          if (on) {
            const ki = expo(t, pa, pa + 0.7),
              ko = ease(t, P.z, P.z + 0.35);
            set(e, 'opacity', f2(Math.min(1, ki * 1.3) * (1 - ko), 3));
            move(e, `translateX(${f2((1 - ki) * 40 + ko * 30, 1)}px) scale(${f2(1 + 0.003 * (t - pa), 4)})`);
            if (o.post.media) ps.push(F.frame(e.firstElementChild, o.post.media, 0));
          }
        }
        return all(ps);
      },
      { mood: CALM },
    );
    return res;
  };

  // ── a wall of examples ───────────────────────────────────────────────────────────────────────────────────────────────
  /** o: { tiles: [{ media, url, big, from }], posts: [media keys], stops: [[phrase, tile number | 'all' | 'tiles' | 'posts', { fill }], …],
          pick: [[phrase, tile number], …], soft: [[phrase, until, 'far'?], …] }
      Every example is a window on one slab, tilted a few degrees; the camera flies from one to the next (0.6 to 1.2 s, dipping back on the
      way) and keeps drifting. Windows arrive across the wall, posts by a scan. soft: the wall goes out of focus behind a card or a name. */
  K.wall = (id, o) => {
    const G = 56,
      W1 = 1760,
      LM = 2 * W1 + G,
      TW = (LM - 2 * G) / 3,
      h = (w, k = 1) => ((w * 9) / 16) * k + TB;
    const big = o.tiles.filter((x) => x.big).slice(0, 2),
      top = big.length ? h(W1) + G : 0;
    let n = 0;
    const T = o.tiles.map((x) => {
      const b = big.indexOf(x);
      if (b >= 0) return { ...x, x: b * (W1 + G), y: 0, w: W1, h: h(W1) };
      const i = n++;
      return { ...x, x: (i % 3) * (TW + G), y: top + Math.floor(i / 3) * (h(TW, 0.86) + G), w: TW, h: h(TW, 0.86) };
    });
    const LH = Math.max(...T.map((x) => x.y + x.h)),
      PN = o.posts || [],
      cols = Math.min(4, Math.ceil(PN.length / 2)),
      PW = 560;
    const ys = [0, 110, 40, 150].slice(0, cols);
    const Q = PN.map((k, i) => {
      const c = i % cols,
        m = F.MEDIA[k] || { w: 16, h: 18 },
        ph = (PW * m.h) / m.w,
        r = { k, x: LM + G + c * (PW + 36), y: ys[c], w: PW, h: ph };
      ys[c] += ph + 36;
      return r;
    });
    const ext = (R) => {
      const x = Math.min(...R.map((r) => r.x)),
        y = Math.min(...R.map((r) => r.y));
      return { x, y, w: Math.max(...R.map((r) => r.x + r.w)) - x, h: Math.max(...R.map((r) => r.y + r.h)) - y };
    };
    const ALL = ext([...T, ...Q]),
      t0 = at(o.from),
      of = (v) => (v === 'all' ? ALL : v === 'posts' ? ext(Q) : v === 'tiles' ? ext(T) : T[v]);
    const ST = [[o.from, 'tiles', { fill: 0.82 }]].concat(o.stops || []).map(([p, v, q = {}], i) => {
      const r = of(v),
        one = typeof v === 'number',
        a = i ? at(p) - 0.25 : -Infinity;
      return {
        a,
        r,
        cx: r.x + r.w / 2,
        cy: r.y + r.h / 2,
        z: Math.min(((q.fill ?? (one ? 0.78 : 0.86)) * 1920) / r.w, ((q.fill ?? 0.86) * 1.06 * 1080) / r.h),
        dz: one ? 0.006 : 0.009,
      };
    });
    ST.forEach((s, i) => i && F.sfx('whoosh', s.a));
    const SOFT = (o.soft || []).map(([a, z, far]) => [at(a), z != null ? at(z) : Infinity, far]);
    const PK = (o.pick || []).map(([p, i]) => [at(p), i]);
    return scene(
      id,
      o,
      `<div class="kc-wall"><div class="plane"><div class="slabs" data-lens data-skip><i class="slab" style="left:${ALL.x - 130}px;top:${ALL.y - 130}px;width:${f2(ALL.w + 260, 1)}px;height:${f2(ALL.h + 260, 1)}px"></i>
        ${T.map((x, i) => L.window({ cls: 'w' + i, url: x.url, x: x.x, y: x.y, w: x.w, h: x.h, inner: '<img class="pg" alt="">' })).join('')}
        ${Q.map((q, i) => `<div class="post po${i}" style="${css4([q.x, q.y, q.w, q.h])}"><img alt=""></div>`).join('')}</div></div><i class="dof a"></i><i class="dof b"></i></div>`,
      (t, $) => {
        let P = null;
        ST.forEach((s) => {
          if (P && t < s.a) return;
          const u = Math.max(0, t - (s.a === -Infinity ? t0 : s.a + 0.9)),
            q = { cx: s.cx, cy: s.cy, z: s.z * (1 + s.dz * u), r: s.r };
          if (!P) return (P = { ...q, z: q.z * (0.9 + 0.1 * expo(t, t0, t0 + 1.4)) });
          const d = Math.hypot(q.cx - P.cx, q.cy - P.cy) * Math.min(P.z, q.z),
            e = mj(t, s.a, s.a + clamp(0.5 + d / 2600, 0.6, 1.3)),
            lr = (a, b) => lerp(a, b, e);
          P = {
            cx: lr(P.cx, q.cx),
            cy: lr(P.cy, q.cy),
            z: Math.exp(lr(Math.log(P.z), Math.log(q.z))) * (1 - Math.min(0.16, d / 9000) * Math.sin(Math.PI * e)),
            r: e < 0.5 ? P.r : q.r,
          };
        });
        move($('.slabs'), `translate(${f2(960 - P.cx * P.z, 2)}px,${f2(540 - P.cy * P.z, 2)}px) scale(${f2(P.z, 5)})`);
        const sub = { x: 960 + (P.r.x - P.cx) * P.z, y: 540 + (P.r.y - P.cy) * P.z, w: P.r.w * P.z, h: P.r.h * P.z };
        L.lens($('.plane'), t, {
          fx: $('.kc-wall'),
          z: 20,
          blur: 10,
          beats: [L.lens.beat(t0 - 3, Infinity, () => sub, { ry: 10, rx: 4, push: 1, land: (c) => c })],
        });
        [0, 1].forEach((far) => {
          const k = Math.max(
              0,
              ...SOFT.filter((x) => !!x[2] === !!far).map((x) => ease(t, x[0], x[0] + 0.8) * (1 - ease(t, x[1], x[1] + 0.9))),
            ),
            e = $(far ? '.dof.b' : '.dof.a');
          set(e, 'display', k > 0.002 ? 'block' : 'none');
          set(e, 'opacity', f2(k, 3));
        });
        const seen = (r) => {
          const x = 960 + (r.x - P.cx) * P.z,
            y = 540 + (r.y - P.cy) * P.z;
          return x < 2200 && x + r.w * P.z > -280 && y < 1240 && y + r.h * P.z > -160;
        };
        const pk = PK.filter((p) => t >= p[0] && t < p[0] + 4).pop(),
          ps = [];
        T.forEach((x, i) => {
          const w = $('.w' + i),
            a = t0 - 0.3 + (0.3 * (x.x + x.w / 2)) / ALL.w,
            k = expo(t, a, a + 0.6),
            me = pk && pk[1] === i,
            dim = pk && !me ? 1 - 0.5 * ease(t, pk[0] + 0.05, pk[0] + 0.4) * (1 - ease(t, pk[0] + 3.5, pk[0] + 4)) : 1;
          move(w, k < 0.9999 ? `scale(${f2(0.92 + 0.08 * k, 4)})` : '');
          set(w, 'opacity', f2(Math.min(1, k * 1.25) * dim, 3));
          if (!seen(x)) return;
          ps.push(F.frame(w.querySelector('.pg'), x.media, (x.from || 0) + t - t0, { pingpong: true }));
          if (me || w._lit) {
            w._lit = 1;
            ps.push(
              L.scanReveal(w.querySelector('.twin-body'), t, {
                pick: me ? pk[0] : null,
                lit: me ? ease(t, pk[0], pk[0] + 0.35) * (1 - ease(t, pk[0] + 3.5, pk[0] + 4)) : 0,
              }),
            );
          }
        });
        const pa = o.at && o.at.posts != null ? at(o.at.posts) : t0 - 2;
        Q.forEach((q, i) => {
          const e = $('.po' + i);
          if (!seen(q)) return;
          ps.push(F.frame(e.firstElementChild, q.k, 0), L.scanReveal(e, t, { at: pa + i * 0.085, seed: 11 + 7 * i }));
        });
        return all(ps);
      },
      { mood: CALM },
    );
  };

  // ── marks and measures on the page ───────────────────────────────────────────────────────────────────────────────────
  const pinHTML = (c, big, words, font) => {
    const [a, ...r] = String(words || '').split(' · ');
    return `<div class="kc-pin ${c}"><i class="pl"></i><i class="pd"></i><div class="pc tglass">${big ? `<span class="v${font ? ' ' + font : ''}">${num(esc(big))}</span> ` : ''}${a ? `<b>${big ? '· ' : ''}${esc(a)}</b>` : ''}${r.length ? ` · ${esc(r.join(' · '))}` : ''}</div></div>`;
  };
  /** A glass chip with a hairline and a dot on the thing it names. (tx, ty): the thing; (x, y): the chip's top left. All in stage px. */
  function pin(el, t, a, z, x, y, tx, ty) {
    const on = t >= a - 1e-6 && t < z + 0.3;
    vis(el, on);
    if (!on) return;
    const [pl, pd, pc] = el.children,
      q = 1 - ease(t, z, z + 0.3),
      ax = clamp(tx, x, x + pc.offsetWidth),
      ay = clamp(ty, y, y + pc.offsetHeight),
      k2 = ease(t, a + 0.18, a + 0.55);
    for (const e of [pl, pd]) (set(e, 'left', f2(tx, 1) + 'px'), set(e, 'top', f2(ty, 1) + 'px'), set(e, 'opacity', f2(q, 3)));
    set(pd, 'transform', `scale(${f2(expo(t, a, a + 0.35), 3)})`);
    set(pl, 'width', f2(Math.hypot(ax - tx, ay - ty), 1) + 'px');
    set(pl, 'transform', `rotate(${f2(Math.atan2(ay - ty, ax - tx), 4)}rad) scaleX(${f2(ease(t, a + 0.05, a + 0.4), 4)})`);
    set(pc, 'left', f2(x, 1) + 'px');
    set(pc, 'top', f2(y, 1) + 'px');
    set(pc, 'opacity', f2(k2 * q, 3));
    move(pc, `translateY(${f2((1 - k2) * 10, 2)}px)`);
    pc._pin = a;
    L.tick(pc, t, a + 0.3);
  }
  /** o: { media, url (in the window; leave out for the whole frame), zoom: [[phrase, [x, y, w, h] | null], …], prompts: [{ at, text, n, to }],
          pins: [[phrase, [x, y] of the thing, [x, y] of the label, 'Geist', 'one family', until?, 'mono'?], …],
          (without a big word: ['', 'accent · details'] sets the first part in the accent colour)
          gaps: [[phrase, [x, y, length], 'spacing between sections', until?, 'across'?], …],
          angles: [[phrase, [x, y], 45, until?], …], rings: [[phrase, [x, y, w, h], until?], …] }   everything in px of the page */
  K.marks = (id, o) => {
    const win = o.url != null,
      g = SEATS[seat(o)],
      b = BARS[seat(o)],
      times = (m, i) => [at(m[0]), m[i] != null ? at(m[i]) : Infinity],
      PN = (o.pins || []).map((p) => ({ p, t: times(p, 5) })),
      GP = (o.gaps || []).map((p) => ({ p, t: times(p, 3) })),
      AN = (o.angles || []).map((p) => ({ p, t: times(p, 3) })),
      RG = (o.rings || []).map((p) => ({ p, t: times(p, 2) })),
      B = win && (o.prompts || o.caps) ? bar(b, o.prompts, o.caps) : null;
    [...PN, ...GP, ...AN, ...RG].forEach((m) => F.sfx('tick', m.t[0]));
    const over = `${GP.map((m, i) => `<div class="kc-gap gp${i}${m.p[4] ? ' ac' : ''}"><i class="t"></i><i class="v"></i><i class="b"></i><span>${num(esc(m.p[2]))}</span></div>`).join('')}${AN.map((m, i) => `<div class="kc-ang an${i}"><svg viewBox="0 0 220 160"><path class="h" d="M10 150H210"/><path class="d"/><path class="arc"/></svg><span>${L.tickHTML(String(m.p[2]), '°')}</span></div>`).join('')}${RG.map((m, i) => `<i class="kc-ring rn${i}"></i>`).join('')}${PN.map((m, i) => pinHTML('pn' + i, m.p[3], m.p[4], m.p[6])).join('')}`;
    const media = `<div class="kc-fb mz">${AB}</div>`;
    return scene(
      id,
      o,
      win
        ? pageHTML(g, { url: o.url, page: media, dock: B ? B.html : ' ', b }) + `<div class="kc-over">${over}</div>`
        : `<div class="kc-full" data-pic><div class="kc-zoom">${media}</div></div><div class="kc-over">${over}</div>`,
      (t, $, s) => {
        const v = look(t, o.zoom, s.from),
          k = win ? g.w / 1920 : 1,
          map = win ? (x, y) => onStage(g, v, x, y) : (x, y) => [(x - v.cx) * v.s + 960, (y - v.cy) * v.s + 540];
        aim($('.kc-zoom'), v);
        PN.forEach((m, i) => {
          const T = map(...m.p[1]),
            Q = map(...m.p[2]);
          pin($('.pn' + i), t, m.t[0], m.t[1], Q[0], Q[1], T[0], T[1]);
        });
        GP.forEach((m, i) => {
          const e = $('.gp' + i),
            [a, z] = m.t,
            q = ease(t, a, a + 0.5) * (1 - ease(t, z, z + 0.3)),
            [x, y] = map(m.p[1][0], m.p[1][1]),
            len = m.p[1][2] * k * v.s;
          vis(e, q > 0.001);
          set(e, 'left', f2(x, 1) + 'px');
          set(e, 'top', f2(y, 1) + 'px');
          set(e, m.p[4] ? 'width' : 'height', f2(len, 1) + 'px');
          set(e, 'opacity', f2(q, 3));
          set(e.children[1], 'transform', `scale${m.p[4] ? 'X' : 'Y'}(${f2(expo(t, a, a + 0.6), 4)})`);
          e._pin = a;
          L.tick(e, t, a + 0.3);
        });
        AN.forEach((m, i) => {
          const e = $('.an' + i),
            [a, z] = m.t,
            q = ease(t, a, a + 0.5) * (1 - ease(t, z, z + 0.3)),
            [x, y] = map(...m.p[1]),
            r = (m.p[2] * Math.PI) / 180,
            d = e.querySelector('.d');
          vis(e, q > 0.001);
          set(e, 'opacity', f2(q, 3));
          set(e, 'left', f2(x - 210, 1) + 'px');
          set(e, 'top', f2(y - 150, 1) + 'px');
          if (!d._d) {
            d._d = 1;
            d.setAttribute('d', `M210 150L${f2(210 - 198 * Math.cos(r), 1)} ${f2(150 - 198 * Math.sin(r), 1)}`);
            e.querySelector('.arc').setAttribute(
              'd',
              `M130 150A80 80 0 0 1 ${f2(210 - 80 * Math.cos(r), 1)} ${f2(150 - 80 * Math.sin(r), 1)}`,
            );
          }
          set(d, 'strokeDashoffset', f2(200 * (1 - expo(t, a, a + 0.6)), 1));
          e._pin = a;
          L.tick(e, t, a + 0.3);
        });
        RG.forEach((m, i) => {
          const e = $('.rn' + i),
            [a, z] = m.t,
            q = ease(t, a, a + 0.45),
            [x, y] = map(m.p[1][0], m.p[1][1]),
            pad = 14 + 30 * (1 - q);
          vis(e, t >= a && t < z + 0.3);
          set(e, 'opacity', f2(q * (1 - ease(t, z, z + 0.3)), 3));
          set(e, 'borderRadius', m.p[1][3] < 130 ? '999px' : '18px');
          box(e, [x - pad, y - pad, m.p[1][2] * k * v.s + 2 * pad, m.p[1][3] * k * v.s + 2 * pad]);
        });
        if (B) B.draw($, t, s.to, map);
        return play($('.mz'), t, o.media, s.from);
      },
      { ground: win, mood: CALM },
    );
  };

  // ── an inspector moving real values ──────────────────────────────────────────────────────────────────────────────────
  /** o: { url, media or page: '<h1 class="h">…</h1>' (live HTML, 1920 × 1080), css, zoom, prompts,
          cards: [{ at, title: 'heading', then: [[phrase, 'tight · big'], …], name: 'Geist', font, names: [[phrase, 'Geist Mono'], …], to: [x, y],
                    rows: [{ k: 'weight', min: 100, max: 900, from: 640, to: [[phrase, 400, seconds], …], dp: 0, unit: '', zero: 0, set: ['.h', 'fontWeight'] },
                           { k: 'case', from: 'as typed', to: [[phrase, 'uppercase']], set: ['.l', 'textTransform', { uppercase: 'uppercase' }] }] }] }
      The page is 1172 px wide at the left; the cards stand beside it, a hairline from each to the thing it measures. Numbers move on
      their words, and with a live page (set) the thing itself moves with them. */
  K.values = (id, o) => {
    const g = SEATS.side,
      b = BARS.side,
      B = o.prompts || o.caps ? bar(b, o.prompts, o.caps) : null,
      CS = o.cards.map((c) => ({
        ...c,
        a: at(c.at ?? o.from),
        then: (c.then || []).map((x) => [at(x[0]), x[1]]),
        names: (c.names || []).map((x) => [at(x[0]), x[1], x[2]]),
        rows: c.rows.map((r) => ({ ...r, to: (r.to || []).map((x) => [at(x[0]), x[1], x[2] ?? 0.9]) })),
      }));
    CS.forEach((c) => (F.sfx('land', c.a), c.rows.forEach((r) => r.to.forEach((x) => F.sfx('tick', x[0])))));
    const sign = (r, v) => {
      const d = r.dp ?? 0,
        s = Math.abs(v).toFixed(d);
      return (v < -(0.5 / 10 ** d) ? '−' : r.zero != null && v > 0.5 / 10 ** d ? '+' : '') + s + (r.unit || '');
    };
    const cards = CS.map(
      (c, i) =>
        `<div class="kc-insp tglass ci${i}"><p class="e">:: ${esc(c.title)} ::</p><p class="f"${c.font ? ` style="font-family:${c.font}"` : ''}>${esc(c.name || '')}</p>${c.rows.map((r, j) => `<div class="row"><span>${esc(r.k)}</span><b class="v${j}"></b></div>${typeof r.from === 'number' ? `<div class="sl t${j}">${r.zero != null ? `<i class="zero" style="left:${f2((100 * (r.zero - r.min)) / (r.max - r.min), 2)}%"></i>` : ''}<i class="fill"></i><i class="knob"></i></div>` : ''}`).join('')}</div><i class="kc-lead ld${i}"></i>`,
    ).join('');
    const last = (L0, t, d) => L0.reduce((v, x) => (t >= x[0] ? x[1] : v), d);
    const r = scene(
      id,
      { ...o, zoom: null },
      (o.css ? `<style>${o.css}</style>` : '') +
        pageHTML(g, {
          url: o.url,
          page: o.page
            ? `${o.media ? `<div class="kc-fb mz">${AB}</div>` : ''}<div class="kc-live">${o.page}</div>`
            : `<div class="kc-fb mz">${AB}</div>`,
          b,
        }) +
        (B ? B.html : '') +
        cards,
      (t, $, s) => {
        const v = look(t, o.zoom, s.from, !!o.page); // live text is never in a slow zoom: its letters would tick
        aim($('.kc-zoom'), v);
        let y = o.top ?? 150;
        CS.forEach((c, i) => {
          const el = $('.ci' + i),
            on = t >= c.a - 1e-6;
          if (!el._h) el._h = el.offsetHeight;
          const cy = c.y ?? y;
          y = cy + el._h + 22;
          set(el, 'top', cy + 'px');
          vis(el, on);
          vis($('.ld' + i), on);
          if (!on) return;
          set(el, 'opacity', f2(ease(t, c.a, c.a + 0.4), 3));
          move(el, `translateY(${f2((1 - expo(t, c.a, c.a + 0.6)) * 16, 2)}px)`);
          const ti = `:: ${last(c.then, t, c.title)} ::`,
            e = el.querySelector('.e'),
            f = el.querySelector('.f'),
            nm = c.names.filter((x) => t >= x[0]).pop();
          if (e.textContent !== ti) e.textContent = ti;
          if (nm && f.textContent !== nm[1]) f.textContent = nm[1];
          set(f, 'fontFamily', nm && nm[2] ? nm[2] : c.font || '');
          c.rows.forEach((r, j) => {
            const out = el.querySelector('.v' + j);
            let x = r.from;
            for (const q of r.to) x = typeof x === 'number' ? lerp(x, q[1], mj(t, q[0], q[0] + q[2])) : t >= q[0] ? q[1] : x;
            const txt = typeof x === 'number' ? sign(r, x) : x;
            if (out.textContent !== txt) out.textContent = txt;
            if (typeof x === 'number') {
              const k = (x - r.min) / (r.max - r.min),
                z = r.zero != null ? (r.zero - r.min) / (r.max - r.min) : 0,
                T = el.querySelector('.t' + j);
              set(T.querySelector('.knob'), 'left', f2(100 * k, 2) + '%');
              set(T.querySelector('.fill'), 'left', f2(100 * Math.min(k, z), 2) + '%');
              set(T.querySelector('.fill'), 'width', f2(100 * Math.abs(k - z), 2) + '%');
            }
            if (r.set && o.page)
              for (const e2 of $('.kc-live').querySelectorAll(r.set[0])) {
                const val = typeof x === 'number' ? f2(x, 4) + (r.css ?? r.unit ?? '') : r.set[2] ? (r.set[2][x] ?? '') : x;
                r.set[1].startsWith('--') ? e2.style.setProperty(r.set[1], val) : set(e2, r.set[1], val);
              }
          });
          // the hairline to the thing: from the card's left edge, gone while that thing is out of the window
          if (c.to) {
            const [px, py] = onStage(g, v, ...c.to),
              ld = $('.ld' + i),
              inside = px > g.x + 20 && px < g.x + g.w - 20 && py > g.y + TB + 10 && py < g.y + TB + (g.w * 9) / 16 - 10,
              x0 = el.offsetLeft,
              y0 = cy + 50;
            set(ld, 'left', x0 + 'px');
            set(ld, 'top', y0 + 'px');
            set(ld, 'width', f2(Math.hypot(px - x0, py - y0), 1) + 'px');
            move(ld, `rotate(${f2(Math.atan2(py - y0, px - x0), 4)}rad) scaleX(${f2(ease(t, c.a + 0.15, c.a + 0.5), 3)})`);
            set(ld, 'opacity', inside ? '1' : '0');
          }
        });
        if (B) B.draw($, t, s.to, (x, y2) => onStage(g, v, x, y2));
        return o.media ? play($('.mz'), t, o.media, s.from) : null;
      },
      { mood: CALM },
    );
    return r;
  };

  // ── the timing instrument, and the same thing at three settings ──────────────────────────────────────────────────────
  const TI = { x: 220, w: 1480, y: 60, h: 515, py: 597, ph: 379, bt: 221, rx: 190, ez: { x: 1032, y: 96, s: 200 } };
  const COL = [0, 1, 2].map((i) => ({ x: 58 + i * 612, y: 190, w: 580, h: TB + 190 }));
  const CHIP = [
    ['opacity', 'op', 240],
    ['rise', 'ri', 270],
    ['blur', 'bl', 240],
    ['each', 'ea', 210],
    ['gap', 'ga', 180],
  ];
  function timing(id, o, only) {
    const lines = [].concat(o.words || ['Reading the page', 'as it arrives']),
      WD = lines.flatMap((l) => l.split(/\s+/)),
      n = WD.length,
      E = { dur: 520, gap: 44, rise: 0.36, blur: 5, ease: [0.2, 0.72, 0.22, 1], easeName: 'ease out', ...o.motion },
      END = Math.max(1000, Math.ceil((E.dur + n * E.gap) / 200) * 200),
      PX = 800 / END,
      RH = Math.min(36, 216 / n),
      ROW = (i) => 153 + RH * i,
      S = TI.ez.s,
      Z = E.ease,
      pe = Z.join() === '0.2,0.72,0.22,1' ? F.SOFT : bez(...Z),
      t0 = at(o.from),
      T3 = o.three && {
        ...o.three,
        t: o.three.at != null ? at(o.three.at) : t0 - 2,
        pk: o.three.pick,
        lit: o.three.pickAt != null ? at(o.three.pickAt) : Infinity,
        nt: o.three.note ? at(o.three.note.at) : Infinity,
      },
      GS = T3 ? T3.items.map((x) => x.gap ?? 0) : [],
      pkI = T3 ? (T3.pk ?? 1) : 1,
      plays = (o.plays || [[o.from, 1]]).map((p) => [at(p[0]), p[1] ?? 1]),
      lit = (o.lit || []).map((x) => [x[1], at(x[0]), x[2] != null ? at(x[2]) : Infinity]),
      gaps = (o.gaps || []).map((x) => [at(x[0]), x[1]]),
      full = (o.full || []).map((x) => [at(x[0]), x[1] != null ? at(x[1]) : Infinity, x[2]]),
      tags = (o.tags || []).map((x) => [at(x[0]), x[1], x[2] != null ? at(x[2]) : Infinity]),
      pIn = o.prompt ? at(o.prompt.at) - 0.6 : Infinity,
      pOut = o.prompt && o.prompt.until != null ? at(o.prompt.until) : Infinity,
      B = o.prompt ? bar({ x: 270, y: 725, w: 1380, h: 132 }, [{ to: [960, 430], ...o.prompt }], [], { until: pOut }) : null;
    if (B) {
      // where the sent prompt lands, the heading plays again
      const r = B.R[0];
      if (r.to) (plays.push([r.e + 1.05, 1]), plays.sort((a, b) => a[0] - b[0]));
    }
    plays.forEach((p) => p[0] < 1e6 && F.sfx('hover', p[0]));
    const val = {
      op: `${L.tickHTML('0')} → ${L.tickHTML('1')}`,
      ri: `${L.tickHTML(String(E.rise).replace(/^0/, ''), ' em')} → 0`,
      bl: `${L.tickHTML(String(E.blur), ' px')} → 0`,
      ea: L.tickHTML(String(E.dur), ' ms'),
      ga: '<s class="g"></s> ms',
    };
    const head = `<h2 class="kt-h">${lines
        .map(
          (l) =>
            `<span>${l
              .split(/\s+/)
              .map((w) => `<i class="w">${esc(w)}</i>`)
              .join(' ')}</span>`,
        )
        .join('')}</h2>`,
      view = () =>
        `<div class="kt-pl">${o.media ? '<img class="kt-bg" alt="">' : '<i class="kt-bg"></i>'}${o.over ? `<p class="kt-o">:: ${esc(o.over)} ::</p>` : ''}${head}${o.under ? `<p class="kt-u">${esc(o.under)}</p>` : ''}</div>`,
      url = o.url,
      P1 = [Z[0] * S, S - Z[1] * S],
      P2 = [Z[2] * S, S - Z[3] * S],
      curve = (s, h = s) => `M0 ${h}C${f2(Z[0] * s)} ${f2(h - Z[1] * h)} ${f2(Z[2] * s)} ${f2(h - Z[3] * h)} ${s} 0`;
    const panel = `<div class="kt-pan tglass dots" data-ui><div class="hd">${CHIP.map(([k, c, w]) => `<span class="c ${c}" style="width:${w}px">${k}<b>${val[c]}</b></span>`).join('')}</div><p class="ro"><span>0</span> ms</p>
      ${Array.from({ length: 6 }, (_, i) => `<p class="rl" style="left:${TI.rx + i * 160}px">${(END / 5) * i}</p>`).join('')}
      <svg class="sv" width="${TI.w}" height="${TI.ph}"><g stroke="#ffffff2e" stroke-width="1.500">${Array.from({ length: 21 }, (_, j) => `<line x1="${TI.rx + j * 40}" y1="118" x2="${TI.rx + j * 40}" y2="${j % 2 ? 124 : 129}"/>`).join('')}</g><line x1="${TI.rx}" y1="129" x2="${TI.rx + 800}" y2="129" stroke="#ffffff1a"/><polyline class="st" fill="none" stroke="var(--accent-2)" stroke-width="1.600" stroke-dasharray="3 5" stroke-linecap="round" opacity=".75"/></svg>
      ${WD.map((w, i) => `<p class="nm n${i}" style="top:${f2(ROW(i) - 17, 1)}px">${esc(w)}</p><i class="tr t${i}" style="top:${f2(ROW(i) - 10, 1)}px;width:${f2(E.dur * PX, 1)}px"><i></i></i><i class="kf a${i}" style="top:${f2(ROW(i), 1)}px"></i><i class="kf b${i}" style="top:${f2(ROW(i), 1)}px"></i>`).join('')}<i class="ph"></i>
      <svg class="sv" style="left:${TI.ez.x}px;top:${TI.ez.y}px" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="#ffffff05" stroke="#ffffff24"/><g stroke="#ffffff10">${[50, 100, 150].map((q) => `<line x1="${q}" y1="0" x2="${q}" y2="${S}"/><line x1="0" y1="${q}" x2="${S}" y2="${q}"/>`).join('')}</g>
        <line x1="0" y1="${S}" x2="${P1[0]}" y2="${P1[1]}" stroke="#ffffff66" stroke-width="1.200"/><line x1="${S}" y1="0" x2="${P2[0]}" y2="${P2[1]}" stroke="#ffffff66" stroke-width="1.200"/><path d="${curve(S)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>
        ${[P1, P2].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="5.500" fill="#0b0e18" stroke="var(--accent-2)" stroke-width="2"/>`).join('')}<circle class="lr" r="12" fill="none" stroke="#fafaf9" stroke-width="1.500" opacity="0"/>${WD.map(() => '<circle class="dt" r="6" fill="#fafaf9" opacity="0"/>').join('')}</svg>
      <p class="ee">:: ease ::</p><p class="en">${esc(E.easeName)}</p><p class="el">cubic-bezier(${Z.map((x) => String(x).replace(/^0\./, '.')).join(', ')})</p></div>`;
    const MP = 548 / 1500,
      tri = T3
        ? `${T3.items.map((x, c) => (c === pkI && !x.media && !only ? '' : L.window({ url, ...COL[c], ...(x.media ? { h: TB + 326.25 } : {}), cls: 'kt-w kt-s' + c, inner: x.media ? `<div class="kc-fb">${AB}</div>` : view() }))).join('')}<i class="kt-glow" style="${css4([COL[pkI].x, COL[pkI].y, COL[pkI].w, T3.items[pkI].media ? TB + 326.25 : COL[pkI].h])}"></i>
        ${T3.items.map((x, c) => `${x.media ? '' : `<div class="kt-mc m${c}" style="left:${COL[c].x}px">${WD.map((_, i) => `<i class="tr" style="top:${i * Math.min(22, 132 / n)}px;width:${f2(E.dur * MP, 1)}px"><i></i></i>`).join('')}<i class="ph"></i></div>`}<div class="kt-lb l${c}${x.media ? ' up' : ''}" style="left:${COL[c].x}px"><p class="bg">${num(esc(x.big))}</p><p class="sb">${num(esc(x.small || ''))}</p></div>`).join('')}
        ${T3.note ? `<div class="kt-bo tglass"><svg width="92" height="57"><line x1="0" y1="0" x2="92" y2="0" stroke="#ffffff22" stroke-dasharray="2 4"/><path class="bx" d="M0 57C31 -32 59 0 92 0" fill="none" stroke="#ffffff55" stroke-width="2" stroke-dasharray="4 5"/><path d="${curve(92, 57)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/></svg><p class="b1">${esc(T3.note.text)}${T3.note.key ? ` <em>${esc(T3.note.key)}</em>` : ''}</p><p class="b2">${esc(T3.note.small || '')}</p></div>` : ''}`
        : '';
    const draw = (t, $, s) => {
      const plane = $('.kt-plane'),
        ps = [];
      // the page's clock: each play runs from nothing at its speed; before it the last one runs back in 0.3 s
      let pi = -1;
      plays.forEach((p, j) => t >= p[0] - 0.3 && (pi = j));
      const run = (j, x) => clamp((x - plays[j][0]) * plays[j][1] * 1000, 0, T3 ? 1500 : END);
      let P = pi < 0 ? (o.start === 'empty' ? 0 : END) : run(pi, t);
      if (pi >= 0 && t < plays[pi][0])
        P =
          (pi ? run(pi - 1, plays[pi][0] - 0.3) : o.start === 'empty' ? 0 : END) *
          (1 - ease(t, plays[pi][0] - 0.3, plays[pi][0]));
      let gap = E.gap;
      for (const [a, v] of gaps) gap = lerp(gap, v, ease(t, a, a + 0.45));
      const words = (h, G) => {
        const ws = h._w || (h._w = [...h.querySelectorAll('.w')]);
        ws.forEach((w, i) => {
          const k = pe(clamp((P - Math.min(i, 10) * G) / E.dur)),
            b = (1 - k) * E.blur * 2;
          set(w, 'opacity', f2(k, 4));
          move(w, k < 1 ? `translateY(${f2((1 - k) * E.rise, 4)}em)` : '');
          set(w, 'filter', b > 0.02 ? `blur(${f2(b, 2)}px)` : '');
        });
      };
      const bars = (tr, G, x0, px) =>
        tr.forEach((e, i) => {
          const s0 = Math.min(i, 10) * G;
          set(e, 'left', f2(x0 + s0 * px, 2) + 'px');
          set(e.firstChild, 'width', f2(clamp((P - s0) / E.dur) * E.dur * px, 2) + 'px');
        });
      L.lens.flat(plane);
      const m = T3 && !only ? ease(t, T3.t, T3.t + 0.8) : 0,
        wm = $('.kt-m'),
        down = 110 * ease(t, pIn, pIn + 0.7) * (1 - ease(t, pOut, pOut + 0.6));
      if (wm) {
        const q = mix([TI.x, TI.y + down, TI.w, TI.h], Object.values(COL[pkI]), m);
        box(wm, q);
        move(
          wm.querySelector('.kt-pl'),
          `translate(${f2(-lerp(0, 300, m) * lerp(TI.w / 1920, 580 / 1320, m), 2)}px,${f2(-lerp(TI.bt, 310, m) * lerp(TI.w / 1920, 580 / 1320, m), 2)}px) scale(${f2(lerp(TI.w / 1920, 580 / 1320, m), 5)})`,
        );
        words(wm.querySelector('.kt-h'), m ? lerp(gap, GS[pkI], m) : gap);
        if (o.media) ps.push(F.frame(wm.querySelector('.kt-bg'), o.media, 0));
        const pn = $('.kt-pan'),
          kp =
            (1 - ease(t, pIn, pIn + 0.4) * (1 - ease(t, pOut + 0.35, pOut + 0.75))) *
            (1 - (T3 ? ease(t, T3.t, T3.t + 0.45) : 0)) *
            (t0 > 0 && o.enter ? ease(t, t0 + 0.12, t0 + 0.5) : 1);
        vis(pn, kp > 0.002);
        if (kp > 0.002) {
          const q2 =
            pn._q ||
            (pn._q = {
              tr: [...pn.querySelectorAll('.tr')],
              dt: [...pn.querySelectorAll('.dt')],
              lr: pn.querySelector('.lr'),
              st: pn.querySelector('.st'),
              ph: pn.querySelector('.ph'),
              ro: pn.querySelector('.ro span'),
              g: pn.querySelector('.g'),
            });
          set(pn, 'opacity', f2(kp, 3));
          move(pn, `translateY(${f2((1 - kp) * 26, 1)}px)`);
          bars(q2.tr, gap, TI.rx, PX);
          let lead = -1;
          const pts = [];
          WD.forEach((_, i) => {
            const s0 = Math.min(i, 10) * gap,
              x = TI.rx + s0 * PX,
              u = clamp((P - s0) / E.dur),
              ka = pn.querySelector('.kf.a' + i),
              kb = pn.querySelector('.kf.b' + i),
              d = q2.dt[i];
            set(ka, 'left', f2(x, 2) + 'px');
            set(kb, 'left', f2(x + E.dur * PX, 2) + 'px');
            ka.classList.toggle('on', u > 0);
            kb.classList.toggle('on', u >= 1);
            set(pn.querySelector('.n' + i), 'color', u <= 0 ? '#79809a' : u < 1 ? '#c9d6ff' : '#f2f4fb');
            pts.push(`${f2(x, 1)},${f2(ROW(i), 1)}`);
            d.setAttribute('opacity', u <= 0 ? '0' : u < 1 ? '1' : '.55');
            d.setAttribute('cx', f2(u * S, 2));
            d.setAttribute('cy', f2(S - pe(u) * S, 2));
            if (u > 0 && u < 1) lead = i;
          });
          q2.st.setAttribute('points', pts.join(' '));
          set(q2.ph, 'left', f2(TI.rx + Math.min(P, END) * PX, 2) + 'px');
          const tx = String(Math.round(Math.min(P, END)));
          if (q2.ro.textContent !== tx) q2.ro.textContent = tx;
          const gt = String(Math.round(gap));
          if (q2.g.textContent !== gt) q2.g.textContent = gt;
          q2.lr.setAttribute('opacity', lead >= 0 ? '.8' : '0');
          if (lead >= 0)
            (q2.lr.setAttribute('cx', q2.dt[lead].getAttribute('cx')), q2.lr.setAttribute('cy', q2.dt[lead].getAttribute('cy')));
          CHIP.forEach(([k, c]) => {
            const e = pn.querySelector('.c.' + c),
              q = Math.max(
                0,
                ...lit.filter((x) => x[0] === k).map((x) => ease(t, x[1], x[1] + 0.3) * (1 - ease(t, x[2], x[2] + 0.35))),
              );
            e.style.setProperty('--lit', f2(q, 3));
            e.classList.toggle('on', q > 0.5);
            // its number rolls again when the voice names it
            e._pin = Math.max(
              t0 - (o.enter ? 0 : 1),
              ...lit.filter((x) => x[0] === k && t >= x[1] && k !== 'gap').map((x) => x[1]),
            );
            L.tick(e, t, e._pin + 0.3);
          });
        }
        tags.forEach(([a, , z], i) => {
          const e = $('.sp' + i),
            q = ease(t, a - 0.1, a + 0.2) * (1 - ease(t, z - 0.45, z - 0.15));
          vis(e, q > 0.001);
          set(e, 'opacity', f2(q, 3));
        });
      }
      if (T3) {
        const ks = only ? 1 : ease(t, T3.t + 0.72, T3.t + 1),
          kl = only ? 1 : ease(t, T3.t + 0.75, T3.t + 1.1),
          lt = ease(t, T3.lit, T3.lit + 0.35);
        T3.items.forEach((x, c) => {
          const w = $('.kt-s' + c),
            dim = c === pkI ? 1 : 1 - 0.55 * lt;
          if (w) {
            vis(w, ks > 0.002);
            set(w, 'opacity', f2(ks * dim, 3));
            move(w, only ? '' : `translateX(${f2((1 - expo(t, T3.t + 0.72, T3.t + 1.3)) * (c - pkI) * 40, 2)}px)`);
            if (x.media) ps.push(play(w, t, x.media, t0));
            else {
              move(
                w.querySelector('.kt-pl'),
                `translate(${f2(-300 * (580 / 1320), 2)}px,${f2(-310 * (580 / 1320), 2)}px) scale(${f2(580 / 1320, 5)})`,
              );
              words(w.querySelector('.kt-h'), GS[c]);
              if (o.media) ps.push(F.frame(w.querySelector('.kt-bg'), o.media, 0));
            }
          }
          const mc = $('.m' + c),
            lb = $('.l' + c);
          for (const e of [mc, lb]) if (e) (vis(e, kl > 0.002), set(e, 'opacity', f2(kl * dim, 3)));
          if (mc) {
            bars(mc._b || (mc._b = [...mc.querySelectorAll('.tr')]), GS[c], 16, MP);
            set(mc.querySelector('.ph'), 'left', f2(16 + Math.min(P, 1500) * MP, 2) + 'px');
          }
          lb._pin = only ? t0 - 1 : T3.t + 0.6;
          L.tick(lb, t, lb._pin + 0.3);
        });
        const gl = $('.kt-glow'),
          bo = $('.kt-bo');
        vis(gl, lt > 0.002);
        set(gl, 'opacity', f2(lt, 3));
        if (bo) {
          const kb = ease(t, T3.nt, T3.nt + 0.35);
          vis(bo, kb > 0.002);
          set(bo, 'opacity', f2(kb, 3));
          move(bo, `translateY(${f2((1 - expo(t, T3.nt, T3.nt + 0.6)) * 16, 2)}px)`);
          set(bo.querySelector('.bx'), 'opacity', f2(1 - 0.6 * ease(t, T3.nt + 0.6, T3.nt + 1.1), 3));
        }
      }
      if (B) B.draw($, t, s.to, () => [960, 430]);
      vis(plane, !full.some(([a, z]) => t >= a - 1e-6 && t < z));
      full.forEach(([a, z], i) => {
        const e = $('.fu' + i),
          on = t >= a - 1e-6 && t < z;
        vis(e, on);
        if (!on) return;
        const q = 1.15 * (1 + 0.006 * (t - a));
        move(e.querySelector('.kt-pl'), `translate(${f2(960 - 960 * q, 2)}px,${f2(540 - 487 * q, 2)}px) scale(${f2(q, 5)})`);
        words(e.querySelector('.kt-h'), gap);
        if (o.media) ps.push(F.frame(e.querySelector('.kt-bg'), o.media, 0));
      });
      if (o.tilt && !only) {
        // one lens beat: the plane turns a little and focus goes from the heading to the bars on the words that name them
        const HD = { x: 537, y: 238, w: 846, h: 240 },
          TK = { x: 248, y: 619, w: 1188, h: 330 },
          of = (x) => (x === 'bars' ? TK : HD),
          q = o.tilt.focus || [];
        ps.push(
          L.lens(plane, t, {
            fx: plane.parentElement,
            beats: [
              L.lens.beat(at(o.tilt.from), at(o.tilt.until), of(q[0] && q[0][1]), {
                racks: q.slice(1).map((x) => [at(x[0]), of(x[1])]),
                ry: 9,
                rx: 2.5,
                push: 1.05,
                land: (c) => [lerp(c[0], 960, 0.2), c[1] + 24 + 36 * clamp((c[1] - 358) / 426)],
              }),
            ],
          }).ready,
        );
      }
      return all(ps);
    };
    const main = only
      ? ''
      : L.window({ url, x: TI.x, y: TI.y, w: TI.w, h: TI.h, cls: 'kt-w kt-m', inner: view() }).replace(
          '<div class="twin-bar">',
          `<div class="twin-bar">${tags.map((x, i) => `<span class="kt-tag tglass pill sp${i}">:: ${esc(x[1])} ::</span>`).join('')}`,
        ) + panel;
    return scene(
      id,
      { ...o, zoom: null },
      `<div class="kt-plane"${T3 ? ' data-split' : ''}>${main}${tri}</div>${B ? B.html : ''}${full.map((x, i) => `<div class="kc-full kt-fu fu${i}">${view()}${x[2] ? `<p class="tglass pill">:: ${esc(x[2])} ::</p>` : ''}</div>`).join('')}`,
      draw,
      { mood: CALM, cls: 'kt' },
    );
  }
  function bez(x1, y1, x2, y2) {
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let u = x;
      for (let i = 0; i < 8; i++) {
        const c = 3 * x1 * u * (1 - u) ** 2 + 3 * x2 * u * u * (1 - u) + u ** 3 - x,
          d = 3 * x1 * (1 - u) ** 2 + 6 * (x2 - x1) * u * (1 - u) + 3 * (1 - x2) * u * u;
        if (Math.abs(c) < 1e-6 || !d) break;
        u = clamp(u - c / d);
      }
      return 3 * y1 * u * (1 - u) ** 2 + 3 * y2 * u * u * (1 - u) + u ** 3;
    };
  }
  /** o: { url, words: ['Reading the Coast', 'in Real Time'], over, under, media (the page behind, a still), motion: { dur, gap, rise, blur, ease, easeName },
          plays: [[phrase, speed], …], lit: [[phrase, 'gap', until?], …], gaps: [[phrase, ms], …], tags: [[phrase, '0.2× speed', until?], …],
          full: [[phrase, until, 'page clock 0.25×'], …], prompt: { at, text, n, until }, tilt: { from, until, focus: [[phrase, 'heading' | 'bars'], …] }, three: { at, items, pick, pickAt, note } }
      The heading plays live in a window; under it the same clock: one bar a word, the playhead, the ease with a dot riding it. */
  K.timing = (id, o) => timing(id, o, false);
  /** o: { items: [{ gap | media, big: '0 ms', small: 'all at once' }, …], pick: 1, at: { pick }, note: { at, text, key, small }, words, motion, plays … }
      The same thing three times, 580 px each, only one setting different; on its word the right one lights and the others go back. */
  K.settings = (id, o) =>
    timing(id, { ...o, three: { items: o.items, pick: o.pick ?? 1, pickAt: o.at && o.at.pick, note: o.note } }, true);

  // ── zoom until one breaks ────────────────────────────────────────────────────────────────────────────────────────────
  /** Where the ink of a transparent picture is, in the 600 px the panel draws it at. */
  function inkBox(img) {
    const n = 300,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true }),
      r = [n, n, 0, 0],
      k = Math.min(n / img.naturalWidth, n / img.naturalHeight),
      w = img.naturalWidth * k,
      h = img.naturalHeight * k;
    g.drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
    const d = g.getImageData(0, 0, n, n).data;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (d[(y * n + x) * 4 + 3] > 40) {
          r[0] = Math.min(r[0], x);
          r[1] = Math.min(r[1], y);
          r[2] = Math.max(r[2], x + 1);
          r[3] = Math.max(r[3], y + 1);
        }
    return r[2] ? { x: r[0] * 2, y: r[1] * 2, w: (r[2] - r[0]) * 2, h: (r[3] - r[1]) * 2 } : { x: 0, y: 0, w: 600, h: 600 };
  }
  /** o: { pixels: media key (a PNG), shape: an SVG path, viewBox: [x, y, w, h], names: ['logo.png', 'logo.svg'], tip: [x, y] in the viewBox,
          zoom: 14, at: { points, beside } }
      The shape draws itself as a line and fills; on 'points' its anchor points show; on 'beside' the picture joins it and both zoom
      into the same tip, 1 → 14, until the pixels give way and the shape stays sharp. */
  K.sharp = (id, o) => {
    const V = o.viewBox || [0, 0, 100, 100],
      nm = o.names || ['picture.png', 'shape.svg'],
      zm = o.zoom || 14;
    const q = scene(
      id,
      o,
      `<div class="kc-bx l" data-pic data-split><img class="png" alt=""></div><div class="kc-bx r" data-pic data-split><svg class="cs" viewBox="${V.join(' ')}"><path class="o" d="${o.shape}"/><path class="f" d="${o.shape}"/><g class="pts"></g></svg></div>
      <p class="eb abs n0" style="left:${PR.x[0] + PR.li}px;top:108px">:: ${esc(nm[0])} ::</p><p class="eb abs n1" style="left:${PR.x[1] + PR.li}px;top:108px">:: ${esc(nm[1])} ::</p>`,
      (t, $, s, b) => {
        const t0 = s.from,
          tp = b('points', 4),
          tz = b('beside', 7),
          line = $('.o'),
          png = $('.png'),
          cs = $('.cs'),
          U = V[2] / 556; // the drawing's own units
        const len = line._len || (line._len = line.getTotalLength()),
          kd = 0.28 + 0.72 * (1 - (1 - clamp((t - t0) / 1.3)) ** 3),
          kp = o.at && o.at.points != null ? ease(t, tp, tp + 0.3) * (1 - ease(t, tp + 1.3, tp + 1.6)) : 0;
        const px = (len * 600) / V[2]; // the line's own length as drawn: its width never scales, so its dashes don't either
        set(line, 'strokeDasharray', kd < 1 ? f2(px, 1) : 'none');
        set(line, 'strokeDashoffset', f2(px * (1 - kd), 1));
        set($('.f'), 'opacity', f2(ease(t, t0 + 1.2, t0 + 1.7) * (1 - 0.8 * kp), 3));
        const pts = $('.pts');
        if (!pts._b) {
          pts._b = 1;
          pts.innerHTML = Array.from({ length: 40 }, (_, i) => {
            const d = (i / 40) * len,
              p = line.getPointAtLength(d),
              r = line.getPointAtLength(Math.min(len, d + 6 * U)),
              dx = r.x - p.x,
              dy = r.y - p.y,
              m = Math.hypot(dx, dy) || 1,
              h = (18 * U) / m;
            return `<line x1="${f2(p.x - dx * h)}" y1="${f2(p.y - dy * h)}" x2="${f2(p.x + dx * h)}" y2="${f2(p.y + dy * h)}"/><circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${f2(4 * U)}"/>`;
          }).join('');
        }
        set(pts, 'opacity', f2(kp, 3));
        const kb = ease(t, tz, tz + 0.5),
          gr = 1 + 0.03 * ease(t, t0 + 1.5, tp) * (1 - kb);
        move($('.kc-bx.r'), `translateX(${f2((960 - PR.x[1] - PR.w / 2) * (1 - kb), 1)}px) scale(${f2(gr, 4)})`);
        vis($('.kc-bx.l'), kb > 0);
        set($('.kc-bx.l'), 'opacity', f2(kb, 3));
        for (const n of ['.n0', '.n1']) (vis($(n), kb > 0), set($(n), 'opacity', f2(kb, 3)));
        // both zoom into the same place, each from its own picture of it
        if (!png._bb && png.complete && png.naturalWidth) png._bb = inkBox(png);
        const bb = png._bb,
          lb = line._bb || (line._bb = line.getBBox()),
          tip = o.tip || [V[0] + V[2] / 2, V[1] + V[3] / 2],
          ts = [((tip[0] - V[0]) / V[2]) * 600, ((tip[1] - V[1]) / V[3]) * 600],
          tq = bb ? [bb.x + ((tip[0] - lb.x) / lb.width) * bb.w, bb.y + ((tip[1] - lb.y) / lb.height) * bb.h] : ts,
          kz = ease(t, tz + 0.45, tz + 3),
          Z = Math.exp(Math.log(zm) * kz) * (1 + 0.04 * Math.max(0, t - tz - 3));
        for (const [e, p] of [
          [png, tq],
          [cs, ts],
        ])
          set(
            e,
            'transform',
            kz > 0
              ? `translate(${f2(lerp(p[0], 300, kz) - Z * p[0])}px,${f2(lerp(p[1], 300, kz) - Z * p[1])}px) scale(${f2(Z, 4)})`
              : '',
          );
        const p = F.frame(png, o.pixels, 0);
        return p;
      },
      { mood: CALM },
    );
    F.sfx('whoosh', q.b('beside', 7) + 0.45);
    return q;
  };

  // ── a live answer to a spoken question ───────────────────────────────────────────────────────────────────────────────
  const LIVE = { x: 1376, y: 572, w: 400, h: 400, r: 22 };
  /** o: { question, eyebrow: 'the question', tag: 'Weekly webinar · example.com', key (the paragraph said on camera), media: cuts, full,
          prompts: [{ at, text, n }], stats: [[phrase, '3 hours'], …] }
      The question stands at the lower left for 2.7 s; the person answers in the larger box (400 px) with the place it was recorded in its foot;
      the thing they talk about plays framed at 68 %, its own blurred light behind it (full: the whole frame). What they would type lands in
      the prompt bar, numbers they say line up at the top. */
  K.live = (id, o) => {
    const t0 = at(o.from),
      D = F.data,
      spans = D.camSpans || [],
      BR = { x: 144, y: 844, w: 1206, h: 132 },
      hold = o.question ? t0 + (o.hold ?? 2.7) : t0,
      B = o.prompts
        ? bar(
            BR,
            o.prompts.map((p) => ({ ...p, at: Math.max(at(p.at), hold + 0.9) })),
          )
        : null,
      ST = (o.stats || []).map((x) => [at(x[0]), x[1]]),
      FR = { s: 0.68, x: 56, y: ST.length ? 250 : 40, ...o.frame };
    ST.forEach((x) => F.sfx('tick', x[0]));
    return scene(
      id,
      { ...o, cam: false },
      `${o.full ? '' : `<div class="kc-blur"><div class="kc-fb">${AB}</div></div>`}<div class="kc-demo" data-pic><div class="kc-fb">${AB}</div></div>${B ? B.html : ''}
      ${ST.length ? `<div class="kc-stats">${ST.map((x, i) => `<p class="tglass st${i}">${num(esc(x[1]))}</p>`).join('')}</div>` : ''}
      ${o.question ? `<div class="kc-q tglass"><p class="e">${esc(o.eyebrow || 'the question')}</p><p class="q">${esc(o.question)}</p></div>` : ''}
      <div class="kc-face" data-pic data-cam><img alt="">${o.tag ? `<p data-skip><i></i>${esc(o.tag)}</p>` : ''}</div>`,
      (t, $, s) => {
        const ps = [],
          demo = $('.kc-demo'),
          fb = demo.firstElementChild,
          push = 1 + 0.002 * clamp(t - t0, 0, 25);
        ps.push(play(demo, t, o.media, t0));
        if (!o.full) {
          set(demo, 'transform', `translate(${FR.x}px,${FR.y}px) scale(${FR.s})`);
          set(demo, 'clipPath', `inset(0 round ${f2(18 / FR.s, 1)}px)`);
          ps.push(play($('.kc-blur'), t, o.media, t0));
        }
        set(fb, 'transform', `scale(${f2(push, 5)})`);
        const q = $('.kc-q');
        if (q) {
          const k = ease(t, t0, t0 + 0.4) * (1 - ease(t, hold, hold + 0.45)),
            bl = (1 - ease(t, t0, t0 + 0.45)) * 6 + ease(t, hold, hold + 0.45) * 4;
          vis(q, k > 0.001);
          set(q, 'opacity', f2(k, 3));
          move(q, `translateY(${f2((1 - expo(t, t0, t0 + 0.6)) * 18 + ease(t, hold, hold + 0.45) * 10, 2)}px)`);
          for (const e of q.children) set(e, 'filter', bl > 0.02 ? `blur(${f2(bl, 2)}px)` : '');
        }
        ST.forEach((x, i) => label($('.st' + i), t, x[0]));
        if (B) B.draw($, t, s.to, (x, y) => [FR.x + x * FR.s, FR.y + y * FR.s]);
        // the person: frame exact to the voice, the clip's whole height, never graded
        const face = $('.kc-face'),
          sp = (o.key && spans.find((x) => x.key === o.key)) || spans.find((x) => x.from < s.to - 0.5 && x.to > s.from + 0.5),
          c = sp && (D.cams || {})[sp.key],
          on = sp && (c || !window.__final) && t >= Math.min(sp.from, s.from) && t < sp.to + 0.35;
        vis(face, on);
        if (on) {
          const k =
              ease(t, t0 + 0.15, t0 + 0.45) * (1 - ease(t, sp.to - 0.1, sp.to + 0.3)) * (1 - ease(t, s.to - 0.45, s.to - 0.15)),
            img = face.firstElementChild;
          set(face, 'opacity', f2(k, 3));
          move(face, `translateY(${f2((1 - ease(t, t0 + 0.15, t0 + 0.45)) * 14, 1)}px)`);
          if (c) {
            const z = Math.max(LIVE.w / c.w, LIVE.h / c.h),
              fx = c.face ? c.face[0] + c.face[2] / 2 : c.w / 2;
            set(img, 'width', f2(c.w * z) + 'px');
            set(img, 'height', f2(c.h * z) + 'px');
            set(img, 'left', f2(clamp(LIVE.w / 2 - fx * z, LIVE.w - c.w * z, 0)) + 'px');
            ps.push(
              F.frame(
                img,
                c.dir + String(clamp(Math.floor((t - c.start) * c.fps + 1e-6) + 1, 1, c.n)).padStart(5, '0') + '.' + c.ext,
                0,
              ),
            );
          }
          const dot = face.querySelector('p i');
          if (dot) {
            const u = clamp((((t % 2.4) + 2.4) % 2.4) / 1.3);
            set(
              dot,
              'boxShadow',
              `0 0 0 ${f2(1 + 5 * u, 2)}px color-mix(in srgb,var(--accent) ${f2(60 * (1 - u) ** 1.5 * Math.min(1, u / 0.12), 1)}%,transparent)`,
            );
          }
        }
        return all(ps);
      },
      { ground: !o.full && o.ground !== false, mood: CALM },
    );
  };
})();
