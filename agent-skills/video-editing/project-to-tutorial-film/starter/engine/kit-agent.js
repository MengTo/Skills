/* kit-agent.js: prompts and the coding agent. K.prompt agent dialog code files
   Words in these scenes may hold <em>key words</em>, <b>bold</b> and {30}: a number in braces rolls in on its word. */
(function () {
  'use strict';
  const { at, ease, expo, clamp, lerp, f2, esc, set, vis, all } = F;
  const K = window.K,
    L = window.L;
  const { mk, cutsOf, keySounds } = K.parts;
  const SOFT = F.SOFT,
    WIN = L.WIN;

  // ── shared ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  const NUM = /\{([$€£~]?[\d.,:–-]+[%×x+]?)\}/g;
  const tags = (s) => esc(s).replace(/&lt;(\/?(?:b|em|code))&gt;/g, '<$1>');
  const rich = (s) => tags(s).replace(NUM, (m, n) => L.tickHTML(n));
  const bare = (s) =>
    String(s)
      .replace(NUM, '$1')
      .replace(/<\/?(?:b|em|code)>/g, '');
  /** Every word its own span (the words arrive one by one); a word with a number in it is one piece. */
  const wordy = (s) => {
    let open = '';
    return tags(s)
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => {
        const a = open ? `<${open}>` : '';
        for (const x of w.matchAll(/<(\/?)(b|em|code)>/g)) open = x[1] ? '' : x[2];
        return `<span class="ww">${a}${w.replace(NUM, (x, n) => L.tickHTML(n))}${open ? `</${open}>` : ''}</span>`;
      })
      .join(' ');
  };
  const say = (el, t, t0, o) => {
    if (!el._ww) el._ww = [...el.querySelectorAll('.ww')];
    return F.words(el, t, t0, o);
  };
  const ticks = (root, t, a, leave) => root && root.querySelector('.tk') && L.tick(root, t, a, { leave });
  /** Does the person's box show between two moments of this scene? Then the scene leaves its corner free. */
  const person = (o, a, b) =>
    o.cam !== false &&
    (o.cam === true ||
      o.cam === 'beside' ||
      (F.data.camSpans || []).some((p) => (!window.__final || (F.data.cams || {})[p.key]) && p.from < b - 0.3 && p.to > a + 0.3));
  const union = (rs) => {
    rs = rs.filter(Boolean);
    if (!rs.length) return null;
    const x = Math.min(...rs.map((r) => r.x)),
      y = Math.min(...rs.map((r) => r.y));
    return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
  };
  /** The glass strip: 40 px words low on the stage, its numbers rolling in. o.strip: [phrase, 'words', until?, [x, y]?], or a list of them. */
  const stripsOf = (o) => (!o.strip ? [] : Array.isArray(o.strip[0]) && typeof o.strip[0][1] !== 'number' ? o.strip : [o.strip]);
  const stripHTML = (o) =>
    stripsOf(o)
      .map(
        (s, i) => `<p class="gstrip tglass g${i}"${s[3] ? ` style="left:${s[3][0]}px;top:${s[3][1]}px"` : ''}>${rich(s[1])}</p>`,
      )
      .join('');
  function strips(o, $, t, cx) {
    stripsOf(o).forEach((s, i, l) => {
      const el = $('.gstrip.g' + i),
        a = at(s[0]),
        z = s[2] != null ? at(s[2]) : l[i + 1] ? at(l[i + 1][0]) - 0.35 : Infinity,
        k = F.pop(el, t, a, z, { y: 16, dur: 0.5 });
      if (k && cx && !s[3]) set(el, 'left', f2(cx - el.offsetWidth / 2, 1) + 'px');
      ticks(el, t, a + 0.25, z);
    });
  }

  // ── 2 · a real prompt typed over the thing it changes, and the change ────────────────────────────────────────────────
  // the window and the bar docked in its foot; with the person's box beside them both make room
  const PW = {
    win: { g: { x: 192, y: 82, w: 1536 }, b: { x: 270, y: 844, w: 1380 } },
    winCam: { g: { x: 96, y: 200, w: 1280 }, b: { x: 161, y: 818, w: 1150 } },
    full: { g: { x: 0, y: -WIN.bar, w: 1920 }, b: { x: 270, y: 844, w: 1380 } },
    fullCam: { g: { x: 0, y: -WIN.bar, w: 1920 }, b: { x: 144, y: 844, w: 1286 } },
    fitCam: { g: { x: 56, y: 40 - WIN.bar, w: 1306 }, b: { x: 144, y: 844, w: 1286 } }, // the whole picture, clear of both, over its own blur
  };
  const BARS = {}; // scene id → its bar: one that ends a scene and opens the next never leaves
  const UP = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M17 27V7M8.500 15.500 17 7l8.500 8.500"/></svg>';
  const DOTS = 36;

  /** The film's backbone: the page in its window, a real prompt typed into the glass bar at its foot, sent, and the page changes.
      o: { url (leave it out and the picture fills the frame), media (a key, or cuts on words; a cut may frame a part: { z: [scale, x, y] }),
      prompts: [{ text, at (typed from), send (read to its end), n: 'prompt 25', date: '23 Nov', result: media, resultAt, to: [x, y] }],
      says: [[phrase, 'what the code did', 'key words', until?], …]   the strip in the bar's place, one at a time
      zoom: [[phrase, [x, y, scale] | null, { dur }], …]   on the page, in its own 1920 × 1080      tags: [[phrase, 'words'], …]   on the title bar
      off: phrase (the bar leaves), fit: false (a picture without a window stays edge to edge under the person's box) }. Words exactly as they were written; "…" for a cut. */
  K.prompt = (id, o) => {
    const full = o.url == null;
    at(o.from);
    const R = (o.prompts || []).map((p) => {
      const text = String(p.text).replace(/\s+/g, ' ').trim(),
        a = at(p.at ?? o.from),
        z = p.send != null ? at(p.send) : a + Math.max(1.2, bare(text).length / 16.5) + 0.5;
      return { ...p, text, a, z: Math.max(z, a + 0.4) };
    });
    const C = [...(o.chips || []), ...(o.says || [])]
      .map((c) => {
        const many = Array.isArray(c[0]) && typeof c[0][1] !== 'number',
          parts = (many ? c : [c]).map((p) => ({
            a: at(p[0]),
            html: wordy(`${p[1] || ''}${p[2] ? ` <b>${p[2]}</b>` : ''}`.trim()),
          }));
        return { a: parts[0].a - 0.1, parts, z: !many && c[3] != null ? at(c[3]) : Infinity };
      })
      .sort((p, q) => p.a - q.a);
    const off = o.off != null ? at(o.off) : Infinity;
    R.forEach((r, i) => {
      const keep = r.keep ?? o.keep;
      r.by = Math.min(off, R[i + 1] ? R[i + 1].a - 0.2 : Infinity, keep != null ? r.z + keep : Infinity);
      C.forEach((c) => c.a > r.a && (r.by = Math.min(r.by, c.a - 0.15)));
    });
    C.forEach((c, i) => {
      if (C[i + 1]) c.z = Math.min(c.z, C[i + 1].a - 0.3);
      R.forEach((r) => r.a > c.a && (c.z = Math.min(c.z, r.a - 0.65)));
      F.sfx('tick', c.a);
    });
    const TG = (o.tags || []).map((c, i, l) => ({
        a: at(c[0]),
        z: l[i + 1] ? at(l[i + 1][0]) - 0.3 : Infinity,
        html: rich(c[1]),
      })),
      Z = (o.zoom || []).map((z) => ({ a: at(z[0]), v: view(z[1]), d: (z[2] || {}).dur ?? 1.1 })),
      S = { R, C };

    function setup($, s) {
      const cam = person(o, s.from, s.to),
        fit = full && cam && o.fit !== false,
        P = PW[(fit ? 'fit' : full ? 'full' : 'win') + (cam ? 'Cam' : '')],
        g = { ...P.g, ...o.place },
        b = { h: 132, ...P.b };
      g.k = g.w / 1920;
      g.vy = g.y + WIN.bar;
      g.vh = (g.w * 9) / 16;
      Object.assign(S, { g, b, stay: R.length > 0 && R[R.length - 1].by === Infinity });
      BARS[id] = S;
      for (const r of R) {
        // a line stays whole for at least 1.25 s before it leaves: one that would not is typed sooner
        const lim = Math.min(r.by, s.to),
          gone = r.by < s.to ? r.by - 0.42 : s.to,
          hold = Math.max(1.25, clamp(0.4 * (lim - r.a), 0.7, 1.5));
        r.e = Math.max(r.a + 0.25, Math.min(r.z - 0.2, gone - hold));
        keySounds(bare(r.text), r.a, r.e);
        F.sfx('send', r.e + 0.2);
        // the page changes as the points reach it, or at once when there is no time for them
        r.link = r.to !== false && r.e + 1.55 < lim;
        r.hit = r.resultAt != null ? at(r.resultAt) : r.e + (r.link ? 0.9 : 0.35);
      }
      S.cuts = [
        ...(cutsOf(o.media, s.from) || []),
        ...R.filter((r) => r.result).flatMap((r) =>
          Array.isArray(r.result)
            ? r.result
            : [[r.hit, r.result, r.resultFrom || 0, 1, { loop: r.loop, pingpong: r.pingpong, z: r.frame }]],
        ),
      ].sort((p, q) => at(p[0]) - at(q[0]));
      const page = `<div class="pw-pg${fit ? ' fit' : ''}" style="${fit ? `left:${g.x}px;top:${g.vy}px;` : ''}transform:scale(${f2(g.k, 5)})"><div class="fb m" data-pic><img class="a" alt=""><img class="b" alt=""></div></div>`,
        dock = `<div class="pw-dock" style="${full ? 'left:0;top:0' : `left:${-g.x}px;top:${f2(-g.vy, 2)}px`}">${full ? '' : `<i class="pw-shelf" style="left:${g.x}px;top:${b.y - 72}px;width:${g.w}px;height:${f2(g.vy + g.vh - b.y + 72, 2)}px"></i>`}${barHTML(b)}</div>`;
      $('.pw').style.setProperty('--pwk', f2(g.k, 5));
      $('.pw').innerHTML = full
        ? `<div class="pw-view">${fit ? '<div class="pw-bl" data-skip><div class="fb"><img class="a" alt=""><img class="b" alt=""></div></div>' : ''}${page}${dock}</div>`
        : `${L.window({ url: o.url, x: g.x, y: g.y, w: g.w, h: f2(WIN.bar + g.vh, 2), cls: 'pw-win', inner: `<div class="pw-view">${page}</div>${dock}` })}<div class="pw-chips" data-ui style="left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${WIN.bar}px">${TG.map((c, i) => `<span class="pw-chip tglass pill h${i}">${c.html}</span>`).join('')}</div>`;
    }
    const tagHTML = (r, i) => {
      const m = /^(.*?)\s*#?(\d+)$/.exec(r.n ?? 'prompt') || [0, r.n || 'prompt', ''];
      return `<div class="pw-tag y${i}"><span>${esc(m[1])}</span>${m[2] ? `<span class="n">${m[2].padStart(2, '0')}</span>` : ''}${r.date ? `<span class="d">${L.tickHTML(r.date)}</span>` : ''}</div>`;
    };
    const barHTML = (b) => {
      const box = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`,
        typed = (r) =>
          r.text
            .split(' ')
            .map((w) => `<span class="tw">${esc(w).replace(NUM, (q, n) => L.tickHTML(n))}</span>`)
            .join(' ');
      return `${R.length ? `<div class="pw-bar tglass" style="${box}"><div class="pw-clip"><i class="pw-scan"></i></div><i class="pw-caret"></i>${R.map((r, i) => `${tagHTML(r, i)}<div class="pw-tx r${i}">${typed(r)}</div>`).join('')}<i class="pw-ring"></i><i class="pw-send">${UP}</i></div>` : ''}
        ${C.length ? `<div class="pw-cap" style="${box}"><i class="pw-cbg tglass"></i>${C.map((c, i) => `<p class="cp c${i}">${c.parts.map((p, j) => `<span class="p${j}">${j ? '<span class="ww">·</span> ' : ''}${p.html}</span>`).join(' ')}</p>`).join('')}</div>` : ''}
        <div class="pw-link">${'<i></i>'.repeat(DOTS)}</div><i class="pw-rip"></i>`;
    };
    const draw = (t, $, s) => {
      drawBar($, t, S, s);
      TG.forEach((c, i) => {
        const el = $('.pw-chip.h' + i);
        if (!el) return;
        const k = ease(t, c.a, c.a + 0.3) * (1 - ease(t, c.z, c.z + 0.3));
        vis(el, k > 0.001);
        set(el, 'opacity', f2(k, 3));
        set(el, 'transform', `translate(${f2((1 - expo(t, c.a, c.a + 0.5)) * 12, 2)}px,-50%)`);
        ticks(el, t, c.a);
      });
      zoomPage($('.m'), t, Z);
      return all(
        play($('.m'), t, S.cuts, o.marks ? 0 : (o.push ?? 0.6) / 100),
        $('.pw-bl') && play($('.pw-bl .fb'), t, S.cuts, 0),
      );
    };
    return mk(id, { ...o, chips: null }, '<div class="pw"></div>', draw, {
      drift: false,
      ground: !full,
      mood: { plate: 0.8, grains: 0.8, field: 0.35, dim: 0.3 },
      setup,
    });
  };
  /** [x, y, scale] | [x, y, w, h] | null, on the page's own 1920 × 1080 → a centre and a scale */
  function view(v) {
    if (!v) return [960, 540, 1];
    if (Array.isArray(v) && v.length === 3) return v;
    const [x, y, w, h] = Array.isArray(v) ? v : [v.x, v.y, v.w, v.h];
    return [x + w / 2, y + h / 2, Math.max(1, Math.min(((v.fill ?? 0.8) * 1920) / w, (0.9 * 1080) / h))];
  }
  function zoomPage(el, t, Z) {
    let v = [960, 540, 1];
    for (const z of Z) {
      const k = z.d ? ease(t, z.a, z.a + z.d) : t >= z.a - 1e-6 ? 1 : 0;
      if (k <= 0) break;
      v = v.map((x, i) => lerp(x, z.v[i], k));
    }
    const [x, y, s] = v,
      px = (c, w) => f2(clamp(w / 2 - c * s, w - w * s, 0), 2);
    set(el, 'transformOrigin', '0 0');
    set(el, 'transform', s > 1.0005 ? `translate(${px(x, 1920)}px,${px(y, 1080)}px) scale(${f2(s, 5)})` : '');
  }
  /** Cuts on words, each picture pushing in slowly; a cut's { z: [scale, x, y] } frames a part of it (x and y from 0 to 1). */
  function play(root, t, cuts, push) {
    if (!root || !cuts || !cuts.length) return null;
    const T = cuts.map((c, j) => {
      const p = c[4] || {};
      return F.grid(j && !p.cut ? F.before(c[0]) - (p.xf ?? 0.22) / 2 : at(c[0]));
    });
    let i = 0;
    T.forEach((a, j) => t >= a - 1e-6 && (i = j));
    for (const [im, j] of [
      [root.querySelector('.b'), i],
      [root.querySelector('.a'), i - 1],
    ]) {
      if (j < 0) continue;
      const z = (cuts[j][4] || {}).z || [1, 0.5, 0.5],
        s = z[0] * (1 + push * Math.max(0, t - T[j])),
        q = (c) => f2(clamp(0.5 - c * s, 1 - s, 0) * 100, 3);
      set(im, 'transformOrigin', '0 0');
      set(im, 'transform', s > 1.00001 ? `translate(${q(z[1])}%,${q(z[2])}%) scale(${f2(s, 5)})` : '');
    }
    return F.pair(root, t, cuts);
  }
  const barBefore = (S, s) => {
    if (S.in != null) return S.in;
    const p = ((window.__film || {}).scenes || []).find((x) => Math.abs(x.to - s.from) < 1e-4),
      P = p && BARS[p.id];
    return (S.in = !!(P && P.stay && P.b.x === S.b.x && P.b.y === S.b.y && P.b.w === S.b.w));
  };
  const rd = (i, k) => F.rnd(i * 7 + 3, k * 131 + 9);
  const SIZES = [
    [40, 2],
    [37, 2],
    [34, 2],
    [32, 2],
    [28, 3],
  ];

  function drawBar($, t, S, s) {
    const { R, C, b, g } = S,
      bar = $('.pw-bar');
    let cur = -1,
      done = Infinity,
      scan = -1,
      bk = 0;
    R.forEach((r, i) => t >= r.a - 0.25 && t < r.by && (cur = i));
    const r = R[cur];
    if (bar) {
      const was = barBefore(S, s),
        a = R[0].a <= s.from + 0.2 ? s.from - 0.45 : R[0].a - 0.4,
        z = R[R.length - 1].by,
        on = (was || t >= a) && t < z + 0.3;
      vis(bar, on);
      if (on) {
        const q = ease(t, z, z + 0.3);
        bk = (was ? 1 : ease(t, a, a + 0.35)) * (1 - q);
        set(bar, 'opacity', f2(bk, 3));
        set(bar, 'transform', `translateY(${f2((was ? 0 : (1 - expo(t, a, a + 0.5)) * 18) + q * 10, 2)}px)`);
      }
      R.forEach((r, i) => {
        const el = $('.pw-tx.r' + i),
          tg = $('.pw-tag.y' + i),
          show = on && t >= r.a - 0.18 && t < r.by;
        vis(el, show && t >= r.a - 0.01);
        vis(tg, show);
        if (!show) return;
        const ws = el._w || (el._w = [...el.querySelectorAll('.tw')]),
          n = Math.max(1, bare(r.text).length - 1),
          rolls = !!el.querySelector('.tk'),
          end = r.a + ((r.e - r.a) * ws.length) / Math.max(1, ws.length - 1);
        const q = L.typeFx(el, t, {
          text: r.text,
          words2: ws,
          ...(rolls ? { words: [r.a, end] } : { at: (j) => r.a + ((r.e - r.a) * j) / n }),
          by: r.by,
          out: 0.42,
          strong: true,
          num: tg.querySelector('.d .tk'),
        });
        if (rolls) ws.forEach((w, j) => w.querySelector('.tk') && L.tick(w, t, q.wT[j] + 0.3, { leave: q.leave }));
        if (!el._fit) {
          // the largest size that sets the prompt on two lines (three at the smallest)
          el._fit = 1;
          const fits = SIZES.some(([z, m]) => {
            const lh = Math.round(z * 1.3);
            el.style.fontSize = z + 'px';
            el.style.lineHeight = lh + 'px';
            return el.offsetHeight <= m * lh + 2;
          });
          if (!fits) console.warn(`${s.id}: a prompt too long for its bar, cut it with …`);
          el.style.top = f2((b.h - el.offsetHeight) / 2, 1) + 'px';
        }
        set(tg, 'opacity', f2(ease(t, r.a - 0.18, r.a + 0.1) * (1 - ease(t, r.by - 0.32, r.by - 0.02)), 3));
        set(tg, 'transform', `translateY(${f2((1 - ease(t, r.a - 0.18, r.a + 0.2)) * 8, 2)}px)`);
        const d = tg.querySelector('.d');
        if (d) {
          const dk = q.done < Infinity ? ease(t, q.done - 0.1, q.done + 0.25) * (1 - ease(t, r.by - 0.45, r.by - 0.15)) : 0;
          if (!tg._dw) tg.style.setProperty('--dw', (tg._dw = d.scrollWidth) + 'px');
          tg.style.setProperty('--dk', f2(dk, 3));
        }
        if (i === cur) {
          done = q.done;
          scan = q.scan;
        }
      });
      const sk = r ? ease(t, r.a, r.a + 0.25) * (1 - ease(t, r.by - 0.42, r.by - 0.05)) : 0,
        pk = done < Infinity ? clamp((t - done) / 0.42) : 0,
        rk = done < Infinity ? clamp((t - done) / 0.8) : 0;
      set($('.pw-caret'), 'opacity', f2(!r || t < r.a ? bk * (0.5 + 0.4 * Math.cos(5.655 * t)) : 0, 3));
      $('.pw-send').style.setProperty('--sk', f2(sk, 3));
      set($('.pw-send'), 'transform', `scale(${f2(1 + 0.17 * (pk > 0 && pk < 1 ? Math.sin(Math.PI * pk) : 0), 4)})`);
      set($('.pw-ring'), 'opacity', f2(rk > 0 && rk < 1 ? 0.9 * (1 - rk) : 0, 3));
      set($('.pw-ring'), 'transform', `scale(${f2(1 + 1.3 * SOFT(rk), 4)})`);
      set($('.pw-scan'), 'opacity', f2(scan >= 0 ? Math.sin(Math.PI * scan) : 0, 3));
      set($('.pw-scan'), 'transform', `translateX(${f2(-100 + 350 * SOFT(Math.max(0, scan)), 2)}%)`);
    }

    // a few points fly from the send button to the part of the page it changes, and a ring opens there
    const dots = $('.pw-link').children,
      rip = $('.pw-rip');
    let lit = false;
    if (r && done < Infinity && r.link) {
      const t0 = done + 0.12,
        d = 0.62,
        to = r.to || [960, 470],
        P0 = [b.x + b.w - 66, b.y + 4],
        P2 = [g.x + to[0] * g.k, g.vy + to[1] * g.k],
        P1 = [lerp(P0[0], P2[0], 0.12), lerp(P2[1], P0[1], 0.45)];
      for (let i = 0; i < DOTS; i++) {
        const k1 = rd(i, 1),
          k2 = rd(i, 2),
          u = clamp((t - t0 - 0.3 * (i / DOTS) - 0.04 * k1) / (d * (0.85 + 0.3 * k2)));
        if (u <= 0 || u >= 1) {
          set(dots[i], 'opacity', '0');
          continue;
        }
        const e = SOFT(u),
          p = [0, 1].map((j) => (1 - e) ** 2 * P0[j] + 2 * (1 - e) * e * P1[j] + e * e * P2[j]),
          v = [0, 1].map((j) => 2 * (1 - e) * (P1[j] - P0[j]) + 2 * e * (P2[j] - P1[j])),
          w = ((rd(i, 3) - 0.5) * 24 * Math.sin(Math.PI * u)) / (Math.hypot(...v) || 1);
        set(
          dots[i],
          'transform',
          `translate(${f2(p[0] - v[1] * w, 1)}px,${f2(p[1] + v[0] * w, 1)}px) scale(${f2(0.45 + 0.4 * k2, 3)})`,
        );
        set(dots[i], 'opacity', f2(Math.sin(Math.PI * u) ** 0.6 * (0.55 + 0.45 * k1), 3));
      }
      const q = clamp((t - t0 - d) / 0.65);
      lit = q > 0 && q < 1;
      if (lit) {
        set(rip, 'left', f2(P2[0], 1) + 'px');
        set(rip, 'top', f2(P2[1], 1) + 'px');
        set(rip, 'opacity', f2(0.95 * (1 - q), 3));
        set(rip, 'transform', `scale(${f2(1 + 5 * expo(t, t0 + d, t0 + d + 0.65), 3)})`);
      }
    } else for (const d of dots) set(d, 'opacity', '0');
    if (!lit) set(rip, 'opacity', '0');

    // what the code did, in the bar's place
    let cb = 0;
    C.forEach((c, i) => {
      const el = $('.cp.c' + i),
        n = C[i + 1],
        on = t >= c.a - 1e-6 && t < c.z + 0.3,
        z = n && n.a - c.z < 0.8 ? n.a + 0.2 : c.z;
      cb = Math.max(cb, ease(t, c.a - 0.15, c.a + 0.15) * (1 - ease(t, z, z + 0.3)));
      vis(el, on);
      if (!on) return;
      set(el, 'opacity', f2(ease(t, c.a, c.a + 0.25) * (1 - ease(t, c.z, c.z + 0.3)), 3));
      const T = c.parts.map((p, j) => p.a + (j ? 0 : 0.1));
      c.parts.forEach((p, j) => {
        const e = el.querySelector('.p' + j);
        say(e, t, T[j], { leave: c.z });
        ticks(e, t, T[j] + 0.2, c.z);
      });
      // on two lines the first sits in the middle until the second has something on it
      if (!el._ln) {
        const lh = parseFloat(getComputedStyle(el).lineHeight),
          y0 = (el.querySelector('.ww') || {}).offsetTop || 0,
          first = [];
        c.parts.forEach((p, j) =>
          el.querySelectorAll(`.p${j} .ww`).forEach((w) => {
            const k = Math.round((w.offsetTop - y0) / lh);
            first[k] = Math.min(first[k] ?? Infinity, T[j]);
          }),
        );
        el._ln = { lh, first };
      }
      const { lh, first } = el._ln;
      let m = 1;
      for (let k = 1; k < first.length; k++) m += first[k] <= first[0] + 0.05 ? 1 : SOFT(clamp((t - first[k]) / 0.42));
      set(el, 'transform', `translateY(calc(-50% + ${f2(((first.length - m) * lh) / 2, 2)}px))`);
    });
    const bg = $('.pw-cbg'),
      sh = $('.pw-shelf');
    if (bg) {
      vis(bg, cb * (1 - bk) > 0.001);
      set(bg, 'opacity', f2(cb * (1 - bk), 3));
    }
    if (sh) set(sh, 'opacity', f2(Math.max(cb, bk), 3));
  }

  // ── 3 · the coding agent at work, replayed from the real run ─────────────────────────────────────────────────────────
  /** The agent's app fills the frame; the camera moves inside it and the lens tilts the window for the beats that name one thing.
      o: { app: 'claude' (the desktop app) | 'codex', session, prompt, attach: [media sent with it],
          rows: ['Edit · game.js', { text }, { media: […] }, { files: […] }, { tool, detail: 'a long prompt', marks: [['its exact words', phrase], …] }, …],
          images: [media keys], files: [{ name, thumb }], reply, preview: media, previewPage (a still of the whole page, under it), previewY, previewScroll, previewTitle, previewTab,
          prompts: [{ text, attach, at, send }, …]   several short ones instead of prompt
          at: { prompt, send, rows: [], images: [], files: [], reply, preview }
          zoom: [[phrase, 'prompt' | 'sent' | 'row:2' | 'images' | 'files' | 'reply' | 'preview' | 'thread' | null, { fill, lens, dur }], …]
                (left out: the camera follows by itself; []: the whole window)
          model: 'Opus 5.5' | { name, level }, right, next: { text, at, send }, talk: { text, at, until }, menu: { at, until, pick: [[phrase, 'High']] }, tasks }
      Tool names, replies, files and numbers come from the transcript. What never happened is not drawn. */
  K.agent = (id, o) => (/codex/i.test(o.app || '') ? codex : claude)(id, o);

  /** A long prompt, or one with no time to be typed, is pasted in. */
  const pasted = (text, d) => text.length > 300 || text.length / d > 120;
  /** When everything happens, from o.at: the same beats for both apps. */
  function beats(o, b, t0) {
    const B = {},
      AT = o.at || {},
      n = (o.rows || []).length,
      im = (o.images || []).length;
    B.asks = (o.prompts || (o.prompt ? [{ text: o.prompt, attach: o.attach, at: AT.prompt, send: AT.send }] : [])).map((p, i) => {
      const a = p.at != null ? at(p.at) : t0 + 0.4 + i * 3;
      return { ...p, text: bare(p.text), a, z: p.send != null ? at(p.send) : a + Math.max(1, p.text.length / 16.5) + 0.4 };
    });
    const last = B.asks[B.asks.length - 1];
    B.pa = B.asks.length ? B.asks[0].a : t0;
    B.send = B.asks.length ? B.asks[0].z : t0 - 1;
    const s0 = last ? last.z : t0 - 1;
    B.row = (i) => b('rows', s0 - t0 + 0.8, i, 0.9);
    const lr = n ? B.row(n - 1) : s0;
    B.img = (i) => b('images', lr - t0 + 1.4, i, 0.15);
    B.file = (i) => b('files', (im ? B.img(im - 1) : lr) - t0 + 0.6, i, 0.08);
    B.rep = b('reply', (im ? B.img(im - 1) : lr) - t0 + 1.4);
    B.pv = b('preview', 0);
    B.open = B.pv <= t0 + 0.2; // the preview was already there
    B.end = Math.max(lr, im ? B.img(im - 1) + 0.8 : 0, o.reply ? B.rep : 0);
    return B;
  }
  function agentSounds(o, B) {
    B.asks.forEach((p) => {
      const d = p.z - 0.25 - p.a;
      if (!pasted(p.text, Math.max(0.3, d))) keySounds(p.text, p.a, p.z - 0.25, true);
      F.sfx('send', p.z);
    });
    (o.images || []).forEach((x, i) => F.sfx('scan', B.img(i), { gain: i ? -5 : 0 }));
    (o.files || []).forEach((x, i) => i < 3 && F.sfx('land', B.file(i), { gain: -4 }));
  }
  /** The camera's keys: yours, or (none given) the composer while the prompt is typed, then the thread, then the whole window as the preview opens. */
  function keysOf(o, B, s, long) {
    let Z = (o.zoom || []).map((z) => ({ a: at(z[0]), tg: z[1], ...(z[2] || {}) }));
    if (!o.zoom) {
      const typed = B.asks.length && B.send > s.from + 0.3;
      if (typed) Z.push({ a: Math.max(s.from + 0.05, B.pa - 1.2), tg: 'prompt', dur: 0.9 });
      // a short prompt: out to the whole window as it goes, then in on the thread; a long one is read on as it lands
      if (typed && !long) Z.push({ a: B.send + 0.1, tg: null, dur: 0.8 });
      const r0 = (o.rows || []).length ? B.row(0) : Infinity,
        read = typed && long && r0 > B.send + 1.4;
      if (read) Z.push({ a: B.send + 0.1, tg: 'sent', lens: PART.thread.lens, dur: 0.9 });
      Z.push({ a: read ? r0 + 0.1 : typed ? B.send + (long ? 0.1 : 0.9) : s.from - 1.2, tg: 'thread', dur: long ? 0.9 : 1.1 });
      // a later message: back to the composer, then on with the thread
      B.asks
        .slice(1)
        .forEach(
          (p) => p.a > s.from + 0.5 && Z.push({ a: p.a - 0.7, tg: 'prompt', dur: 0.9 }, { a: p.z + 0.1, tg: 'thread', dur: 0.9 }),
        );
      if (hasPane(o) && !B.open) Z.push({ a: B.pv - 0.9, tg: null, dur: 0.8 });
      if (hasPane(o) && B.open) Z = [];
    } else {
      // it leaves the composer as the prompt is sent, unless a key of yours already does
      const i = Z.findLastIndex((z) => z.a < B.send && z.tg === 'prompt');
      if (i >= 0 && !Z.some((z) => Math.abs(z.a - B.send) < 0.4)) Z.splice(i + 1, 0, { a: B.send + 0.05, tg: null, dur: 0.8 });
    }
    Z.sort((p, q) => p.a - q.a);
    Z.forEach((z, i) => (z.cam = !!z.tg && person(o, z.a + 0.6, Z[i + 1] ? Z[i + 1].a : s.to)));
    return Z;
  }
  const PART = {
    prompt: { fill: 0.8, lens: false },
    thread: { lens: { ry: 3, rx: 1.2, push: 1 } },
    images: { fill: 0.84, lens: false },
    preview: { fill: 0.9, lens: false },
  };
  const TILT = { ry: 7, rx: 2.5, push: 1.08 };
  const keyOf = (z, long) => {
    const p = {
      fill: 0.62,
      fx: 0.5,
      fy: 0.5,
      lens: TILT,
      ...(PART[z.tg] || {}),
      ...(z.tg === 'prompt' && long ? { fill: 0.64, lens: TILT } : {}),
      ...z,
    };
    if (p.lens === true) p.lens = TILT;
    return p.cam ? { ...p, fx: Math.min(p.fx, 0.39), fill: Math.min(p.fill, 0.64) } : p;
  };
  /** Beats for the lens: keys that follow each other without a null are one beat, its focus racking from part to part. */
  const lensBeats = (Z, R, extra = () => []) => {
    const out = [];
    let cur = null;
    Z.forEach((z) => {
      if (!z.tg || !z.lens) {
        if (cur) cur.out = z.a;
        cur = null;
      } else if (cur && cur.l === z.lens) cur.racks.push([z.a, R(z)]);
      else {
        if (cur) cur.out = z.a - 0.4;
        out.push((cur = { in: z.a, out: Infinity, at: R(z), l: z.lens, ...z.lens, carry: 0, racks: [] }));
      }
      if (cur) cur.racks.push(...extra(z));
    });
    return out;
  };

  // ── the Claude desktop app ───────────────────────────────────────────────────────────────────────────────────────────
  const CA = () => window.CCApp;
  function claude(id, o) {
    const S = { o },
      rows = (o.rows || []).map((r) => (typeof r === 'string' ? { tool: r.replace(/\s*·\s*/, ' ') } : r));
    at(o.from);
    (o.zoom || []).forEach((z) => at(z[0]));
    rows.forEach((r) => {
      (r.marks || []).forEach((m) => at(m[1]));
      r.until != null && at(r.until);
    });
    const r = mk(
      id,
      { ...o, zoom: o.zoom || null },
      `<div class="ccx"></div>${stripHTML(o)}`,
      (t, $, s) => {
        const el = $('.ccx'),
          st = state(t);
        strips(o, $, t);
        return camera(el, t, o.state ? o.state(t, st) || st : st, S, s);
      },
      {
        drift: false,
        mood: { plate: 0.6, grains: 0.6, field: 0.3, dim: 0.45 },
        setup: ($, s) => {
          const el = $('.ccx');
          CA().mount(el, {
            active: true,
            ...(o.side ? { side: { pinned: o.side.map((x, i) => ({ t: x, sel: !i })), groups: [] } } : {}),
            ...o.mount,
          });
          if (hasPane(o)) el.querySelector('.cca-bp-page').insertAdjacentHTML('afterbegin', PANE);
          S.long = B.asks.some((p) => p.text.length > 240);
          S.Z = keysOf(o, B, s, S.long).map((z) => keyOf(z, S.long));
        },
      },
    );
    const B = beats(o, r.b, r.t0);
    agentSounds(o, B);

    const im = o.images || [],
      files = (o.files || []).map((f) => (typeof f === 'string' ? { name: f } : f)),
      thumbs = files.filter((f) => f.thumb).map((f) => f.thumb),
      pics = im.length ? im : rows.some((x) => x.media) ? [] : thumbs,
      html = (x, a) =>
        tags(x).replace(NUM, (m, n) => `<span data-tkat="${f2(a + 0.25, 3)}"><span>${n}</span>${L.tickHTML(n)}</span>`),
      words = (x, a) => (t) => ({ text: html(x, a), stream: !/\{/.test(x), p: CA().ramp(t, a, Math.max(0.7, x.length / 80)) }),
      k = (t, a, d) => CA().ramp(t, a, d),
      T = [];
    // the thread, in the order it happened: [when, kind, the name the zoom knows it by, what it is at t]
    B.asks.forEach((p) =>
      T.push([p.z, 'user', 'sent', (t) => ({ user: p.text, ...(p.attach ? { images: p.attach } : {}), p: k(t, p.z, 0.45) })]),
    );
    rows.forEach((x, i) => {
      const a = B.row(i),
        as = 'row:' + i,
        z = x.until != null ? at(x.until) : Math.min(a + 1.6, i + 1 < rows.length ? B.row(i + 1) - 0.1 : Infinity);
      if (x.tool != null) {
        const [o1, o2] = Array.isArray(x.open) ? x.open.map(at) : [a + 0.15],
          open = (t) => k(t, o1, 0.7) * (o2 != null ? 1 - k(t, o2, 0.5) : 1);
        T.push([
          a,
          'tool',
          as,
          (t) => ({ tool: x.tool, done: t >= z, ...(x.detail ? { detail: x.detail, open: open(t) } : {}), p: k(t, a, 0.5) }),
        ]);
      } else if (x.text != null) T.push([a, 'text', as, words(x.text, a)]);
      else if (x.media) {
        // the room opens with the call that asks for the pictures; they wait as points and arrive by the scan
        const q = rows.slice(0, i).findLastIndex((y) => y.tool != null),
          in0 = Math.max(Math.min(q >= 0 ? B.row(q) + 0.15 : a, a - 0.5), a - 3.5);
        T.push([a, 'media', as, (t) => ({ ...x, p: k(t, in0, 1.6), scan: { at: x.media.map((m, j) => a + j * 0.15) } })]);
      } else if (x.files) T.push([a, 'files', as, (t) => ({ ...x, p: k(t, a, 0.5) })]);
    });
    const in1 = Math.min(B.img(0) - 0.6, rows.length ? B.row(rows.length - 1) + 0.25 : Infinity);
    for (let i = 0; i < pics.length; i += 3) {
      const g = pics.slice(i, i + 3),
        scan = { at: g.map((x, j) => B.img(i + j)) };
      T.push([
        B.img(i),
        'media',
        'images',
        (t) => ({ media: g, ...(o.ratio ? { ratio: o.ratio } : {}), p: k(t, in1, 1.6), scan }),
      ]);
    }
    if (files.length)
      T.push([B.file(0), 'files', 'files', (t) => ({ files: files.map((f) => f.name), p: k(t, B.file(0), 0.5) })]);
    if (o.reply) T.push([B.rep, 'text', 'reply', words(o.reply, B.rep)]);
    T.sort((p, q) => p[0] - q[0]);
    const N = { prompt: 'composer', preview: 'browser' },
      count = {};
    T.forEach(([, kind, as]) => {
      const v = `${kind}:${(count[kind] = (count[kind] ?? -1) + 1)}`;
      N[as] = N[as] && as === 'images' ? `${N[as]}+${v}` : v;
    });
    Object.assign(S, { N, rows, B });

    function state(t) {
      const items = T.map((x) => x[3](t));
      const R = typeof o.right === 'function' ? o.right(t) : o.right || {},
        pv = hasPane(o) ? (B.open ? 1 : k(t, B.pv, 0.8)) : 0,
        md = typeof o.model === 'string' ? { name: o.model } : o.model;
      const st = {
        t,
        items,
        composer: composer(t),
        right: {
          // its panel shows only when something in it matters, or the window is seen whole
          k: o.right || o.tasks || files.length || (o.zoom && !o.zoom.length) ? 1 : 0,
          context: 0.3,
          ...(o.tasks ? { tasks: o.tasks.map((n, i) => ({ name: n, p: k(t, r.b('tasks', 0.6, i, 0.25), 0.5) })) } : {}),
          outputs: files.map((f, i) => ({ name: f.name.split('/').pop(), p: k(t, B.file(i) + 0.1, 0.5) })),
          ...R,
        },
        ...(o.session ? { title: o.session } : {}),
        ...(md ? { model: md } : {}),
      };
      if (o.menu) {
        const M = CA().MODELS,
          V = CA().LEVELS,
          ix = (n) => (M.includes(n) ? M.indexOf(n) : M.length + V.indexOf(n));
        let h = ix((md || {}).name || M[0]);
        (o.menu.pick || []).forEach((p) => (h += (ix(p[1]) - h) * CA().ease(k(t, at(p[0]) - 0.1, 0.6))));
        st.menu = {
          open: k(t, at(o.menu.at), 0.45) * (o.menu.until != null ? 1 - k(t, at(o.menu.until), 0.4) : 1),
          model: (md || {}).name,
          level: (md || {}).level,
          hover: h,
        };
      }
      if (pv) {
        st.browser = { k: pv, url: o.previewTitle || o.url || 'index.html', tab: o.previewTab };
        st.thread = B.open || pv >= 1 ? colFor(733) : colFade(t, B.pv, 0.8);
      }
      return st;
    }
    function composer(t) {
      const p = B.asks.find((q) => t < q.z) || B.asks[B.asks.length - 1],
        busy = (a, z) => k(t, a + 0.2, 0.3) * (z == null ? 1 : 1 - k(t, z + 1.2, 0.3)),
        fin = o.reply ? B.rep : im.length ? B.img(im.length - 1) : null,
        run = B.asks.length
          ? busy(B.asks[B.asks.length - 1].z, fin)
          : rows.length
            ? 1 - (fin != null ? k(t, fin + 1.2, 0.3) : 0)
            : 0;
      if (o.next && t >= at(o.next.at) - 0.6 && !(o.talk && t >= at(o.talk.at) - 0.5)) {
        const a = at(o.next.at),
          z = at(o.next.send);
        return {
          running: 1,
          mode: t < z ? 'typing' : undefined,
          text: o.next.text,
          typed: k(t, a, 1) && CA().typedAt(t, a, o.next.text, 26),
          from: a,
          cps: 26,
          textK: 1 - k(t, z, 0.15),
          queued: { text: o.next.text, p: k(t, z, 0.45) },
        };
      }
      if (o.talk && t >= at(o.talk.at) - 0.5) {
        const a = at(o.talk.at),
          z = o.talk.until != null ? at(o.talk.until) : a + o.talk.text.length / 22;
        return {
          running: run,
          mode: 'dictating',
          dictate: k(t, a - 0.5, 0.45),
          text: o.talk.text,
          typed: k(t, a, z - a),
          level: 0.4 + 0.5 * Math.abs(Math.sin(t * 2.3)),
        };
      }
      if (!p) return { running: run };
      if (t >= p.z)
        return {
          text: p.text,
          textK: 1 - k(t, p.z, 0.15),
          maxLines: 17,
          cps: 30,
          running: run,
          ...(t < p.z + 0.6 ? { placeholder: '' } : {}),
        };
      const d = Math.max(0.5, p.z - 0.25 - p.a),
        paste = pasted(p.text, d),
        cps = paste ? 400 : p.text.length / d,
        z = p.a + p.text.length / cps;
      // pasted: the box then opens to its last line
      if (paste && t > z + 0.1) return { text: p.text, cps: lerp(400, 12, ease(t, z + 0.1, z + 0.7)), maxLines: 17, caret: true };
      return {
        mode: t < p.a - 0.5 ? undefined : 'typing',
        text: p.text,
        cps,
        from: p.a,
        typed: CA().typedAt(t, p.a, p.text, cps),
        maxLines: 17,
        chips: (p.attach || []).map((x, i) => ({
          label: `image ${i + 1}`,
          thumb: (F.MEDIA[x] || {}).still || x,
          p: k(t, p.a - 0.6 + i * 0.08, 0.4),
        })),
      };
    }
    return r;
  }
  const hasPane = (o) => !!(o.preview || o.previewPage);
  const colFor = (left) => ({ w: Math.min(736, left - 382), cw: Math.min(768, left - 376) });
  /** The thread's column fades out and back as the pane opens, so no line breaks anew on screen. */
  const colFade = (t, a, d) => {
    const k = CA().ramp,
      m = a + 0.25 * d;
    if (t < m) return { k: 1 - k(t, a, 0.25 * d) ** 2 };
    return { w: colFor(733).w, k: 1 - (1 - k(t, m, 0.5 * d)) ** 2 };
  };
  const PANE =
    '<div class="agpane"><img class="bg" alt=""><div class="pp"><img class="a" alt=""><img class="b" alt=""></div></div>';
  /** A page in the app's browser: its full still underneath (previewPage), the live clip over its first screen; it scrolls on previewScroll. */
  function pane(el, t, o, cuts) {
    let y = o.previewY || 0;
    (o.previewScroll || []).forEach((p) => (y = lerp(y, p[1], ease(t, at(p[0]), at(p[0]) + (p[2] ?? 1.4)))));
    set(el, 'transform', y ? `translateY(${f2((-y * el.clientWidth) / 1920, 2)}px)` : '');
    const bg = el.querySelector('.bg');
    set(bg, 'display', o.previewPage ? '' : 'none');
    set(el.querySelector('.pp'), 'display', cuts ? '' : 'none');
    return all(o.previewPage ? F.frame(bg, o.previewPage, 0) : null, F.pair(el.querySelector('.pp'), t, cuts));
  }

  /** The rect a window part needs to stand in so it takes `fill` of the frame's width, inside the window. */
  function fitR(r, z, C) {
    const a = WIN.h / WIN.w;
    let w = (r.w * WIN.w) / (z.fill * 1920),
      h = w * a;
    if (h < r.h * 1.14 + 40) {
      h = r.h * 1.14 + 40;
      w = h / a;
    }
    const fw = (w * 1920) / WIN.w,
      fh = (h * 1080) / WIN.h;
    let cx = r.x + r.w / 2 - (z.fx - 0.5) * fw,
      cy = r.y + r.h / 2 - (z.fy - 0.5) * fh;
    if (fw <= C.W) cx = clamp(cx, fw / 2, C.W - fw / 2);
    if (fh <= C.H) cy = clamp(cy, fh / 2, C.H - fh / 2);
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  /** The thread: its newest part, in letters large enough to read, following as more comes. */
  function threadR(el, z) {
    const C = el._cca,
      c = CA().rectWin(el, 'composer'),
      it = C.itemCache.filter((x) => x && x.el.style.display !== 'none'),
      l = it.length && CA().rectWin(el, it[it.length - 1].el);
    if (!c) return null;
    const H = z.cam ? 640 : (z.h ?? 580),
      y1 = clamp(l ? l.y + l.h + 0.42 * H : 0, 50 + H, Math.max(50 + H, c.y - 18)),
      h = (H * WIN.h) / 1080,
      w = h * 1.5,
      cx = c.x + c.w / 2 + (z.cam ? 0.085 * ((H * 1920) / 1080) : 0);
    return { x: cx - w / 2, y: y1 - H / 2 - h / 2, w, h };
  }
  function camera(el, t, st, S, s) {
    const { o, Z, N, rows, B } = S,
      C = el._cca,
      A0 = CA(),
      ps = [];
    if (hasPane(o)) {
      const p = el.querySelector('.agpane');
      set(p, 'width', C.W - 733 + 'px');
      ps.push(pane(p, t, o, cutsOf(o.preview, B.open ? s.from : B.pv)));
    }
    const part = (z) => (z.tg === 'thread' ? null : String(N[z.tg] || z.tg)),
      win = (z) => {
        if (z.tg === 'thread') return threadR(el, z);
        const r = union(
          part(z)
            .split('+')
            .map((n) => A0.rectWin(el, n)),
        );
        return r ? fitR(r, z, C) : threadR(el, { ...z, h: 640 }); // not there yet: the thread it will come into
      },
      WHOLE = { x: -C.X / C.S, y: -C.Y / C.S, w: 1920 / C.S, h: (C.band.top - 2) / C.S };
    let zoom;
    if (Z.length) {
      ps.push(A0.draw(el, { ...st, zoom: undefined }));
      const rect = (z) => (z && z.tg && win(z)) || WHOLE,
        // a slow push and a little sway, so a waiting window is never a frozen frame
        live = (r, a) => {
          const w0 = r === WHOLE,
            k = 1 + (w0 ? 0.0018 : 0.005) * clamp(t - a, 0, 12),
            q = w0 ? 0.35 : 1,
            cx = r.x + r.w / 2 + 8 * q * Math.sin(t * 0.45),
            cy = r.y + r.h / 2 + 5 * q * Math.sin(t * 0.33 + 1);
          return { x: cx - r.w / k / 2, y: cy - r.h / k / 2, w: r.w / k, h: r.h / k };
        };
      let i = -1;
      Z.forEach((z, j) => t >= z.a - 1e-6 && (i = j));
      const c = Z[i],
        p = Z[i - 1],
        e = c ? A0.ease(A0.ramp(t, c.a, c.dur ?? (c.tg ? (i ? 0.9 : 1) : 0.8))) : 1,
        a = live(rect(p), p ? p.a : s.from),
        b = live(rect(c), c ? c.a : s.from);
      zoom = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), w: lerp(a.w, b.w, e), h: lerp(a.h, b.h, e), k: 1, max: 3.6 };
    } else {
      // the whole window, coming a little closer
      const k = 1 + 0.03 * F.sine(t, s.from, s.to);
      set(el, 'transformOrigin', '1010px 700px');
      set(el, 'transform', `scale(${f2(k, 5)})`);
    }
    const plane = el.querySelector('.cca-view');
    L.lens.flat(plane);
    ps.push(A0.draw(el, { ...st, zoom }));
    // a narrower column sets its pictures smaller: measured anew while the pane is open
    if (hasPane(o)) C.itemCache.forEach((c) => c && c.kind === 'media' && (c.h = {}));
    // a number rolls in, then it is plain text again: its moving parts would keep the rows round it soft under the zoom
    el.querySelectorAll('[data-tkat]').forEach((h) => {
      const a = +h.dataset.tkat,
        on = t < a + 0.6;
      set(h.firstChild, 'display', on ? 'none' : '');
      set(h.lastChild, 'display', on ? '' : 'none');
      if (on) L.tick(h.lastChild, t, a);
    });
    if (!Z.length) return all(ps);

    const cam = C._cam || { z: 1, tx: 0, ty: 0 },
      onStage = (r) =>
        r && {
          x: (C.X + r.x * C.S) * cam.z + cam.tx,
          y: (C.Y + r.y * C.S) * cam.z + cam.ty,
          w: r.w * C.S * cam.z,
          h: r.h * C.S * cam.z,
        },
      box = (z) =>
        onStage(
          z.tg === 'thread'
            ? threadR(el, z)
            : union(
                part(z)
                  .split('+')
                  .map((n) => A0.rectWin(el, n)),
              ),
        ) ||
        onStage(threadR(el, z)) || { x: 760, y: 440, w: 400, h: 200 };
    const marked = rows.map((x, i) => x.marks && marks(el, t, x, B, i));
    // a long prompt taken apart: the focus goes from phrase to phrase inside its box
    const racks = (z) => {
      const m = /^row:(\d+)$/.exec(z.tg),
        q = m && marked[+m[1]];
      return q ? q.map(([a, e]) => [a, onStage(A0.rectWin(el, e)) || box(z)]) : [];
    };
    const LP = L.lens(plane, t, {
      fx: el,
      beats: lensBeats(Z, box, racks).map((b, i) => ({
        ...b,
        keep: b.racks.length && Z.some((z) => racks(z).length) ? b.at : undefined,
      })),
    });
    return all(ps, LP.ready);
  }
  /** The named phrases of a row's detail light up on their words; when its pictures come back the text steps aside. */
  function marks(el, t, x, B, i) {
    const pre = [...el.querySelectorAll('.cca-det pre')].find((e) => e._src === x.detail || e.textContent === x.detail);
    if (!pre) return null;
    if (!pre._mk) {
      let h = esc(x.detail);
      x.marks.forEach((m, j) => {
        if (!h.includes(esc(m[0]))) console.warn('not in the prompt: ' + m[0]);
        h = h.replace(esc(m[0]), `<mark class="mk mk${j}">${esc(m[0])}</mark>`);
      });
      pre._src = x.detail;
      pre._mk = 1;
      pre.innerHTML = h;
    }
    if (x.until != null) {
      const q = ease(t, at(x.until) - 0.2, at(x.until) + 0.4);
      set(pre, 'opacity', q ? f2(1 - 0.8 * q, 3) : '');
      set(pre, 'filter', q ? `blur(${f2(3.2 * q, 2)}px)` : '');
    }
    return x.marks.map((m, j) => {
      const e = pre.querySelector('.mk' + j),
        a = at(m[1]);
      if (e) e.style.setProperty('--k', f2(ease(t, a, a + 0.35), 3));
      return [a, e || pre];
    });
  }

  // ── the Codex window ─────────────────────────────────────────────────────────────────────────────────────────────────
  const CXW = 1680,
    CXK = WIN.w / CXW,
    CXH = WIN.h / CXK;
  function codex(id, o) {
    const rows = (o.rows || []).map((r) => (typeof r === 'string' ? r.replace(/\s*·\s*/, ' ') : r.tool || r.text || '')),
      asks = o.prompts || (o.prompt ? [{ text: o.prompt, attach: o.attach }] : []),
      pics = o.images || [];
    at(o.from);
    const shot = (c, n) => (n ? `<div class="esh ${c}">${'<i><img alt=""></i>'.repeat(n)}</div>` : ''),
      msgs = `${asks.map((p, i) => `${shot('s' + i, (p.attach || []).length)}<p class="u u${i}">${esc(bare(p.text))}</p>`).join('')}${rows.map((x, i) => `<p class="r k${i}">${esc(x)}</p>`).join('')}${shot('back', pics.length)}<p class="a cx-a"></p>`,
      att = asks
        .map((p, i) =>
          (p.attach || []).length ? `<span class="catt t${i}">${p.attach.map(() => '<i><img alt=""></i>').join('')}</span>` : '',
        )
        .join('');
    let h = window.CX.window({
      title: o.session,
      url: o.previewTitle || o.url || 'index.html',
      ...(o.previewTab ? { tabs: [o.previewTab] } : {}),
      ph: 'Work with Codex',
      msgs,
    });
    h = h
      .replace('<span class="tx cx-tx">', `${att}<span class="tx cx-tx">`)
      .replace(/<div class="cx-view">.*?<\/div>/, `<div class="cx-view">${PANE}</div>`);
    const S = {};
    const r = mk(
      id,
      { ...o, zoom: o.zoom || null },
      `<div class="lensp"><div class="lz"><div class="cxw" style="height:${f2(CXH, 2)}px">${h}</div></div></div>${stripHTML(o)}`,
      draw,
      {
        drift: false,
        mood: { plate: 0.6, grains: 0.6, field: 0.3, dim: 0.45 },
        setup: ($, s) => {
          // the Codex window is read whole: it only moves where you say so
          S.Z = o.zoom ? keysOf(o, B, s).map((z) => keyOf({ lens: false, ...z }, false)) : [];
        },
      },
    );
    const B = beats(o, r.b, r.t0);
    agentSounds({ ...o, files: [] }, B);
    const SEL = {
      prompt: '.cx-box',
      reply: '.cx-a',
      preview: '.cx-web',
      images: '.back',
      thread: '.cx-chat',
      sent: '.u' + (asks.length - 1),
    };

    function draw(t, $, s) {
      const X = window.CX,
        cx = $('.cx'),
        ps = [];
      strips(o, $, t);
      // what is typed
      const cur = B.asks.findIndex((p, i) => t < p.z && t >= (i ? Math.min(p.a - 0.4, B.asks[i - 1].z + 0.35) : -Infinity)),
        p = B.asks[cur],
        tx = cx.querySelector('.cx-tx');
      let txt = '';
      if (p && t >= p.a) {
        const c = L.typeFx.text(p.text, t, (j) =>
          j ? L.typeFx.lin(p.text.length, p.a, Math.max(0.25, p.z - 0.15 - p.a))(j) : p.a,
        );
        txt = L.typeFx.field(c.s, t, c.at, { h: c.h, full: p.text });
      }
      if (tx._h !== txt) tx.innerHTML = tx._h = txt;
      set(cx.querySelector('.cx-ph'), 'display', txt ? 'none' : '');
      const last = B.asks[B.asks.length - 1],
        busy = last && t >= last.z && t < B.end + 1.2;
      if (last && t >= last.z) X.busy(cx, t, last.z, Math.max(B.end + 1.2, last.z + 1), {});
      else X.send(cx, txt ? 'send' : 'voice');
      // its pictures sit on the composer, then go up with the message
      B.asks.forEach((q, i) => {
        const a = (q.attach || []).length,
          up = t >= q.z,
          k = expo(t, q.z, q.z + 0.35),
          e = $('.u' + i),
          m = a && $('.s' + i),
          c = a && $('.catt.t' + i);
        for (const x of [e, m])
          if (x) {
            set(x, 'display', up ? '' : 'none');
            set(x, 'opacity', f2(k, 3));
            set(x, 'transform', `translateY(${f2((1 - k) * 10, 1)}px)`);
          }
        if (!a) return;
        const in0 = i ? Math.max(B.asks[i - 1].z + 0.05, q.a - 0.5) : Math.min(q.a - 0.5, s.from + 0.15);
        vis(c, t >= in0 && t < q.z);
        q.attach.forEach((key, j) => {
          const g = expo(t, in0 + j * 0.08, in0 + 0.45 + j * 0.08),
            th = c.children[j];
          set(th, 'opacity', f2(g, 3));
          set(th, 'transform', `translateY(${f2((1 - g) * 14, 1)}px)`);
          if (t >= in0 && t < q.z) ps.push(F.frame(th.firstChild, key, 0));
          if (up) ps.push(F.frame(m.children[j].firstChild, key, 0));
        });
      });
      X.rows(
        cx,
        t,
        rows.map((x, i) => [$('.r.k' + i), B.row(i)]),
      );
      if (pics.length) {
        const e = $('.back');
        set(e, 'display', t >= B.img(0) - 0.8 ? '' : 'none');
        pics.forEach((key, i) => {
          ps.push(
            F.frame(e.children[i].firstChild, key, 0),
            L.scanReveal(e.children[i], t, { gen: B.img(0) - 0.8, at: B.img(i), seed: i + 3, r: 12 }),
          );
        });
      }
      const ra = cx.querySelector('.cx-a');
      if (o.reply && t >= B.rep) X.stream(ra, bare(o.reply), t, B.rep, 60);
      set(ra, 'display', o.reply && t >= B.rep ? '' : 'none');
      // a long thread moves up under the composer
      const chat = cx.querySelector('.cx-chat'),
        top = cx.querySelector('.cx-box').offsetTop,
        kids = [...chat.children].filter((e) => !e.classList.contains('cx-box') && e.style.display !== 'none'),
        end = kids.length ? kids[kids.length - 1] : null,
        first = chat.firstElementChild;
      set(first, 'marginTop', '0px');
      const over = end ? end.offsetTop + end.offsetHeight + 26 - top : 0;
      if (over > 0) set(first, 'marginTop', f2(-over, 1) + 'px');
      if (X.spin) X.spin(cx, t);
      if (hasPane(o)) ps.push(pane($('.agpane'), t, o, cutsOf(o.preview, B.open ? s.from : B.pv)));

      const k = CXK * (1 + 0.006 * ease(t, s.from, s.to)),
        inner = { x: 960 - (CXW / 2) * k, y: 540 - (CXH / 2) * k, s: k },
        box = (z) => {
          const e = $(SEL[z.tg] || (/^row:/.test(z.tg) ? '.r.k' + z.tg.slice(4) : z.tg));
          if (!e || !e.offsetWidth) return undefined;
          const q = $('.cxw').getBoundingClientRect(),
            b = e.getBoundingClientRect(),
            u = CXW / q.width;
          return {
            x: inner.x + (b.left - q.left) * u * k,
            y: inner.y + (b.top - q.top) * u * k,
            w: b.width * u * k,
            h: b.height * u * k,
          };
        };
      const V = S.Z.length
        ? L.lens.view(
            t,
            S.Z.map((z) => [z.a, z.tg ? box(z) : null, { fill: z.fill, fx: z.fx, fy: z.fy, dur: z.dur }]),
            { bounds: { x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h } },
          )
        : null;
      L.lens.apply($('.lz'), V, { inner });
      const LP = L.lens($('.lensp'), t, {
        fx: $('.lensp').parentElement,
        beats: V ? lensBeats(S.Z, (z) => V.map(box(z)) || { x: 760, y: 440, w: 400, h: 200 }) : [],
      });
      return all(ps, LP.ready);
    }
    return r;
  }

  // ── 4 · settings and dialogs: one click a word ───────────────────────────────────────────────────────────────────────
  const PTR2 =
    '<svg class="dgptr" viewBox="0 0 34 48" aria-hidden="true"><path d="M3 2V37l8.500-8 6 14 5.300-2.200-5.900-13.800H28z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>';
  const DW = 1016,
    DH = 700;
  /** An app's settings fill the frame; the pointer clicks through them on the words, a dialog opens, a name is typed, its button is pressed.
      o: { title: 'Settings', nav: ['General', 'Connectors', …], page: 'Connectors', sub, button: 'Browse connectors',
          dialog: { title, hint, type: 'the name typed', result: { name, text, icon: media }, ok: 'Connect', done: 'Connected' }
                  | { title, fields: [['Name', 'value'], ['URL', 'value']], ok: 'Add' }
          at: { title, page, button, fields: [], ok, done }, strip: [phrase, 'takes about {30} seconds', until] } */
  K.dialog = (id, o) => {
    const g = o.dialog || {},
      res = g.result || (g.type ? { name: g.type } : null),
      nav = o.nav || ['General', 'Account', o.page || 'Connectors'],
      icon = (r) => `<span class="ic">${r && r.icon ? '<img alt="">' : `<b>${esc(((r && r.name) || '?')[0])}</b>`}</span>`,
      fields = g.fields || [];
    const r = mk(
      id,
      o,
      `<div class="dgz" data-ui><div class="cnw">
        <div class="nav"><h3>${esc(o.title || 'Settings')}</h3>${nav.map((n) => `<p${n === o.page ? ' class="pg0"' : ''}>${esc(n)}</p>`).join('')}</div>
        <div class="bod"><h4>${esc(o.page || '')}</h4><p class="sub">${esc(o.sub || '')}</p>${o.button ? `<span class="add">${esc(o.button)}</span>` : ''}
          ${res ? `<div class="li">${icon(res)}<span class="nm">${esc(res.name)}</span><span class="cs">${esc(g.done || 'Connected')}</span></div>` : ''}</div>
        <div class="dim"></div>
        <div class="dlg"><h5>${esc(g.title || o.button || '')}</h5>
          ${
            fields.length
              ? `${fields.map((f, i) => `<label>${esc(f[0])}</label><div class="in i${i}"><span class="v"></span><span class="ph">${esc(f[0])}</span></div>`).join('')}<div class="btns"><span class="no">Cancel</span><span class="cb">${esc(g.ok || 'Add')}</span></div>`
              : `<div class="in i0"><span class="v"></span><span class="ph">${esc(g.hint || 'Search')}</span></div><div class="res">${icon(res)}<span class="tx"><span class="nm">${esc((res || {}).name || '')}</span><span class="ds">${esc((res || {}).text || '')}</span></span><span class="cb"><span class="c0">${esc(g.ok || 'Connect')}</span><span class="c1">${esc(g.done || 'Connected')}</span></span></div>`
          }</div>
        ${PTR2}</div></div>${stripHTML(o)}`,
      (t, $, s) => {
        const { tS, tC, tB, tK, tI, T } = B,
          z = $('.dgz'),
          cw = $('.cnw');
        strips(o, $, t, person(o, s.from, s.to) ? 1006 : 960);
        // the camera: centred, then a little towards what is clicked
        const R = [
          [s.from, 508, 350, 1.42],
          [tC, 420, 350, 1.48],
          [tB - 0.25, 560, 350, 1.48],
          [tB + 0.35, 508, 350, 1.48],
        ];
        let v = R[0].slice(1);
        for (const q of R.slice(1)) v = v.map((x, i) => lerp(x, q[i + 1], ease(t, q[0], q[0] + 1.05)));
        const k = v[2] * (1 + 0.0015 * Math.max(0, t - s.from)),
          fit = (c, f, w) => clamp(f / 2 - c * k, Math.min(0, f - w * k), Math.max(0, f - w * k));
        set(z, 'transform', `translate(${f2(fit(v[0], 1920, DW), 4)}px,${f2(fit(v[1], 1080, DH), 4)}px) scale(${f2(k, 7)})`);
        // painted once at the size it is read at, then only moved
        const dlg = $('.dlg'),
          ptr = $('.dgptr');
        L.lens.lift(dlg, z, 'cnw lifted', DW, DH);
        L.lens.lift(ptr, z, 'cnw lifted', DW, DH);
        L.lens.hold(cw, 1.7);

        $('.pg0') && $('.pg0').classList.toggle('on', t >= tC + 0.1);
        $('.nav h3').classList.toggle('on', t >= tS && t < tC);
        $('.add') && $('.add').classList.toggle('on', t >= tB - 0.1 && t < tB + 0.4);
        const kin = ease(t, tB + 0.25, tB + 0.55),
          q = kin * (1 - ease(t, tI, tI + 0.35)),
          m = 1 + (lerp(1.66, 1.74, ease(t, tB + 0.6, tB + 1.65)) / k - 1) * kin;
        const O = [
          [tB, 0.5, 0.5],
          [tB + 0.6, 0.48, 0.42],
          [tK - 0.6, 0.74, 0.72],
        ].reduce((a, p) => (a ? [1, 2].map((i) => lerp(a[i - 1], p[i], ease(t, p[0], p[0] + 1.05))) : p.slice(1)), null);
        set($('.dim'), 'opacity', f2(0.85 * q, 3));
        set(dlg, 'opacity', f2(q, 3));
        vis(dlg, q > 0.001);
        const bl = q > 0.01 ? `blur(${f2(1.8 * q, 2)}px)` : '';
        set($('.nav'), 'filter', bl);
        set($('.bod'), 'filter', bl);
        L.lens.dlg(dlg, -50 + (1 - kin) * 3, (0.97 + 0.03 * kin) * m, O, 2);

        // what is typed, and the button
        const F0 = fields.length ? fields.map((f) => f[1]) : [g.type || ''];
        F0.forEach((x, i) => {
          const a = T[i],
            d = Math.min(0.7, 0.07 * x.length),
            n = t < a ? 0 : Math.min(x.length, Math.floor(((t - a) / d) * x.length) + 1),
            e = $('.i' + i),
            w = e.querySelector('.v');
          if (w.textContent !== x.slice(0, n)) w.textContent = x.slice(0, n);
          set(e.querySelector('.ph'), 'display', n ? 'none' : '');
          e.classList.toggle('foc', t >= a - 0.2 && t < (T[i + 1] ?? tK - 0.2));
        });
        const row = $('.res'),
          cb = $('.cb'),
          li = $('.li');
        if (row) set(row, 'opacity', f2(ease(t, T[0] + 0.4, T[0] + 0.65), 3));
        cb.classList.toggle('press', t >= tK && t < tK + 0.3);
        cb.classList.toggle('done', !fields.length && t >= tK + 0.35);
        if (li) set(li, 'opacity', f2(ease(t, tI, tI + 0.35), 3));

        // the pointer, on the dialog's own scale while it is open
        const w = dlg.offsetWidth || 700,
          h = dlg.offsetHeight || 263,
          x0 = DW / 2 - w / 2,
          y0 = DH / 2 - h / 2,
          pt = (e, a, b) => [x0 + e.offsetLeft + e.offsetWidth * a, y0 + e.offsetTop + e.offsetHeight * b],
          at0 = (e, a, b) => [
            e.offsetLeft + e.parentElement.offsetLeft + e.offsetWidth * a,
            e.offsetTop + e.parentElement.offsetTop + e.offsetHeight * b,
          ],
          nv = $('.pg0') ? at0($('.pg0'), 0.45, 0.6) : [140, 370],
          ad = $('.add') ? at0($('.add'), 0.5, 0.55) : [860, 52],
          inp = F0.map((x, i) => pt($('.i' + i), 0.3, 0.5)),
          ok = pt(cb, 0.45, 0.6),
          pp = L.pointer(ptr, t, [
            [s.from, 600, 520],
            ...(tS > s.from + 0.3 && tS < tC - 0.2 ? [[tS, 130, 60]] : []),
            [tC, ...nv, 1],
            [tB, ...ad, 1],
            ...inp.map((p, i) => [i ? T[i] - 0.15 : tB + 0.55, ...p, 1]),
            [Math.max(tK - 0.3, T[T.length - 1] + 0.3), ...ok],
            [tK, ...ok, 1],
            [tI + 0.3, 700, 560],
            [tI + 1.8, 640, 600],
          ]);
        if (pp) {
          const ox = x0 + w * O[0],
            oy = y0 + h * O[1],
            on = t >= tB + 0.25 && t < tI + 0.35,
            x = on ? ox + m * (pp.x - ox) : pp.x,
            y = on ? oy + m * (pp.y - oy) : pp.y;
          ptr.style.transform = `translate(${f2(x, 1)}px,${f2(y, 1)}px) scale(${f2((1 - 0.12 * pp.press) / k, 4)})`;
        }
        return res && res.icon
          ? all([...document.querySelectorAll(`#${id} .ic img`)].map((im) => F.frame(im, res.icon, 0)))
          : null;
      },
      { drift: false, mood: { plate: 1, grains: 0.7, field: 0.35, dim: 0.2 } },
    );
    const b = r.b,
      B = { tS: b('title', 0.8), tC: b('page', 1.8), tB: b('button', 3) };
    B.T = fields.length
      ? fields.map((f, i) => b('fields', B.tB - r.t0 + 0.7, i, 1.2))
      : [o.at && o.at.type != null ? at(o.at.type) : B.tB + 0.5];
    B.tK = b('ok', B.T[B.T.length - 1] - r.t0 + 1.2);
    B.tI = b('done', B.tK - r.t0 + 1.1);
    [B.tC, B.tB, B.tK].forEach((x) => F.sfx('click', x));
    F.sfx('open', B.tB + 0.25);
    B.T.forEach((a, i) => keySounds(fields.length ? fields[i][1] : g.type || '', a, a + 0.6, true));
    return r;
  };

  // ── 8 · a real file: code, a skill, a level, a config ────────────────────────────────────────────────────────────────
  const KEYS =
    /(?<![\w&])(const|let|function|return|if|else|for|while|import|export|from|class|new|async|await|def|float|vec[234]|uniform|struct|var|public|private|static|void|func)(?!\w)/g;
  /** One line coloured: prose files (md, txt, yaml) by headings, keys, code and sizes; code by keywords, strings and comments. */
  const colour = (s, prose) =>
    prose
      ? /^\s*#+ /.test(s)
        ? `<i class="h">${esc(s)}</i>`
        : esc(s)
            .replace(/^(---|[a-z][\w-]*:)(?=\s|$)/, '<i>$1</i>')
            .replace(/(`[^`]+`|#[0-9a-f]{6,8}\b|[-+]?\d*\.?\d+(?:px|em|ms|vw|s)\b)/gi, '<i>$1</i>')
      : esc(s)
          .replace(/(\/\/.*$|^\s*#.*$)/, '<u>$1</u>')
          .replace(KEYS, '<b>$1</b>')
          .replace(/(&quot;.*?&quot;|'[^']*'|`[^`]*`)/g, '<i>$1</i>');
  /** The file's lines, broken by words at so many columns and hung under their own start; each piece keeps its line's number. */
  const fileLines = (text, cols, prose) =>
    String(text)
      .replace(/\t/g, '  ')
      .replace(/\n$/, '')
      .split('\n')
      .map((raw, i) => {
        const ind = (raw.match(/^\s*(?:- )?/) || [''])[0].replace(/\S/g, ' '),
          out = [];
        let s = raw;
        while (s.length > cols) {
          let cut = s.lastIndexOf(' ', cols);
          if (cut <= ind.length) cut = cols;
          out.push(s.slice(0, cut));
          s = ind + s.slice(cut).trimStart();
        }
        out.push(s);
        const head = prose && /^\s*#+ /.test(raw);
        return out
          .map(
            (p, j) =>
              `<div class="ln0" data-n="${i + 1}"><s>${j ? '' : i + 1}</s><span>${head ? `<i class="h">${esc(p)}</i>` : colour(p, prose) || ' '}</span></div>`,
          )
          .join('');
      })
      .join('');
  /** A real file, and what it makes. o: { file: 'player.js', text | media (a text entry), side: media (what the lines draw),
      lines: [[phrase, first, last, { ring: [x, y, w, h] in % of the side picture, label: 'the spacing' }], …] (1-based), label (before the first),
      note: ['a skill is', 'a small <em>file.</em>'] (the file large, the picture small, two lines on glass under it) }.
      The file scrolls to the lines on their word and they light up. */
  K.code = (id, o) => {
    const src = o.text ?? ((F.MEDIA[o.media] || {}).text || `(add ${o.media} to media.json)`),
      n = src.replace(/\n$/, '').split('\n').length,
      prose = /\.(md|txt|ya?ml)$/i.test(o.file || '') || /^(---|# )/.test(src),
      keys = (o.lines || []).map((l) => ({ a: at(l[0]), x: l[1], y: l[2] ?? l[1], ...(l[3] || {}) }));
    keys.forEach((k) => F.sfx('tick', k.a));
    if (o.label) keys.unshift({ a: at(o.from) - 0.3, x: 0, y: -1, label: o.label });
    const mode = o.note ? 'note' : o.side ? 'side' : 'alone',
      S = {};
    return mk(
      id,
      o,
      `<div class="fileup" data-ui></div>${o.side ? `<div class="filepic" data-pic><div class="fb m"><img class="a" alt=""><img class="b" alt=""></div>${keys.map((k, i) => (k.ring ? `<i class="fring q${i}" style="left:${k.ring[0]}%;top:${k.ring[1]}%;width:${k.ring[2]}%;height:${k.ring[3]}%"></i>` : '')).join('')}</div>` : ''}
        ${keys.map((k, i) => (k.label ? `<p class="flab l${i}">${wordy(`:: ${k.label} ::`)}</p>` : '')).join('')}
        ${o.note ? `<div class="fnote tglass" data-ui><p class="s1">${wordy(o.note[0])}</p><p class="s2">${wordy(o.note[1])}</p></div>` : ''}${stripHTML(o)}`,
      (t, $, s, b) => {
        const el = $('.fileup'),
          doc = $('.doc0'),
          rows = S.rows || (S.rows = [...doc.children]),
          view = doc.parentElement.clientHeight,
          max = Math.max(0, doc.offsetHeight - view + 8);
        F.land(el, t, s.from - 0.3, { z: 220, y: 30, dur: 1 });
        let y = 0,
          cur = -1;
        keys.forEach((k, i) => {
          if (t >= k.a) cur = i;
          const r0 = rows.find((r) => +r.dataset.n === k.x);
          if (k.x) y = lerp(y, clamp((r0 ? r0.offsetTop : 0) - 78, 0, max), ease(t, k.a, k.a + 0.55));
        });
        // read without a line to point at: it scrolls by itself
        if (!(o.lines || []).length) y = Math.min(max, 900) * ease(t, s.from + 0.9, Math.max(s.from + 5.1, s.to - 0.5));
        set(doc, 'willChange', 'transform');
        set(doc, 'transform', `translateY(${f2(-y, 2)}px)`);
        const c = keys[cur];
        if (S.cur !== cur) {
          S.cur = cur;
          rows.forEach((r) => r.classList.toggle('on', !!c && +r.dataset.n >= c.x && +r.dataset.n <= c.y));
        }
        keys.forEach((k, i) => {
          const z = keys[i + 1] ? keys[i + 1].a - 0.3 : Infinity,
            g = $('.fring.q' + i),
            l = $('.flab.l' + i);
          if (l) say(l, t, k.a + 0.1, { leave: z + 0.2 });
          if (!g) return;
          const a = ease(t, k.a + 0.1, k.a + 0.55);
          vis(g, t >= k.a && t < z + 0.3);
          set(g, 'opacity', f2(a * (1 - ease(t, z, z + 0.3)), 3));
          set(g, 'outlineOffset', f2(14 + 30 * (1 - a), 1) + 'px');
        });
        strips(o, $, t);
        if (o.note) {
          const a = b('note', 0.45),
            e = $('.fnote'),
            k = F.pop(e, t, a, o.at && o.at.noteOff != null ? at(o.at.noteOff) : Infinity, { y: 14 });
          if (k) [...e.children].forEach((x, i) => say(x, t, a - 0.2 + i * 0.1));
        }
        if (!o.side) return null;
        F.land($('.filepic'), t, s.from - 0.2, { z: 220, x: 40, dur: 1 });
        return play($('.m'), t, cutsOf(o.side, s.from), 0);
      },
      {
        drift: false,
        mood: { plate: 0.9, grains: 0.8, field: 0.4, dim: 0.2 },
        setup: ($, s) => {
          const cam = person(o, s.from, s.to),
            // beside its picture · with a note · alone (and alone with the person's corner free)
            P = {
              side: [120, 130, 740, 819, 26, 39],
              note: [144, 108, 1080, 864, 28, 42],
              alone: cam ? [144, 108, 1080, 864, 28, 42] : [192, 116, 1536, 848, 28, 42],
            }[mode],
            [x, y, w, h, fs, lh] = P,
            e = $('.fileup');
          e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--fs:${fs}px;--lh:${lh}px`;
          e.innerHTML = `<div class="ftab"><span class="nm">${esc(o.file || 'file')}</span>${mode === 'side' ? '' : `<span class="mt">${n} lines</span>`}</div><div class="fbod"><div class="doc0">${fileLines(src, Math.floor((w - (mode === 'side' ? 116 : 112)) / (fs * 0.6)), prose)}</div></div>`;
          e.classList.toggle('tabbed', mode === 'side');
          // a short file gets a short window: in the middle, or no shorter than the picture beside it
          const need = e.querySelector('.doc0').offsetHeight + 60;
          if (mode === 'alone' && need < h) {
            e.style.height = need + 'px';
            e.style.top = y + (h - need) / 2 + 'px';
          } else if (mode === 'side' && need < h) e.style.height = Math.max(502, need) + 'px';
          const pic = $('.filepic');
          if (pic)
            pic.style.cssText +=
              mode === 'note'
                ? 'left:1256px;top:108px;width:520px;height:293px'
                : 'left:884px;top:130px;width:892px;height:502px';
        },
      },
    );
  };

  // ── 9 · files the work left behind ───────────────────────────────────────────────────────────────────────────────────
  /** A folder window: each picture lands by the scan; then one opens on its word, large, and goes back.
      o: { path: 'my-project › media', items: [{ name, size, thumb, about }], at: { items }, open: [[phrase, 0, 'its line'?], [phrase, null], …],
      pick: [phrase, 0] (the one that is kept: a scan passes over it and its rim stays lit) } */
  K.files = (id, o) => {
    const it = o.items,
      n = it.length,
      cols = Math.min(4, n === 4 ? 2 : n),
      rows = Math.ceil(n / cols),
      gap = 28,
      // three across as in the film; more of them smaller, so the window stays inside the frame
      tw = Math.min((1664 - gap * (cols - 1)) / cols, 536, (((920 - 184 - 64 * rows - 30 * (rows - 1)) / rows) * 536) / 300),
      th = (tw * 300) / 536,
      H = 184 + rows * (th + 60) + (rows - 1) * 30,
      W = Math.max(1100, cols * tw + gap * (cols - 1) + 64),
      X = 960 - (cols * tw + gap * (cols - 1)) / 2,
      Y = 540 - H / 2,
      slot = (i) => [X + (i % cols) * (tw + gap), Y + 110 + Math.floor(i / cols) * (th + 90), tw, th],
      BIG = [218, 72, 1484, 830],
      open = (o.open || []).map((p) => [at(p[0]), p[1] ?? -1, p[2]]),
      pick = o.pick && [at(o.pick[0]), o.pick[1]];
    open.forEach((p) => F.sfx(p[1] >= 0 ? 'open' : 'whoosh', p[0], { gain: -3 }));
    const path = String(o.path || 'files'),
      name = path.split(/\s*[›/]\s*/).pop();
    const r = mk(
      id,
      o,
      `<div class="gmwin" data-window style="left:${f2(960 - W / 2, 1)}px;top:${f2(Y, 1)}px;width:${f2(W, 1)}px;height:${f2(H, 1)}px"><div class="gmbar" data-ui><i></i><i></i><i></i><span class="t">${esc(name)}</span>${name !== path ? `<span>${esc(path)}</span>` : ''}<span class="n">${n} item${n > 1 ? 's' : ''}</span></div></div>
        ${it
          .map((f, i) => {
            const [x, y, w, h] = slot(i);
            return `<div class="gmp p${i}" data-pic><img alt=""></div><p class="gml r${i}" style="left:${f2(x, 1)}px;top:${f2(y + h + 24, 1)}px;width:${f2(w, 1)}px">${wordy(`${f.name}${f.size ? ` · ${f.size}` : ''}`)}</p>`;
          })
          .join(
            '',
          )}${open.map((p, i) => (p[1] < 0 ? '' : `<p class="gmf o${i}">${wordy(p[2] || it[p[1]].about || `<b>${it[p[1]].name}</b>${it[p[1]].size ? ` · ${it[p[1]].size}` : ''}`)}</p>`)).join('')}${stripHTML(o)}`,
      (t, $, s, b) => {
        let k = -1;
        open.forEach((p, i) => t >= p[0] && (k = i));
        const cur = k >= 0 ? open[k][1] : -1,
          prev = k > 0 ? open[k - 1][1] : -1,
          // from the folder it grows out of its place; from one file to the next it is a cut
          q = k >= 0 && !(prev >= 0 && cur >= 0) ? expo(t, open[k][0], open[k][0] + 0.6) : 1,
          row = cur < 0 ? (prev < 0 ? 1 : q) : prev < 0 ? 1 - q : 0,
          w = $('.gmwin');
        set(w, 'opacity', f2(row, 3));
        vis(w, row > 0.001);
        strips(o, $, t);
        open.forEach(
          (p, i) => p[1] >= 0 && say($('.gmf.o' + i), t, p[0] + 0.25, { leave: open[i + 1] ? open[i + 1][0] - 0.3 : Infinity }),
        );
        return all(
          it.map((f, i) => {
            const e = $('.gmp.p' + i),
              a = land(b, s, i),
              up = ease(t, a, a + 0.45),
              A0 = slot(i),
              p0 = prev === i ? BIG : A0,
              p1 = cur === i ? BIG : A0,
              R = p0.map((v, j) => lerp(v, p1[j], q)),
              al = (c) => (c < 0 || c === i ? 1 : 0);
            ['left', 'top', 'width', 'height'].forEach((x, j) => set(e, x, f2(R[j], 1) + 'px'));
            set(e, 'zIndex', cur === i ? '5' : '2');
            set(e, 'opacity', f2(lerp(al(prev), al(cur), q) * up, 3));
            set(
              e,
              'transform',
              `translate(${f2(row * 8 * Math.sin((t - s.from) * 0.7 + i), 1)}px,${f2((1 - up) * 24 + row * 4 * Math.sin((t - s.from) * 0.9 + i * 2), 1)}px) scale(${f2(0.94 + 0.06 * up, 4)})`,
            );
            const g = cur === i && k >= 0 ? 1 + 0.008 * Math.max(0, t - open[k][0]) : 1;
            set(e.firstElementChild, 'transform', g > 1.0001 ? `scale(${f2(g, 4)})` : '');
            const l = $('.gml.r' + i);
            say(l, t, a + 0.2);
            if (t >= a + 0.2) set(l, 'opacity', f2(row < 1 ? clamp((row - 0.93) / 0.07) : 1, 3));
            return all(
              F.frame(e.firstElementChild, f.thumb, 0),
              L.scanReveal(e, t, {
                gen: a - 0.05,
                at: a + 0.25,
                seed: 80 + i,
                r: 14,
                ...(pick && pick[1] === i ? { pick: pick[0], lit: ease(t, pick[0] + 0.05, pick[0] + 0.4) } : {}),
              }),
            );
          }),
        );
      },
      { drift: false, mood: { plate: 0.9, grains: 0.8, field: 0.4, dim: 0.3 } },
    );
    const land = (b, s, i) => {
      const a = b('items', -0.3, i, 0.3);
      return a <= s.from + 0.2 ? s.from - 0.3 + i * 0.3 : a;
    };
    it.forEach((x, i) => F.sfx('scan', Math.max(r.t0, land(r.b, { from: r.t0 }, i) + 0.25), { gain: i ? -5 : 0 }));
    return r;
  };
})();
