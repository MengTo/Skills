/* kit-result.js: the result itself and the story round it.
     the first minute   K.hook (the page, a window, its best moment) · K.objects (live 3D objects in glass, with numbers) ·
                        K.lines (short prompts typed over close-ups) · K.desk (a 3D desk with the page on its screen) ·
                        K.stack (the page's parts in a column, and a new one grows in)
     who and what       K.who and K.board (real work on a tilted wall, one camera) · K.plate (a name) · K.steps · K.recap
     the rest           K.chapter · K.demo · K.numbers · K.say · K.end
   Every look here is glass.css's one glass and L.window's one window; kit-result.css has the sizes. */
(function () {
  'use strict';
  const { at, ease, expo, mj, clamp, lerp, f2, esc, set, vis, all } = F;
  const K = window.K,
    L = window.L,
    I3 = L.icon3d;
  const { mk, pic, title, drawTitle, cutsOf, PRE } = K.parts;
  const X0 = 144; // labels start 144 px in
  const num = (s) => String(s).padStart(2, '0');
  const isList = (v) => Array.isArray(v) && !(typeof v[0] === 'string' && typeof v[1] === 'number'); // a list of beats, not ['phrase', nth]
  const full = (cls = 'm', inner = '') =>
    `<div class="fullp ${cls}p" data-pic><div class="fb full ${cls}"><img class="a" alt=""><img class="b" alt=""></div>${inner}</div>`;
  /** Scenes of this file carry the class kr, so their short chips have the film's size. */
  const scene = (id, o, html, draw, d = {}) => mk(id, o, html, draw, { drift: false, cls: 'kr', ...d });
  const sceneOf = (id) => (window.__film ? window.__film.scenes.find((x) => x.id === id) : null);

  const isClip = (key) => !!(F.MEDIA[key] || {}).n;
  /** F.pair, and a picture that does not move by itself comes closer, k % a second from its own cut. */
  function play(el, t, cuts, k = 0.8) {
    if (!cuts) return null;
    const S = cuts.map((c, j) => F.grid(j && !(c[4] || {}).cut ? F.before(c[0]) - ((c[4] || {}).xf ?? 0.22) / 2 : at(c[0]))),
      i = Math.max(
        0,
        S.findLastIndex((x) => t >= x - 1e-6),
      ),
      z = (img, n) =>
        set(img, 'transform', n >= 0 && !isClip(cuts[n][1]) ? `scale(${f2(1 + (k / 100) * Math.max(0, t - S[n]), 5)})` : '');
    z(el.querySelector('.b'), i);
    z(el.querySelector('.a'), i - 1);
    return F.pair(el, t, cuts);
  }

  // ── glass labels: the sizes the film has ─────────────────────────────────────────────────────────────────────────────
  /** kind: tag (30 px, a few words) · head (a mono line over 58 px) · two (36 px over 64 px) · mono (32 px mono) · bar (40 px) */
  const glass = (kind, cls, html, style = '') => `<div class="tglass kr-g kr-${kind} ${cls}" style="${style}">${html}</div>`;
  /** A label rising 16 px into place in 0.5 s; it leaves by fading, 0.3 s. */
  function show(el, t, a, z = Infinity) {
    if (!el) return 0;
    el._pin = a;
    const on = t >= a - 1e-6 && t < z + 0.3;
    vis(el, on);
    if (!on) return 0;
    const k = expo(t, a, a + 0.5),
      q = ease(t, z, z + 0.3);
    set(el, 'opacity', f2(Math.min(1, k * 1.3) * (1 - q), 3));
    set(L.lens.wc(el), 'transform', `translateY(${f2((1 - k) * 16, 1)}px)`);
    return k * (1 - q);
  }
  /** The same, its lines (.w) arriving word by word. */
  function showWords(el, t, a, z = Infinity) {
    if (!el) return;
    el._pin = a;
    const on = t >= a - 1e-6 && t < z + 0.3;
    vis(el, on);
    if (!on) return;
    const q = ease(t, z, z + 0.3);
    set(el, 'opacity', f2(ease(t, a, a + 0.35) * (1 - q), 3));
    set(L.lens.wc(el), 'transform', `translateY(${f2((1 - expo(t, a, a + 0.6)) * 16 - q * 8)}px)`);
    el.querySelectorAll('.w').forEach((w, i) => F.words(w, t, a + 0.08 + i * 0.12, { leave: z }));
  }

  // ══ 1 · the opening: the page, a window, its best moment, back ═══════════════════════════════════════════════════════
  const PAGES = {}; // a hook's page goes on, on the same clock, in the scenes that name it: K.objects { page: 'the hook' }
  const pageHTML = (o, inner = '') =>
    `<div class="hkp" data-pic data-lens>${L.window({ cls: 'hkw', url: o.url || '', x: 0, y: 0, w: 1920, h: 1132, inner: `<div class="fb m"><img class="a" alt=""><img class="b" alt=""></div><i class="hkveil"></i>` })}${inner}</div>`;
  const tabIn = (id, o) => {
    if (o.tab)
      document
        .querySelector(`#${id} .hkw .twin-bar`)
        .insertAdjacentHTML('beforeend', `<span class="hk-tab">${esc(o.tab)}</span>`);
  };
  /** Full frame → a window (0.95 s) → close, full frame again (1.1 s) → the window (0.9 s). One element, so no cut is seen. */
  function drawPage(root, t, P) {
    const w = root.querySelector('.hkw'),
      fb = root.querySelector('.fb'),
      o = P.o,
      t0 = (P.s || (P.s = sceneOf(P.id)) || { from: at(o.from) }).from;
    const kp = mj(t, P.into, P.into + 1.1),
      kq = mj(t, P.back, P.back + 0.9),
      kb = mj(t, P.out, P.out + 0.95) * (1 - kp) + kp * kq,
      s = lerp(1, 0.86, kb);
    set(
      L.lens.wc(w),
      'transform',
      `translate(${f2((1920 - 1920 * s) / 2)}px,${f2(lerp(-52, (1080 - 1132 * 0.86) / 2, kb))}px) scale(${f2(s, 5)})`,
    );
    const r = f2(27 * kb) + 'px';
    if (w._r !== r) w.style.setProperty('--win-r', (w._r = r));
    set(w._rim || (w._rim = w.querySelector('.twin-rim')), 'opacity', f2(clamp(kb * 2.5), 3));
    if (o.rect !== false) {
      const q = o.rect || [20, 20, 60, 60],
        z = Math.exp(Math.log(100 / q[2]) * kp * (1 - kq)),
        or = (p, d) => f2(d < 100 ? (p / (100 - d)) * 100 : 50);
      set(fb, 'transformOrigin', `${or(q[0], q[2])}% ${or(q[1], q[3])}%`);
      set(fb, 'transform', z > 1.00001 ? `scale(${f2(z, 5)})` : '');
    }
    return F.pair(fb, t, cutsOf(o.media, t0));
  }
  const dim = ($, t, a, b, v = 0.3) => set($('.hkveil'), 'opacity', f2(v * expo(t, a, a + 0.55) * (1 - ease(t, b, b + 0.5)), 3));
  /** o: { media, url, tab (the name on the window's tab), out (it becomes a window), into (close on its best moment, full frame),
          rect: [x, y, w, h] in % of the page, or false when the take itself moves in, back (the window again) } */
  K.hook = (id, o) => {
    const T = ['out', 'into', 'back'].map((k) => (o[k] != null ? at(o[k]) : 1e9));
    T.forEach((x) => x < 1e6 && F.sfx('whoosh', x));
    const P = (PAGES[id] = { id, o, out: T[0], into: T[1], back: T[2] });
    const r = scene(id, o, pageHTML(o), (t, $) => drawPage($('.hkp'), t, P));
    tabIn(id, o);
    return r;
  };

  // ══ 2 · live 3D objects in glass discs, each acting out its number ═══════════════════════════════════════════════════
  const OBJ = {
    day: 'calendar',
    thread: 'thread',
    conversation: 'thread',
    chat: 'thread',
    prompt: 'counter',
    message: 'counter',
    hour: 'hourglass',
    minute: 'hourglass',
    file: 'html',
    page: 'html',
    app: 'appstack',
    client: 'contract',
    deal: 'contract',
    sponsorship: 'contract',
  };
  const kindOf = (label) =>
    (
      String(label || '')
        .toLowerCase()
        .match(/[a-z]+/g) || []
    )
      .map((w) => OBJ[w.replace(/s$/, '')])
      .find(Boolean) || null;
  const aboutHTML = (q) => (q.about ? `<span class="ab">${esc(q.about === true ? 'about' : q.about)}</span> ` : '');
  /** When each item's parts land: w its word, n its number's word, n2 the word after that one. */
  const itemsOf = (items, T, t0) =>
    items.map((x, i) => {
      const q = Array.isArray(x) ? { value: x[0], label: x[1], at: x[2], num: x[3] } : { ...x },
        beat = T && T.items;
      const w =
        q.at != null
          ? at(q.at)
          : isList(beat) && beat[i] != null
            ? at(beat[i])
            : beat != null && !isList(beat)
              ? at(beat) + i * 0.8
              : t0 + 0.35 + i * 0.9;
      const n = q.num != null ? at(q.num) : w,
        next = (F.data.words || []).find((y) => y[1] > n + 1e-3);
      if (q.value != null) F.sfx('tick', n);
      return {
        ...q,
        w,
        n,
        n2: next ? Math.min(next[1], n + 0.6) : n,
        a: w - (q.lead ?? (q.about ? 0.55 : i || q.name ? 0.12 : 0.4)), // before its word: the object has to act the number out on it
        c: q.about ? w - 0.1 : n - 0.3,
      };
    });
  /** The row of discs. low: over the lower left of a page (196 px discs); else over a full-frame picture (204 px). */
  function discs(id, items, low) {
    const n = items.length,
      G = low ? { x: 214, y: 608, s: 196, p: 242, g: 14 } : { x: 168, y: 430, s: 204, p: 280, g: 16 },
      x = (i) => G.x + i * G.p,
      named = items.some((q) => q.name);
    return {
      html:
        (low ? I3.scrimHTML('ob-s', G.x - 64, G.y - 34, named && n === 1 ? 620 : (n - 1) * G.p + G.s + 138, 332) : '') +
        items
          .map((q, i) => {
            const st = `left:${x(i)}px;top:${G.y}px;width:${G.s}px;height:${G.s}px`;
            return (
              (q.media
                ? `<div class="i3 tglass ob${i}" style="${st}" data-pic><img class="cov" alt=""></div>`
                : I3.html('ob' + i, st)) +
              (q.name
                ? I3.chipHTML('on' + i, x(i) + G.s + 24, G.y + G.s / 2 - 26, `<span class="ob-nm">${esc(q.name)}</span>`)
                : '') +
              (q.value != null
                ? I3.chipHTML(
                    'oc' + i,
                    x(i) + G.s / 2,
                    G.y + G.s + G.g,
                    aboutHTML(q) + L.tickHTML(String(q.value), q.label ? ' ' + q.label : '', { cls: 'k' + i }),
                  )
                : '')
            );
          })
          .join(''),
      make: () =>
        items.map((q, i) =>
          q.media
            ? null
            : I3(q.kind || kindOf(q.label) || 'html', {
                el: document.querySelector(`#${id} .ob${i}`),
                seed: 5 + i,
                day: +q.value || undefined, // a calendar's last leaf
                label: q.label,
                ...(q.name ? { cy: 0.49, box: 0.76 } : {}),
              }),
        ),
      draw: (t, $, IC, b) => {
        if (low) I3.scrim($('.ob-s'), t, items[0].a - 0.25, b + 0.1);
        return all(
          items.map((q, i) => {
            const el = $('.ob' + i);
            if (q.name) I3.chip($('.on' + i), t, q.a + 0.18, b);
            if (q.value != null) {
              const c = $('.oc' + i),
                ab = c.querySelector('.ab');
              I3.chip(c, t, q.c, b);
              L.tick($('.k' + i), t, q.n, { leave: b });
              if (ab) set(ab, 'opacity', f2(expo(t, q.c, q.c + 0.45) * (1 - ease(t, b, b + 0.3)), 3));
            }
            if (q.media) {
              I3.pose(el, t, q.a, b);
              return t < q.a || t > b + 0.5 ? null : F.frame(el.firstElementChild, q.media, t - q.a, { pingpong: true });
            }
            const land = q.n2 + 0.06;
            return IC[i].draw(t, {
              a: q.a,
              b,
              flips: [land - 0.39, land - 0.26, land - 0.13, land],
              flipDur: 0.36,
              from: q.w + 0.05,
              value: String(q.value ?? ''),
              at: q.n,
            });
          }),
        );
      },
    };
  }
  /** o: { page: a K.hook's id (its page goes on behind, a little dimmed) or media (a full-frame picture), leave (they all go),
          items: [{ kind: calendar thread counter html hourglass contract appstack (or media: a clip of your own object),
                    value, label, about, name, at, num (when the number lands) }] } */
  K.objects = (id, o) => {
    if (o.page && !PAGES[o.page]) throw new Error(`${id}: no K.hook called ${o.page} before it`);
    const P = o.page ? PAGES[o.page] : null,
      items = itemsOf(o.items, o.at, at(o.from)),
      D = discs(id, items, !!P || o.low);
    let IC = null;
    const r = scene(
      id,
      o,
      P ? pageHTML(P.o, D.html) : full('m', `<i class="hkveil"></i>${D.html}`),
      (t, $, s) => {
        const b = o.leave != null ? at(o.leave) : s.to - 0.6;
        dim($, t, items[0].a, b, o.veil ?? 0.3);
        IC = IC || D.make();
        return all(P ? drawPage($('.hkp'), t, P) : play($('.m'), t, cutsOf(o.media, s.from), 0.4), D.draw(t, $, IC, b));
      },
      { cls: 'kr obj', ground: !!P },
    );
    if (P) tabIn(id, P.o);
    return r;
  };

  // ══ 3 · short prompts, typed over close-ups ══════════════════════════════════════════════════════════════════════════
  /** o: { lines: ['make the type bigger', …], media: cuts (a close-up a line), first (the first line's number, 1),
          at: { lines: [phrases] } }. A line types at 17 letters a second, and its number ticks in when it is whole. */
  K.lines = (id, o) => {
    const n = o.lines.length,
      t0 = at(o.from),
      T = o.at && isList(o.at.lines) ? o.at.lines : [],
      CPS = 17.4;
    let a = t0 - 0.05;
    const R = o.lines.map((s, i) => {
      const w = T[i] != null ? at(T[i]) : a,
        r = { s, a: i || w > t0 + 0.2 ? w : t0 - 0.05 };
      a = r.a + s.length / CPS;
      return r;
    });
    R.forEach((r, i) => {
      r.next = i + 1 < n ? R[i + 1].a : null; // a line is whole before the next one starts
      r.z = r.a + Math.min((r.s.length - 1) / CPS, r.next ? r.next - r.a : Infinity);
      K.keySounds(r.s, r.a, r.z + 0.05, true);
    });
    return scene(
      id,
      o,
      full(
        'm',
        `<i class="kr-band"></i>${R.map((r, i) => `<p class="kr-say s${i}" style="top:${886 - (n - 1 - i) * 80}px"><b>${L.tickHTML(num(i + (o.first || 1)))}</b><span class="q"></span></p>`).join('')}`,
      ),
      (t, $, s) => {
        R.forEach((r, i) => {
          const el = $('.s' + i),
            on = t >= r.a - 0.02;
          vis(el, on);
          if (on)
            L.typeFx(el.querySelector('.q'), t, {
              text: r.s,
              at: (j) => r.a + ((r.z - r.a) * j) / Math.max(1, r.s.length - 1),
              end: s.to,
              num: el.querySelector('b'),
              caretBy: r.next,
            });
        });
        return play($('.m'), t, cutsOf(o.media, s.from), 0.5);
      },
      { ground: false },
    );
  };

  // ══ 4 · the page on a screen in a 3D room ════════════════════════════════════════════════════════════════════════════
  /** The screen's corners per frame in stage px, from [[x, y] × 4, …] or a file { width, height, frames: [{ TL, TR, BR, BL }] }. */
  function quadsOf(M) {
    const j = M.quads || (M.quad ? [M.quad] : null);
    if (!j) return null;
    const list = Array.isArray(j) ? j : j.frames || j.quads || [],
      w = j.width || M.w || 1920,
      h = j.height || M.h || 1080,
      pt = (p) => (Array.isArray(p) ? p : [p.x, p.y]);
    return list.map((f) =>
      (Array.isArray(f) ? f : f.quad || f.corners || [f.TL, f.TR, f.BR, f.BL])
        .map(pt)
        .map(([x, y]) => [(x * 1920) / w, (y * 1080) / h]),
    );
  }
  /** o: { plate (a picture or a shot of a room; its "quads" in media.json are the screen's corners), media (what plays on that
          screen; none: the shot has its own), matte (a clip, white where the screen is seen), start (s into the shot),
          land (the shot's last frame falls where this phrase ends; after it the page has the frame),
          into (the camera goes through the glass, 1.3 s) } */
  K.desk = (id, o) => {
    const M = F.MEDIA[o.plate] || {},
      Q = o.media
        ? quadsOf(M) || [
            [
              [700, 300],
              [1220, 300],
              [1220, 592],
              [700, 592],
            ],
          ]
        : null,
      z = o.into != null ? at(o.into) : 1e9,
      fps = M.fps || 60,
      n = M.n || 1,
      land = o.land == null ? null : typeof o.land === 'number' ? o.land : F.after(...[].concat(o.land));
    if (z < 1e6) F.sfx('whoosh', z);
    return scene(
      id,
      o,
      `<div class="cover kr-pl"><img class="plt" alt="">${o.media ? `<div class="mask">${pic('scr')}</div>` : ''}</div>${o.into != null ? `<div class="fullp thru">${pic('m2 full')}</div>` : ''}`,
      (t, $, s) => {
        const k0 = Math.round(s.from * F.FPS),
          k = Math.round(t * F.FPS),
          r = fps / F.FPS,
          i0 =
            land == null
              ? Math.round((o.start || 0) * fps)
              : Math.max(0, n - 1 - Math.floor((Math.round(land * F.FPS) - k0) * r + 1e-6)),
          raw = i0 + Math.floor((k - k0) * r + 1e-6),
          i = M.n ? Math.min(raw, n - 1) : 0,
          home = land != null && raw >= n,
          plt = $('.plt'),
          ps = [];
        vis(plt, !home);
        if (!home) ps.push(F.frame(plt, o.plate, (i + 0.5) / fps));
        if (!Q) return all(ps);
        const q = Q[Math.min(i, Q.length - 1)],
          m = $('.mask'),
          cuts = cutsOf(o.media, s.from);
        set($('.scr'), 'transform', home ? '' : L.homography(1920, 1080, q));
        const mm = o.matte && !home ? F.MEDIA[o.matte] : null,
          url = mm ? `url(${mm.dir}${String(Math.min(i + 1, mm.n)).padStart(5, '0')}.${mm.ext})` : '';
        if ((m._m || '') !== url) {
          m._m = m.style.maskImage = url;
          if (url) {
            const im = new Image();
            im.src = url.slice(4, -1);
            ps.push(im.decode().catch(() => null));
          }
        }
        ps.push(F.pair($('.scr'), t, cuts));
        if (land != null) return all(ps);
        const kz = ease(t, z, z + 1.3),
          c = (j) => q.reduce((a, p) => a + p[j], 0) / 4,
          fill = Math.max(1920 / (q[1][0] - q[0][0]), 1080 / (q[2][1] - q[1][1])) * 1.02,
          sc = lerp(M.n ? 1 : 1 + 0.004 * (t - s.from), fill, kz),
          kc = Math.max(0.35, kz);
        set($('.kr-pl'), 'transformOrigin', `${f2(lerp(960, c(0), kc), 1)}px ${f2(lerp(540, c(1), kc), 1)}px`);
        set($('.kr-pl'), 'transform', sc !== 1 ? `scale(${f2(sc, 5)})` : '');
        if (o.into != null) {
          const k2 = ease(t, z + 0.9, z + 1.35);
          vis($('.thru'), k2 > 0);
          set($('.thru'), 'opacity', f2(k2, 3));
          if (k2) ps.push(F.pair($('.m2'), t, cuts));
        }
        return all(ps);
      },
      { ground: false },
    );
  };

  // ══ 5 · the page's parts in a column, one camera, and a new part grows in ════════════════════════════════════════════
  /** From one view to the next: the size moves on a log scale and the centre with it, so the path reads as one move. */
  const glide = (t, a, b, ta, tb) => {
    const u = mj(t, ta, tb),
      s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), u)),
      w = Math.abs(1 / a.s - 1 / b.s) > 1e-6 ? (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s) : u;
    return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), s };
  };
  /** o: { parts: [{ name: '#features', media, h (px, at 1920 wide) }], start (the part it opens on), gap (299),
          add: { before: i, name, media, h, label: [':: new section ::', 'its title'],
                 pictures: [{ media, at, rect: [x, y, w, h] px of the part, cap: ['a caption', '05:42'] }],
                 film: { media, at, rect, over (a see-through picture on top), opacity } },
          at: { seam (a line of light: here), open (the column parts and it grows in), name (its outline and label),
                close (the camera goes in), there (it has arrived) } } */
  K.stack = (id, o) => {
    const N = o.add ? { pictures: [], ...o.add } : null,
      gap = o.gap ?? 299,
      hOf = (p) => {
        const m = F.MEDIA[p.media] || {};
        return p.h || Math.round((1920 * (m.h || 1080)) / (m.w || 1920));
      };
    let y = 0;
    const PT = o.parts.map((p, i) => {
      if (N && i === N.before) {
        N.y = y;
        y += (N.H = hOf(N)) + gap;
      }
      const q = { ...p, i, y, h: hOf(p) };
      y += q.h + gap;
      return q;
    });
    if (N && N.y == null) {
      N.y = y;
      N.H = hOf(N);
      N.before = PT.length;
    }
    const room = N ? N.H + gap : 0,
      T = o.at || {},
      t0 = at(o.from),
      tm = (k, d) => (T[k] != null ? at(T[k]) : d),
      tSeam = tm('seam', t0 + 1.8),
      tOpen = tm('open', tSeam + 2),
      tName = tm('name', tOpen + 0.5),
      tClose = tm('close', tName + 0.7),
      tThere = tm('there', tClose + 1.1),
      P0 = PT[o.start ?? 0],
      pt = N ? N.pictures.map((p, i) => (p.at != null ? at(p.at) : tThere + 0.3 + i * 0.6)) : [],
      fm = N && N.film,
      tFilm = fm ? (fm.at != null ? at(fm.at) : tThere + 1.8) : 0;
    if (N) {
      F.sfx('whoosh', tOpen);
      F.sfx('whoosh', tClose);
      pt.forEach((x) => F.sfx('scan', x));
    }
    const box = (r) => `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    const newHTML = () => `<div class="st-p st-new" data-ui style="top:${N.y}px;height:${N.H}px"><img class="st-b" alt="">
      ${fm ? `<div class="st-f" style="${box(fm.rect)}"><i class="shm"></i><img class="st-lp" alt="">${fm.over ? '<img class="st-ov" alt="">' : ''}</div>` : ''}
      ${N.pictures.map((p, i) => `<div class="st-c c${i}${p.cap ? ' cd' : ''}" style="${box(p.rect)}"><div class="st-im"><i class="shm"></i><img alt=""></div>${p.cap ? `<p><span>${esc(p.cap[0])}</span><b>${esc(p.cap[1] || '')}</b></p>` : ''}</div>`).join('')}</div><i class="st-seam"></i>`;
    return scene(
      id,
      o,
      `<div class="stk" data-pic><div class="st-cam">${PT.map((p) => `<div class="st-p p${p.i}" style="top:${p.y}px;height:${p.h}px"><img alt=""></div>`).join('')}${N ? newHTML() : ''}</div>
        ${PT.map((p) => (p.name ? `<p class="st-l l${p.i}">${esc(p.name)}</p>` : '')).join('')}
        ${N ? `<p class="st-l nw">${esc(N.name || '')}</p><svg class="st-o" width="1920" height="1080" viewBox="0 0 1920 1080"><rect pathLength="1" rx="14"/></svg><div class="st-t tglass">${N.label ? `<span class="tg-e">${esc(N.label[0])}</span><span class="tg-t">${esc(N.label[1])}</span>` : ''}</div>` : ''}</div>`,
      (t, $, s) => {
        const ps = [],
          K0 = { x: 960, y: P0.y + P0.h / 2, s: Math.min(0.5, 790 / P0.h) };
        let C;
        if (!N) {
          C = glide(t, K0, { x: 960, y: (y - gap) / 2, s: Math.max(0.12, 980 / y) }, s.from, tSeam + 0.4);
          C.s *= 1 + 0.004 * (t - s.from);
        } else {
          const K1 = { x: 960, y: N.y + 129, s: 0.18 },
            g1 = tSeam + 0.4,
            rest = (d) => ({ x: 960, y: K1.y + 34 * d, s: K1.s * (1 + 0.016 * d) }),
            big = Math.min(0.75, 940 / N.H),
            K2 = { x: 960 + (o.cam === false ? 0 : 200 / big), y: N.y + N.H / 2, s: big };
          C = t < g1 ? glide(t, K0, K1, s.from, g1) : rest(t - g1);
          if (t >= tClose) C = glide(t, rest(tClose - g1), K2, tClose, tThere);
          if (t >= tThere) C = { ...K2, s: K2.s * (1 + 0.0045 * (t - tThere)) };
        }
        const z = C.s,
          tx = 960 - C.x * z,
          ty = 540 - C.y * z,
          Y = (v) => ty + v * z,
          cam = $('.st-cam'),
          ko = N ? mj(t, tOpen, tOpen + 0.85) : 1,
          dy = -room * (1 - ko),
          kl = N ? 1 - ease(t, tClose, tClose + 0.45) : 1;
        set(L.lens.wc(cam), 'transform', `translate(${f2(tx)}px,${f2(ty)}px) scale(${f2(z, 5)})`);
        cam.style.setProperty('--rim', f2(1.4 / z) + 'px');
        // a part's name at its left, top edge; it fades before it could meet the frame's edge
        const label = (el, y0, y1, k, o1) => {
          const lx = tx - 30,
            ly = Math.min(Math.max(Y(y0 + o1) - 2, 116), Y(y1 + o1) - 44),
            m = Math.min(lx - (el.offsetWidth || 300) - 150, ly - 46, 966 - (ly + 36)),
            op = clamp(m / 70) * kl * k;
          vis(el, op > 0.004);
          if (op <= 0.004) return;
          set(L.lens.wc(el), 'transform', `translate(${f2(lx, 3)}px,${f2(ly, 3)}px) translateX(-100%)`);
          set(el, 'opacity', f2(op, 3));
        };
        for (const p of PT) {
          const el = $('.p' + p.i),
            o1 = N && p.i >= N.before ? dy : 0,
            on = Y(p.y + o1) < 1120 && Y(p.y + p.h + o1) > -40;
          vis(el, on);
          if (on) ps.push(F.frame(el.firstElementChild, p.media, 0));
          if (N && p.i >= N.before) set(L.lens.wc(el), 'transform', `translateY(${f2(o1)}px)`);
          if (p.name) label($('.l' + p.i), p.y, p.y + p.h, 1, o1);
        }
        if (!N) return all(ps);
        // the new part grows from its top centre, always smaller than the gap that opens for it
        const nb = $('.st-new'),
          k1 = clamp((room * ko - gap) / N.H),
          kn = k1 > 0.999 ? 1 : k1;
        vis(nb, kn > 0.002);
        set(nb, 'opacity', f2(clamp(kn * 1.6), 3));
        set(L.lens.wc(nb), 'transform', kn < 1 ? `scale(${f2(kn, 5)})` : '');
        nb.style.setProperty('--shx', f2(100 - ((t * 38) % 140)) + '%');
        if (kn > 0.002) {
          ps.push(F.frame($('.st-b'), N.media, 0));
          N.pictures.forEach((p, i) => {
            const el = $('.c' + i),
              im = el.querySelector('img'),
              on = t >= pt[i] - 1e-6,
              k = expo(t, pt[i], pt[i] + 0.5),
              c = el.querySelector('p'),
              kc = expo(t, pt[i] + 0.12, pt[i] + 0.6);
            if (on) ps.push(F.frame(im, p.media, t - pt[i], { pingpong: true }));
            set(im, 'opacity', on ? f2(Math.min(1, k * 1.4), 3) : '0');
            set(im, 'transform', on && k < 1 ? `scale(${f2(1.08 - 0.08 * k, 4)})` : '');
            set(im, 'filter', on && k < 0.98 ? `blur(${f2(6 * (1 - k))}px)` : '');
            set(el.querySelector('.shm'), 'opacity', on ? f2(1 - Math.min(1, k * 2), 3) : '1');
            if (c) {
              set(c, 'opacity', f2(t >= pt[i] + 0.12 ? Math.min(1, kc * 1.3) : 0, 3));
              set(L.lens.wc(c), 'transform', kc < 1 ? `translateY(${f2((1 - kc) * 8, 1)}px)` : '');
            }
          });
          if (fm) {
            const lp = $('.st-lp'),
              k = expo(t, tFilm, tFilm + 0.6);
            vis(lp, t >= tFilm);
            if (t >= tFilm) {
              set(lp, 'opacity', f2((fm.opacity ?? 1) * Math.min(1, k * 1.2), 3));
              ps.push(F.frame(lp, fm.media, t - tFilm, { pingpong: true }));
            }
            if (fm.over) ps.push(F.frame($('.st-ov'), fm.over, 0));
            set($('.st-f > .shm'), 'opacity', f2(1 - k, 3));
          }
        }
        // a line of light where it will go
        const sm = $('.st-seam'),
          ks = expo(t, tSeam, tSeam + 0.6),
          kq = ease(t, tOpen, tOpen + 0.35),
          sOn = t >= tSeam && kq < 1;
        vis(sm, sOn);
        if (sOn) {
          const up = PT.findLast((p) => p.i < N.before),
            ym = ((up ? up.y + up.h : N.y - gap) + N.y + room + dy) / 2,
            hh = 2.6 / z;
          set(sm, 'top', f2(ym - hh / 2, 1) + 'px');
          set(sm, 'height', f2(hh) + 'px');
          set(sm, 'boxShadow', `0 0 ${f2(16 / z, 1)}px ${f2(3 / z, 1)}px color-mix(in srgb, var(--accent) 33%, transparent)`);
          set(sm, 'opacity', f2(0.9 * Math.min(1, ks * 1.5) * (1 - kq), 3));
          set(sm, 'transform', `scaleX(${f2(ks, 4)})`);
        }
        label($('.st-l.nw'), N.y, N.y + N.H, N.name ? Math.min(1, 1.3 * expo(t, tName, tName + 0.45)) * +(t >= tName) : 0, 0);
        // its outline, drawn round it, and its name beside it
        const r = { x: tx + (960 - 960 * kn) * z - 9, y: Y(N.y) - 9, w: 1920 * kn * z + 18, h: N.H * kn * z + 18 },
          ol = $('.st-o'),
          kz = 1 - ease(t, tClose, tClose + 0.4),
          oOn = t >= tName && kz > 0;
        vis(ol, oOn);
        if (oOn) {
          const rc = ol.firstElementChild;
          for (const [k, v] of [
            ['x', r.x],
            ['y', r.y],
            ['width', r.w],
            ['height', r.h],
          ])
            rc.setAttribute(k, f2(v, 1));
          set(rc, 'strokeDashoffset', f2(1 - ease(t, tName, tName + 0.6), 4));
          set(ol, 'opacity', f2(0.8 * kz, 3));
        }
        const tg = $('.st-t'),
          kt = expo(t, tName, tName + 0.45),
          kg = 1 - ease(t, tClose + 0.05, tClose + 0.5),
          tOn = !!N.label && t >= tName && kg > 0;
        vis(tg, tOn);
        if (tOn) {
          set(tg, 'opacity', f2(Math.min(1, kt * 1.3) * kg, 3));
          set(
            L.lens.wc(tg),
            'transform',
            `translate(${f2(r.x + r.w + 30, 1)}px,${f2(Math.min(r.y + r.h / 2 - 62, 556 - (tg.offsetHeight || 120)) + (1 - kt) * 12, 1)}px)`,
          );
        }
        return all(ps);
      },
      { ground: false },
    );
  };

  // ══ 6 · who is talking: a tilted wall of real work, one camera over it ═══════════════════════════════════════════════
  const BAR = 52,
    GAP = 56,
    hOf = (w, k = 1) => ((w * 9) / 16) * k + BAR;
  /** The wall's places: big windows two across, small ones three across, tall cards in four columns at the right. */
  function wallOf(o) {
    const I = [];
    if (o.items)
      o.items.forEach((q) => {
        const win = q.title != null || q.url != null; // a window's bar sits above the picture's own box
        I.push({
          ...q,
          url: q.url ?? q.title,
          kind: q.text ? 'text' : win ? 'win' : 'card',
          g: 'all',
          y: q.y - (win ? BAR : 0),
          h: q.h + (win ? BAR : 0),
        });
      });
    const W1 = 1900,
      LM = 2 * W1 + GAP,
      W3 = (LM - 2 * GAP) / 3,
      H3 = hOf(W3, 0.86),
      big = o.big || [],
      small = o.small || [],
      posts = o.posts || [];
    big.forEach((q, i) =>
      I.push({ ...q, kind: 'win', g: 'big', x: (i % 2) * (W1 + GAP), y: Math.floor(i / 2) * (hOf(W1) + GAP), w: W1, h: hOf(W1) }),
    );
    const y1 = Math.ceil(big.length / 2) * (hOf(W1) + GAP);
    small.forEach((q, i) =>
      I.push({ ...q, kind: 'win', g: 'small', x: (i % 3) * (W3 + GAP), y: y1 + Math.floor(i / 3) * (H3 + GAP), w: W3, h: H3 }),
    );
    const LH = I.length ? Math.max(...I.map((q) => q.y + q.h)) : 2400,
      top = [0, 110, 40, 150],
      cols = [0, 1, 2, 3].map((c) => posts.filter((_, i) => i % 4 === c)),
      tall = (q) => {
        const m = F.MEDIA[q.media] || {};
        return q.ratio || (m.h || 5) / (m.w || 4);
      },
      pills = o.pills ? 248 : 0,
      PW = posts.length
        ? Math.min(
            900,
            ...cols
              .filter((c) => c.length)
              .map((c, i) => (LH - pills - 36 * (c.length - 1) - top[i]) / c.reduce((s, q) => s + tall(q), 0)),
          )
        : 0;
    cols.forEach((col, c) => {
      let y = top[c];
      col.forEach((q) => {
        const h = PW * tall(q);
        I.push({ ...q, kind: 'card', g: 'posts', x: LM + GAP + c * (PW + 36), y, w: PW, h });
        y += h + 36;
      });
    });
    const P = I.filter((q) => q.g === 'posts'),
      far = (A, k, d) => Math.max(...A.map((q) => q[k] + q[d])),
      W = far(I, 'x', 'w'),
      py = far(P.length ? P : I, 'y', 'h') + 60;
    return {
      I,
      W,
      H: Math.max(far(I, 'y', 'h'), o.pills ? py + 188 : 0),
      pills: { x: P.length ? P[0].x : 0, w: P.length ? W - P[0].x : W, y: py },
    };
  }
  /** A part of the overlay in front of the wall: rises and sharpens in 0.7 s, leaves upwards. */
  const rise = (el, t, a, b = Infinity, p = {}) => {
    const on = t >= a - 1e-6 && t < b + 0.42;
    vis(el, on);
    if (!on) return 0;
    const k = expo(t, a, a + (p.d || 0.7)),
      q = ease(t, b, b + 0.4),
      bl = (1 - k) * 10 + q * 6,
      s0 = p.s0 ?? 0.96;
    set(el, 'opacity', f2(Math.min(1, k * 1.4) * (1 - q), 3));
    set(
      L.lens.wc(el),
      'transform',
      `translateY(${f2((1 - k) * (p.rise ?? 30) - q * 10, 1)}px) scale(${f2(s0 + (1 - s0) * k, 4)})`,
    );
    set(el, 'filter', bl > 0.03 ? `blur(${f2(bl)}px)` : '');
    return k * (1 - q);
  };
  /** Leaving into fine dots, the way the discs do. */
  const dotsOut = (el, out) => {
    if (out > 0) {
      const r = (d) => 4.7 * (1 - mj(clamp(out * 1.35 - d), 0, 1)),
        c = (x, v) => `radial-gradient(circle at ${x}px ${x}px, #000 ${f2(v, 3)}px, transparent ${f2(v + 0.7, 3)}px)`;
      el.style.maskImage = `${c(4, r(0))}, ${c(0, r(0.3))}`;
      el.style.maskSize = '8px 8px, 8px 8px';
      el.style.maskPosition = `0 ${f2(-8 * out)}px, 0 ${f2(-8 * out)}px`;
    } else if (el.style.maskImage) el.style.maskImage = '';
  };
  /** Glass cards with one number each, centred on the frame: the first makes room as the next arrives. */
  function cards(id, items, b) {
    const n = items.length,
      W = n > 2 ? 520 : 600,
      tall = items.some((q) => q.kind || q.media),
      H = tall ? 440 : 236,
      top = tall ? 200 : 330,
      pos = (i, m) => 960 - (m * W + (m - 1) * 40) / 2 + i * (W + 40);
    return {
      html: `<div class="nc-w">${items
        .map(
          (q, i) =>
            `<div class="kr-nc nc${i} tglass dots" style="left:0;top:${top}px;width:${W}px;height:${H}px">${q.kind ? I3.html('ni' + i, `left:${W / 2 - 100}px;top:34px;width:200px;height:200px`) : ''}<p class="ne" style="top:${H - 172}px">${esc(q.eyebrow || (q.label ? `:: ${q.label} ::` : ''))}</p><p class="nv" style="top:${H - 140}px">${q.about ? `<span class="ab">${esc(q.about === true ? 'about' : q.about)}</span>` : ''}${L.tickHTML(String(q.value), '', { cls: 'nk' + i })}${q.unit ? `<span class="un">${esc(q.unit)}</span>` : ''}</p></div>`,
        )
        .join('')}</div>`,
      make: () =>
        items.map((q, i) =>
          q.kind ? I3(q.kind, { el: document.querySelector(`#${id} .ni${i}`), seed: 21 + 2 * i, box: 0.88 }) : null,
        ),
      draw: (t, $, IC) => {
        set(L.lens.wc($('.nc-w')), 'transform', t > items[0].c ? `scale(${f2(1 + 0.005 * clamp(t - items[0].c, 0, 9), 5)})` : '');
        return all(
          items.map((q, i) => {
            const el = $('.nc' + i);
            let x = pos(i, i + 1);
            for (let j = i + 1; j < n; j++) x = lerp(x, pos(i, j + 1), mj(t, items[j].c, items[j].c + 0.75));
            const a = i ? items[i].c : items[0].c,
              on = t >= a - 1e-6 && t < b + 0.5;
            vis(el, on);
            if (!on) return null;
            const out = clamp((t - b) / 0.5),
              k = i ? clamp((t - a) / 0.47) : expo(t, a, a + 0.75),
              bl = (1 - k) * 10;
            set(el, 'opacity', f2((i ? k * k * (3 - 2 * k) : Math.min(1, k * 1.4)) * (1 - out * out), 3));
            set(
              L.lens.wc(el),
              'transform',
              `translate(${f2(x + (i ? 320 * (1 - mj(t, a, a + 0.75)) : 0), 1)}px,${f2(i ? 0 : (1 - k) * 36, 1)}px)`,
            );
            set(el, 'filter', bl > 0.03 ? `blur(${f2(bl)}px)` : '');
            dotsOut(el, out);
            L.tick($('.nk' + i), t, q.n, { lead: 0.35 });
            F.words(el.querySelector('.ne'), t, a + 0.06, { gap: 0.03 });
            return IC[i]
              ? IC[i].draw(t, {
                  a: a + 0.15,
                  b,
                  from: q.act != null ? at(q.act) : q.n + 0.6,
                  at: q.act != null ? at(q.act) : q.n + 0.6,
                })
              : null;
          }),
        );
      },
    };
  }
  const plateHTML = (p) =>
    `<div class="np tglass">${p.avatar ? '<span class="np-a"><img alt=""></span>' : ''}<span class="np-t"><span class="np-n">${esc(p.name)}</span><span class="np-e">${esc(p.line || '')}</span></span></div>`;
  const drawPlate = (root, t, p, a, b) => {
    const el = root.querySelector('.np');
    rise(el, t, a - 0.12, b, { d: 0.65, rise: 22 });
    F.words(el.querySelector('.np-n'), t, a - 0.1);
    F.words(el.querySelector('.np-e'), t, a + 0.05, { gap: 0.03 });
    return p.avatar ? F.frame(el.querySelector('img'), p.avatar, 0) : null;
  };
  /** o: { big: [{ media, url }] (2 across), small: [{ media, url }] (3 across), posts: [{ media }] (tall cards, 4 columns), or
            items: [{ media, x, y, w, h, title, text }] with places of your own,
          stops: [[phrase, what, { fill, dur, arrive, dx }], …]  what: null (all) · an index or a list · 'big' 'small' 'posts' 'pills' · 'small:1'
                 the camera leaves on the phrase; with arrive: true it has arrived on it,
          scan (the posts arrive by a scan from this phrase), pick: [phrase, what, until] (its rim lights, its neighbours dim),
          wave (every rim lights, left to right), pills: [['X', phrase], …] (under the posts),
          plate: { name, line, avatar, at, until }, numbers: [{ kind, eyebrow, value, unit, about, at, num, act }], numbersOff,
          tiles: [[label, media, phrase, from s], …], grow (the first tile grows to the full frame: the next scene opens on it) } */
  K.who = (id, o) => {
    const M = wallOf(o),
      I = M.I,
      t0 = at(o.from),
      find = (q) => {
        if (q == null) return I;
        if (typeof q === 'string') {
          const [g, i] = q.split(':'),
            G = I.filter((x) => x.g === g);
          return i != null ? [G[+i]] : G;
        }
        return [].concat(q).map((i) => I[i]);
      },
      boxOf = (q) => {
        if (q === 'pills') {
          const b = boxOf('posts');
          return { ...b, h: M.pills.y + 188 - b.y };
        }
        const A = find(q),
          x = Math.min(...A.map((i) => i.x)),
          y = Math.min(...A.map((i) => i.y));
        return { x, y, w: Math.max(...A.map((i) => i.x + i.w)) - x, h: Math.max(...A.map((i) => i.y + i.h)) - y, n: A.length };
      };
    const ST = (o.stops || [[o.from, null]]).map(([p, q, z0], j) => {
      const b = q == null ? { x: 0, y: 0, w: M.W, h: M.H, n: 9 } : boxOf(q),
        z = z0 || {},
        fill = z.fill || (q == null ? 0.86 : b.n > 1 ? 0.92 : 0.77),
        w = at(p),
        d = z.dur || 1.2,
        g0 = j ? (z.arrive ? w - d : w - 0.15) : -1e9;
      if (j) F.sfx('whoosh', g0 + 0.15);
      return {
        g0,
        g1: j ? g0 + d : t0,
        cx: b.x + b.w / 2 + (z.x || 0),
        cy: b.y + b.h / 2 + (z.y || 0),
        z: Math.min((1920 * fill) / b.w, (1080 * Math.min(0.88, fill + 0.12)) / b.h),
        r: b,
        dx: z.dx || 0,
        dz: z.dz ?? 0.006,
      };
    });
    const pose = (s, t) => {
        const u = Math.max(0, t - s.g1);
        return { cx: s.cx + s.dx * u, cy: s.cy, z: s.z * (1 + s.dz * u), r: s.r };
      },
      camAt = (t) => {
        let P = pose(ST[0], t);
        P.z *= 0.9 + 0.1 * expo(t, t0, t0 + 1.4);
        for (const s of ST.slice(1)) {
          if (t < s.g0) break;
          const Q = pose(s, t),
            e = mj(t, s.g0, s.g1),
            dip = Math.min(0.16, (Math.hypot(Q.cx - P.cx, Q.cy - P.cy) * Math.min(P.z, Q.z)) / 9000),
            l = (k) => lerp(P.r[k], Q.r[k], e);
          P = {
            cx: lerp(P.cx, Q.cx, e),
            cy: lerp(P.cy, Q.cy, e),
            z: Math.exp(lerp(Math.log(P.z), Math.log(Q.z), e)) * (1 - dip * Math.sin(Math.PI * e)),
            r: { x: l('x'), y: l('y'), w: l('w'), h: l('h') },
          };
        }
        return P;
      };
    const PL = o.plate
        ? {
            ...o.plate,
            a: at(o.plate.at ?? o.from),
            b: o.plate.until != null ? at(o.plate.until) : at(o.plate.at ?? o.from) + 2.6,
          }
        : null,
      N = o.numbers ? itemsOf(o.numbers, null, t0).map((q) => ({ ...q, c: q.w - 0.32 })) : null,
      nOff = N ? (o.numbersOff != null ? at(o.numbersOff) : N[N.length - 1].n + 3) : 0,
      NC = N ? cards(id, N, nOff) : null,
      TL = (o.tiles || []).map((x, i, A) => {
        const p = (1628 - (A.length - 1) * 36) / A.length;
        return { label: x[0], media: x[1], a: at(x[2]), from: x[3] || 0, x: 146 + i * (p + 36), y: 404, w: p, h: (p * 9) / 16 };
      }),
      g0 = o.grow != null ? at(o.grow) : 1e9,
      scan = o.scan != null ? at(o.scan) : null,
      pk = o.pick ? { a: at(o.pick[0]), s: find(o.pick[1]), z: o.pick[2] != null ? at(o.pick[2]) : 1e9 } : null,
      wv = o.wave != null ? at(o.wave) : 1e9,
      pills = (o.pills || []).map((p) => [p[0], at(p[1])]),
      pOff = o.pillsOff != null ? at(o.pillsOff) : pills.length ? pills[pills.length - 1][1] + 1.4 : 0,
      flat = o.tilt === false;
    if (scan) F.sfx('scan', scan);
    TL.forEach((x) => F.sfx('scan', x.a));
    const box = (q) => `left:${f2(q.x, 1)}px;top:${f2(q.y, 1)}px;width:${f2(q.w, 1)}px;height:${f2(q.h, 1)}px`;
    let IC = null,
      pi = 0;
    I.forEach((q) => q.g === 'posts' && (q.pi = pi++));
    const order = I.filter((q) => q.g === 'posts').sort((a, b) => a.y - b.y || a.x - b.x);
    order.forEach((q, i) => (q.pi = i));
    return scene(
      id,
      o,
      `<div class="wl" data-pic><div class="wl-p"><div class="wl-b" data-lens data-skip style="width:${f2(M.W, 1)}px;height:${f2(M.H, 1)}px"><i class="wl-s" style="left:-130px;top:-130px;width:${f2(M.W + 260, 1)}px;height:${f2(M.H + 260, 1)}px"></i>
        ${I.map((q, i) =>
          q.kind === 'win'
            ? L.window({
                cls: 'kr-wi wq' + i,
                url: q.url || '',
                x: f2(q.x, 1),
                y: f2(q.y, 1),
                w: f2(q.w, 1),
                h: f2(q.h, 1),
                inner: '<img class="kr-wp" alt="">',
              })
            : q.kind === 'text'
              ? `<div class="kr-wt wq${i}" style="${box(q)}"><p>${esc(q.text)}</p></div>`
              : `<div class="kr-wc wq${i}" style="${box(q)}"><img alt=""></div>`,
        ).join('')}
        ${pills.length ? `<div class="wl-c" style="left:${f2(M.pills.x, 1)}px;top:${f2(M.pills.y, 1)}px;width:${f2(M.pills.w, 1)}px;height:188px">${pills.map((p, i) => `<span class="tglass pill g${i}">${esc(p[0])}</span>`).join('')}</div>` : ''}</div></div>
        <i class="kr-dof a"></i><i class="kr-dof b"></i><div class="kr-hud">${PL ? plateHTML(PL) : ''}${NC ? NC.html : ''}
        ${TL.map((x, i) => `<div class="kr-tl t${i}" style="${box(x)}"><div class="fb"><img alt=""></div></div><p class="kr-tt u${i}" style="left:${f2(x.x + 2, 1)}px;top:${f2(x.y + x.h + 26, 1)}px"><b>${num(i + 1)}</b>${esc(x.label)}</p>`).join('')}</div></div>`,
      (t, $, s) => {
        const P = camAt(t),
          ps = [],
          wall = $('.wl-b');
        set(L.lens.wc(wall), 'transform', `translate(${f2(960 - P.cx * P.z)}px,${f2(540 - P.cy * P.z)}px) scale(${f2(P.z, 5)})`);
        const subj = { x: 960 + (P.r.x - P.cx) * P.z, y: 540 + (P.r.y - P.cy) * P.z, w: P.r.w * P.z, h: P.r.h * P.z };
        if (!flat)
          L.lens($('.wl-p'), t, {
            fx: $('.wl'),
            z: 20,
            blur: 10,
            beats: [L.lens.beat(t0 - 3, Infinity, () => subj, { ry: 10, rx: 4, push: 1, land: (c) => c })],
          });
        // the wall goes soft behind a name, and dark behind numbers and tiles
        const ka = PL ? ease(t, PL.a - 0.25, PL.a + 0.2) * (1 - ease(t, PL.b + 0.15, PL.b + 1.15)) : 0,
          kb = Math.max(
            N ? ease(t, N[0].c - 0.95, N[0].c - 0.05) * (1 - ease(t, nOff + 0.05, nOff + 1)) : 0,
            TL.length ? ease(t, TL[0].a - 0.4, TL[0].a + 0.5) : 0,
          );
        for (const [q, k] of [
          ['.kr-dof.a', ka],
          ['.kr-dof.b', kb],
        ]) {
          set($(q), 'display', k > 0.002 ? 'block' : 'none');
          set($(q), 'opacity', f2(k, 3));
        }
        const seen = (q) => {
          const x = 960 + (q.x - P.cx) * P.z,
            y = 540 + (q.y - P.cy) * P.z;
          return x < 2200 && x + q.w * P.z > -280 && y < 1240 && y + q.h * P.z > -160;
        };
        const dimK = pk ? ease(t, pk.a + 0.03, pk.a + 0.38) * (1 - ease(t, pk.z - 0.1, pk.z + 0.4)) : 0;
        I.forEach((q, i) => {
          const el = $('.wq' + i),
            c = (0.3 * (q.x + q.w / 2)) / M.W,
            k = expo(t, t0 - 0.3 + c, t0 + 0.3 + c),
            mine = pk && pk.s.includes(q),
            near = pk && !mine && pk.s.some((x) => x.g === q.g);
          set(L.lens.wc(el), 'transform', k < 0.9999 ? `scale(${f2(0.92 + 0.08 * k, 4)})` : '');
          set(el, 'opacity', f2(Math.min(1, k * 1.25) * (near ? 1 - 0.5 * dimK : 1), 3));
          if (q.kind === 'text') return;
          const img = el.querySelector(q.kind === 'win' ? '.kr-wp' : 'img'),
            on = seen(q) || t < t0 + 0.2;
          if (on) ps.push(F.frame(img, q.media, (q.start || 0) + (t - t0), { pingpong: true }));
          const tile = q.kind === 'win' ? el.querySelector('.twin-body') : el,
            a = t - (wv + i * 0.11),
            lit = Math.max(
              mine ? clamp((t - pk.a - 0.05) / 0.32) * (1 - ease(t, pk.z - 0.1, pk.z + 0.4)) : 0,
              Math.sin(Math.PI * clamp(a / 0.95)),
            );
          if (!on) {
            const cv = tile._srv && tile._srv.cv; // its dots are drawn above the wall: they go when it leaves the frame
            if (cv && cv._srvdisplay !== 'none') cv._srvdisplay = cv.style.display = 'none';
            return;
          }
          if (q.g === 'posts' && scan != null)
            ps.push(L.scanReveal(tile, t, { at: scan + q.pi * 0.085, seed: 11 + 7 * q.pi, lit }));
          else ps.push(L.scanReveal(tile, t, { pick: mine ? pk.a : null, lit }));
        });
        pills.forEach((p, i) => rise($('.g' + i), t, p[1] - 0.12, pOff + i * 0.06, { d: 0.55, rise: 44, s0: 0.9 }));
        if (PL) ps.push(drawPlate($('.kr-hud'), t, PL, PL.a, PL.b));
        if (NC) {
          IC = IC || NC.make();
          ps.push(NC.draw(t, $, IC));
        }
        const ex = ease(t, g0, g0 + clamp(s.to - g0 - 0.25, 0.5, 1));
        TL.forEach((x, i) => {
          const el = $('.t' + i),
            tag = $('.u' + i),
            m = F.MEDIA[x.media] || {};
          if (!i && g0 < 1e9) {
            for (const [k, v] of [
              ['left', lerp(x.x, 0, ex)],
              ['top', lerp(x.y, 0, ex)],
              ['width', lerp(x.w, 1920, ex)],
              ['height', lerp(x.h, 1080, ex)],
              ['borderRadius', 18 * (1 - ex)],
            ])
              set(el, k, f2(v) + 'px');
          }
          ps.push(F.frame(el.querySelector('img'), x.media, m.n ? x.from + Math.max(0, t - x.a) : 0));
          ps.push(
            L.scanReveal(el, t, {
              at: x.a,
              gen: x.a - 0.45,
              seed: 41 + 5 * i,
              pick: i || g0 > 1e8 ? null : g0 - 0.3,
              lit: i || g0 > 1e8 ? null : clamp((t - g0 + 0.25) / 0.32) * (1 - ease(t, g0, g0 + 0.45)),
            }),
          );
          rise(el, t, x.a - 0.45, Infinity, { d: 0.6, rise: 26, s0: 0.94 });
          if (i) set(el, 'opacity', f2(+el.style.opacity * (1 - 0.55 * ease(t, g0 - 0.3, g0 + 0.05)), 3));
          if (!i && ex > 0) set(el, 'transform', '');
          F.words(tag, t, x.a + 0.22);
          set(tag, 'opacity', f2(1 - ease(t, g0 - 0.3, g0), 3));
        });
        return all(ps);
      },
    );
  };
  /** A wall with places of your own: the same as K.who with items. */
  K.board = (id, o) => K.who(id, o);
  /** A name over a picture that goes soft behind it. o: { media, name, line, avatar, at: { plate }, until } */
  K.plate = (id, o) => {
    const p = { name: o.name, line: o.line, avatar: o.avatar };
    return scene(
      id,
      o,
      `${full('m', '<i class="kr-dof a"></i>')}<div class="kr-hud">${plateHTML(p)}</div>`,
      (t, $, s, b) => {
        const a = b('plate', 0.45),
          z = o.until != null ? at(o.until) : s.to - 0.9,
          k = ease(t, a - 0.25, a + 0.2) * (1 - ease(t, z + 0.15, z + 0.85));
        set($('.kr-dof'), 'display', k > 0.002 ? 'block' : 'none');
        set($('.kr-dof'), 'opacity', f2(k, 3));
        return all(play($('.m'), t, cutsOf(o.media, s.from), 0.4), drawPlate($('.kr-hud'), t, p, a, z));
      },
      { ground: false },
    );
  };

  // ══ 7 · the steps ════════════════════════════════════════════════════════════════════════════════════════════════════
  /** o: { steps: ['Concepts', 'The hero', …], media: cuts (one example a step), at: { steps: [phrases], rail (it arrives), off } }
          One glass rail at the lower left: every number, and the name of the one being said. says: true: no rail, each step is a
          whole line on its own chip (a recap at the end), after head: ['start', 'small.'] if there is one. */
  K.steps = (id, o) => {
    const n = o.steps.length,
      one = (i, b) => b('steps', 0.4, i, 1.6);
    return scene(
      id,
      o,
      full(
        'm',
        o.says
          ? (o.head
              ? glass(
                  'two',
                  'hd',
                  `<span class="s1">${esc(o.head[0])}</span><span class="s2"><em>${esc(o.head[1])}</em></span>`,
                  `left:${X0}px;top:870px`,
                )
              : '') +
              o.steps
                .map((x, i) => glass('tag', 'g' + i, `<span class="n">${num(i + 1)}</span>${x}`, `left:${X0}px;top:870px`))
                .join('')
          : glass(
              'bar',
              'kr-rail',
              o.steps
                .map((x, i) => `<span class="kr-st r${i}"><b>${num(i + 1)}</b><span class="x">${esc(x)}</span></span>`)
                .join(''),
              `left:${X0}px;top:860px`,
            ),
      ),
      (t, $, s, b) => {
        const cuts = cutsOf(o.media, s.from);
        if (o.head) show($('.hd'), t, s.from + 0.5, one(0, b) - 0.35);
        if (o.says)
          o.steps.forEach((x, i) =>
            show(
              $('.g' + i),
              t,
              i || one(0, b) > s.from + 0.3 ? one(i, b) + 0.1 : s.from - PRE,
              i + 1 < n ? one(i + 1, b) - 0.35 : Infinity,
            ),
          );
        else {
          show($('.kr-rail'), t, b('rail', -PRE), o.at && o.at.off != null ? at(o.at.off) : Infinity);
          o.steps.forEach((x, i) => {
            const a = i ? one(i, b) : Math.min(one(0, b), s.from),
              z = i + 1 < n ? one(i + 1, b) : 1e9,
              e = $('.r' + i),
              k = ease(t, a - 0.1, a + 0.2) * (1 - ease(t, z - 0.1, z + 0.2)),
              w = (i ? ease(t, a + 0.02, a + 0.3) : 1) * (1 - ease(t, z - 0.2, z + 0.02)),
              lab = e.lastElementChild,
              cut = lab.offsetWidth * (1 - w);
            set(e.firstElementChild, 'opacity', f2(lerp(0.4, 1, k), 3));
            set(lab, 'marginLeft', w < 0.999 ? f2(-14 * (1 - w)) + 'px' : '');
            set(lab, 'marginRight', w < 0.999 ? f2(-cut) + 'px' : '');
            set(lab, 'clipPath', w < 0.999 ? `inset(0 ${f2(cut)}px 0 0)` : '');
            set(lab, 'opacity', f2(w * w, 3));
          });
        }
        return play($('.m'), t, cuts);
      },
      { ground: false },
    );
  };
  /** o: { line: ['everything I use is', 'linked below.'], steps: ['Concepts', …] (chips in a row under it), media, at: { line, steps } } */
  K.recap = (id, o) =>
    scene(
      id,
      o,
      full(
        'm',
        `<i class="kr-band"></i>${glass('bar', 'kr-l1', `${esc(o.line[0])} <em>${esc(o.line[1] || '')}</em>`, `left:${X0}px;top:792px`)}${(o.steps || []).map((x, i) => glass('bar', 'kr-sc c' + i, `<b>${num(i + 1)}</b>${esc(x)}`, `left:${X0 + i * 330}px;top:894px`)).join('')}`,
      ),
      (t, $, s, b) => {
        const c = cutsOf(o.media, s.from);
        show($('.kr-l1'), t, b('line', 0.05));
        (o.steps || []).forEach((x, i) => show($('.c' + i), t, b('steps', 1.4) + i * 0.12));
        return play($('.m'), t, c);
      },
      { ground: false },
    );

  // ══ 8 · a chapter starts: its own picture, close, and one glass label ════════════════════════════════════════════════
  /** o: { title: ['step two,', 'the <em>hero.</em>'], eyebrow: 'step 2 of 4' (a mono line over it; without one the label has two lines,
          light over heavy), media: cuts (the subject close, or the room), pos: 'low' 'top' 'cam' (over the person's box), until } */
  K.chapter = (id, o) => {
    const [a0, b0] = [].concat(o.title),
      e = o.eyebrow,
      line = b0 ? a0 + (/^(step|part|chapter|lesson|number|day|level|round)\b.*\w$/i.test(a0) ? ', ' : ' ') + b0 : a0,
      pos = {
        low: e ? 'left:144px;bottom:108px' : 'left:144px;top:760px',
        top: 'left:144px;top:108px',
        cam: 'right:144px;bottom:452px;text-align:right',
      }[o.pos || 'low'];
    return scene(
      id,
      o,
      full(
        'm',
        e
          ? glass(
              'head',
              'lb',
              `<span class="e w">:: ${esc(String(e).replace(/^:+\s*|\s*:+$/g, ''))} ::</span><span class="h w">${line}</span>`,
              pos,
            )
          : glass(
              'two',
              'lb',
              b0 ? `<span class="s1 w">${a0}</span><span class="s2 w">${b0}</span>` : `<span class="s2 w">${a0}</span>`,
              pos,
            ),
      ),
      (t, $, s, b) => {
        const c = cutsOf(o.media, s.from);
        showWords($('.lb'), t, b('title', e ? 0.15 : 0.6), o.until != null ? at(o.until) : Infinity);
        return play($('.m'), t, c, 1.2);
      },
      { ground: false },
    );
  };

  // ══ 9 · the result itself, full frame or in its window ═══════════════════════════════════════════════════════════════
  /** Where a mono label's lines break, and how far each of its parts reaches: it grows as they are said. */
  function layLine(el) {
    if (el._ll) return el._ll;
    if (document.fonts && document.fonts.status !== 'loaded') return null;
    const cs = getComputedStyle(el),
      px = (k) => parseFloat(cs[k]) || 0,
      padX = px('paddingLeft') + px('paddingRight'),
      padY = px('paddingTop') + px('paddingBottom');
    let x = 0,
      y = 0;
    const R = [...el.querySelectorAll('.lp')].map((p, i) => {
      if (i && x + p.offsetWidth > 1130 - padX) {
        p.insertAdjacentHTML('beforebegin', '<br>');
        p.firstElementChild.style.display = 'none'; // no dot at the start of a line
        x = 0;
        y++;
      }
      x += p.offsetWidth;
      return [x + padX + 1, padY + (y + 1) * px('lineHeight')];
    });
    el._ll = { w: R.map((r) => r[0]), h: R.map((r) => r[1]) };
    Object.assign(el.style, { boxSizing: 'border-box', bottom: 'auto', top: 972 - R[R.length - 1][1] + 'px' });
    return el._ll;
  }
  /** o: { media, url (in its window with this address; leave out for the full frame), line: [[phrase, '<b>530</b> flowers'], …] (a mono
          label at the lower left that grows as each part is said), lineOff, push (0.3 %/s), zoom, chips, marks,
          part: { x, y, w, h } (full frame only: that part of the picture alone, as a card, over a soft dark copy of it) } */
  K.demo = (id, o) => {
    const w = o.url != null,
      G = o.cam === 'beside' ? { x: 96, y: 200, w: 1280, h: 772 } : { x: 192, y: 82, w: 1536, h: 916 },
      C = !w && o.part,
      c0 = C ? [960 - C.w / 2, 540 - C.h / 2] : null,
      inner = C
        ? `<div class="kr-sf">${pic('m2 full')}</div><div class="kr-pt" style="left:${c0[0]}px;top:${c0[1]}px;width:${C.w}px;height:${C.h}px">${pic('m', `inset:auto;left:${-C.x}px;top:${-C.y}px;width:1920px;height:1080px`)}</div>`
        : `<div class="zo">${pic('m' + (w ? '' : ' full'))}</div>`,
      LN = (o.line || []).map((x) => [at(x[0]), x[1]]),
      off = o.lineOff != null ? at(o.lineOff) : Infinity;
    LN.forEach((x) => F.sfx('tick', x[0]));
    return scene(
      id,
      o,
      `${w ? L.window({ ...G, url: o.url, inner }) : `<div class="cover" data-pic>${inner}`}${LN.length ? glass('mono', 'mline', LN.map((x, i) => `<span class="lp q${i}">${i ? '<span class="dt"> · </span>' : ''}${x[1]}</span>`).join('')) : ''}${w ? '' : '</div>'}`,
      (t, $, s) => {
        if (LN.length) {
          const el = $('.mline'),
            f = layLine(el),
            a0 = LN[0][0] - 0.1;
          show(el, t, a0, off);
          LN.forEach((x, i) => F.words($('.q' + i), t, i ? x[0] : a0 + 0.1, { leave: off }));
          if (f) {
            let W = f.w[0],
              H = f.h[0];
            for (let i = 1; i < LN.length; i++) {
              const k = F.SOFT(clamp((t - LN[i][0]) / 0.42));
              W = lerp(W, Math.max(W, f.w[i]), k);
              H = lerp(H, Math.max(H, f.h[i]), k);
            }
            set(el, 'width', f2(W, 1) + 'px');
            set(el, 'height', f2(H, 1) + 'px');
          }
        }
        if (C) {
          const c = cutsOf(o.media, s.from);
          set($('.kr-pt'), 'transform', `scale(${f2(0.985 + 0.006 * (t - s.from), 5)})`);
          return all(F.pair($('.m2'), t, c), F.pair($('.m'), t, c));
        }
        F.zoom($('.zo'), t, o.zoom || [], { from: s.from, push: (o.push ?? 0.3) / 100, P: 1, max: 3 });
        return F.pair($('.m'), t, cutsOf(o.media, s.from));
      },
      { ground: w },
    );
  };

  // ══ 10 · numbers ═════════════════════════════════════════════════════════════════════════════════════════════════════
  /** o: { items: [['4', 'days'], ['250', 'prompts'], …] or { value, label, about, kind }, media (behind), veil (0–1), leave,
          at: { items: [phrases] } }. A number an object can act out (days, threads, prompts, hours, files) gets one in a glass disc;
          the others stand on glass cards. */
  K.numbers = (id, o) => {
    const items = itemsOf(o.items, o.at, at(o.from)),
      obj = o.objects !== false && items.length <= 5 && items.every((q) => q.kind || kindOf(q.label)),
      cut = o.leave != null ? at(o.leave) : null,
      D = obj ? discs(id, items, false) : cards(id, items, cut ?? 1e9);
    let IC = null;
    return scene(
      id,
      o,
      (o.media ? full('m', '<i class="hkveil"></i>') : '<i class="hkveil" style="display:none"></i>') +
        (obj ? D.html : `<div class="kr-hud">${D.html}</div>`),
      (t, $, s) => {
        IC = IC || D.make();
        const b = cut ?? s.to - 0.6,
          a = items[0].a;
        if (o.media) dim($, t, a, obj ? b : 1e9, (o.veil ?? 1) * (obj ? 0.3 : 0.55));
        return all(o.media ? play($('.m'), t, cutsOf(o.media, s.from), 0.4) : null, obj ? D.draw(t, $, IC, b) : D.draw(t, $, IC));
      },
      { cls: 'kr obj', ground: !o.media },
    );
  };

  // ══ 11 · words on their own, rarely ══════════════════════════════════════════════════════════════════════════════════
  /** o: { title: ['light line', 'bold <em>key</em> line'], media (the work, darkened, behind), size, at: { title } } */
  K.say = (id, o) =>
    scene(
      id,
      o,
      `${o.media ? `<div class="fullp dk">${pic('m full')}<i class="veil"></i></div>` : ''}${title(o.title, { size: o.size || 'm', pos: o.pos || 'left:144px;top:400px', maxw: o.cam ? 1200 : 1632 })}`,
      (t, $, s, b) => {
        drawTitle($('.ttl'), t, b.v('title', 0));
        return o.media ? F.pair($('.m'), t, cutsOf(o.media, s.from)) : null;
      },
      { ground: !o.media, mood: { field: 1 }, drift: undefined },
    );

  // ══ 12 · the end: a title that stands in the room ════════════════════════════════════════════════════════════════════
  const CW = 2600,
    CH = 1250; // the title's canvas, shown at 0.425, turned 16 degrees
  /** When each word of the title is said. A title the voice does not say comes word by word, 0.2 s apart. */
  function onsets(lines, T, t0) {
    const W = F.data.words || [],
      nm = (x) =>
        String(x)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ''),
      n = lines.reduce((k, l) => k + (l.url ? 0 : l.words.length), 0);
    const go = (listen) => {
      let last = t0,
        hits = 0;
      const on = lines.map((l, i) => {
        if (T && T[i] != null) last = at(T[i]);
        else if (l.url) last += 0.5;
        return l.words.map((w, j) => {
          const a = W.findIndex((x) => x[1] >= last - (j || i ? -1e-3 : 1e-3)),
            h = listen && !l.url && a >= 0 ? W.slice(a, a + 5).find((x) => nm(x[0]) === nm(w.text)) : null;
          if (h) hits++;
          last = h ? h[1] : last + (j || i ? 0.2 : 0);
          return last;
        });
      });
      return { on, hits };
    };
    const a = go(true);
    return (a.hits > 0.6 * n ? a : go(false)).on;
  }
  function grains(o, t0, T) {
    const st = { ready: null, words: [] },
      lines = [].concat(o.title).map((h, i) => ({
        heavy: i > 0,
        words: String(h)
          .replace(/<em>(.*?)<\/em>/g, (m, x) =>
            x
              .split(' ')
              .map((q) => '\u0001' + q)
              .join(' '),
          )
          .replace(/<[^>]+>/g, '')
          .split(/\s+/)
          .filter(Boolean)
          .map((x) => ({ text: x.replace('\u0001', ''), key: x[0] === '\u0001' })),
      }));
    if (o.url) lines.push({ url: true, words: [{ text: o.url }] });
    const on = onsets(lines, T, t0);
    if (o.url && o.at && o.at.url != null) on[on.length - 1][0] = at(o.at.url);
    const H = (n) => Math.imul(n ^ 6143, 2654435761) >>> 0,
      ss = (a, b, x) => {
        const u = clamp((x - a) / (b - a));
        return u * u * (3 - 2 * u);
      };
    st.load = (cv) =>
      st.ready ||
      (st.ready = (async () => {
        const cs = getComputedStyle(document.documentElement),
          fam = cs.getPropertyValue('--display').trim() || 'sans-serif',
          mono = cs.getPropertyValue('--mono').trim() || 'monospace',
          acc = cs.getPropertyValue('--accent').trim(),
          font = (l) => (l.url ? `400 68px ${mono}` : l.heavy ? `800 250px ${fam}` : `400 136px ${fam}`);
        await Promise.all(lines.map((l) => document.fonts.load(font(l), 'Ab').catch(() => 0)));
        const g = cv.getContext('2d');
        let y = 140;
        const big = Math.max(
            ...lines
              .filter((l) => !l.url)
              .map((l) => ((g.font = font(l)), g.measureText(l.words.map((w) => w.text).join(' ')).width)),
          ),
          k = Math.min(1, 2480 / big); // a long title is set smaller, all its lines by one factor
        lines.forEach((l, i) => {
          if (i) y += l.url ? 122 : i === 1 ? 266 * k : 246 * k;
          const size = l.url ? 68 : (l.heavy ? 250 : 136) * k,
            f = font(l).replace(/\d+px/, f2(size) + 'px');
          g.font = f;
          g.letterSpacing = l.url ? '0px' : f2(size * (l.heavy ? -0.032 : -0.015)) + 'px';
          const sp = g.measureText(' ').width * 0.8;
          let x = i ? 0 : 8;
          l.words.forEach((w, j) => {
            const wd = g.measureText(w.text).width;
            st.words.push({
              ...w,
              f,
              x,
              y,
              w: wd,
              size,
              url: l.url,
              light: !l.heavy && !l.url,
              onset: on[i][j],
              ls: g.letterSpacing,
            });
            x += wd + sp;
          });
        });
        cv.previousElementSibling.style.height = f2((y + 420) * 0.425) + 'px';
        const warm = g.createLinearGradient(0, 0, 2300, 0);
        warm.addColorStop(0, 'rgb(255,233,206)');
        warm.addColorStop(0.45, 'rgb(250,246,238)');
        warm.addColorStop(1, 'rgb(250,248,242)');
        st.warm = warm;
        st.acc = acc;
        const off = document.createElement('canvas');
        off.width = CW;
        off.height = CH;
        const c = off.getContext('2d', { willReadFrequently: true });
        st.words.forEach((w, wi) => {
          const x0 = Math.max(0, Math.floor(w.x) - 4),
            y0 = Math.max(0, Math.floor(w.y - w.size * 1.05)),
            x1 = Math.min(CW, Math.ceil(w.x + w.w) + 4),
            y1 = Math.min(CH, Math.ceil(w.y + w.size * 0.35)),
            step = w.url ? 2 : w.light ? 3 : 4,
            ps = [];
          c.clearRect(0, 0, CW, CH);
          c.font = w.f;
          c.letterSpacing = w.ls;
          c.fillStyle = '#fff';
          c.fillText(w.text, w.x, w.y);
          const d = c.getImageData(x0, y0, x1 - x0, y1 - y0).data;
          for (let yy = y0; yy < y1; yy++)
            for (let xx = x0; xx < x1; xx++)
              if (yy % step === 0 && xx % step === ((yy / step) | 0) % step && d[((yy - y0) * (x1 - x0) + xx - x0) * 4 + 3] > 120)
                ps.push([xx, yy]);
          w.g = ps.map(([ix, iy], j) => {
            const s = H(j + wi * 100003),
              gg = (s & 255) / 255,
              r = ((s >>> 8) & 255) / 255,
              base = 0.205 + 0.42 * r ** 2.35 + 0.21 * gg ** 9;
            return { ix, iy, g: gg, r, d: base * (1 + 0.11 * ss(0.47, 0.69, base)), lag: (ix - w.x) / Math.max(1, w.w) };
          });
        });
      })());
    /** Every word gathers out of fine grains in 0.3 s and is whole on its own sound. */
    st.draw = (cv, t, a0) => {
      const c = cv.getContext('2d');
      c.clearRect(0, 0, CW, CH);
      set(cv.previousElementSibling, 'opacity', f2(ss(a0, a0 + 0.25, t), 3));
      for (const w of st.words) {
        const D = w.url ? 0.22 : 0.3,
          G = w.url ? 0.04 : 0.06,
          T0 = w.onset - D - G,
          solid = ss(w.onset - 0.05, w.onset, t);
        if (t < T0) continue;
        if (solid < 1) {
          const sc = w.size * 2.3,
            px = w.x + w.w * 1.05,
            py = w.y - w.size * 0.55;
          for (const p of w.g) {
            const q = clamp((t - T0 - p.lag * G) / D);
            if (q <= 0) continue;
            const m = (1 - q) ** 2.2 - 0.07 * Math.sin(Math.PI * q) * q,
              dx = (p.ix - px) / sc,
              dy = (p.iy - py) / sc,
              d2 = dx * dx + dy * dy,
              ds = Math.sqrt(d2) + 0.025,
              e = Math.exp(-1.65 * d2),
              f = 0.23 + 0.52 * p.r,
              wv = 0.025 + 0.29 * e;
            let ox = m * (e * ((dx / ds) * f + 0.36) + wv * Math.sin(p.iy * 0.023 + t * 1.3 + p.g * 3)),
              oy =
                m * (e * ((dy / ds) * f - 0.058 - 0.18 - 0.48 * p.g) - 0.04 + wv * Math.cos(p.ix * 0.017 + t * 0.89 + p.r * 3));
            const cu = 0.35 * m * e * Math.sin(t * 1.42 + p.iy / sc + p.g * 1.32),
              gl = Math.max(m, 0.35 * (1 - q)),
              gt = (0.5 + 0.5 * Math.sin(6.283 * p.g + t * (1.1 + p.r))) ** 5,
              sv = Math.min(255, 269 * (0.84 + 0.16 * p.r)),
              wm = p.g > 0.86 ? gt * 0.6 : 0;
            ox -= dy * cu;
            oy += dx * cu;
            c.globalAlpha = (1 - solid) * ss(0, 0.12, q) * (0.55 + 0.45 * gl);
            c.fillStyle = `rgb(${Math.min(255, sv + wm * 36) | 0},${Math.min(255, sv + 9 - wm * 4) | 0},${Math.min(255, sv + 22 - wm * 45) | 0})`;
            c.beginPath();
            c.arc(
              p.ix + sc * ox,
              p.iy + sc * oy,
              Math.max(0.45, 8.6 * p.d * (0.83 + 0.24 * gt) * 0.5) * (w.url ? 0.55 : w.light ? 0.75 : 1),
              0,
              6.2832,
            );
            c.fill();
          }
        }
        if (solid > 0) {
          c.globalAlpha = solid;
          c.font = w.f;
          c.letterSpacing = w.ls;
          c.fillStyle = w.url ? 'rgba(250,248,242,.86)' : w.key ? st.acc : st.warm;
          c.shadowColor = 'rgba(0,0,0,.62)';
          c.shadowBlur = 64;
          c.shadowOffsetX = -10;
          c.shadowOffsetY = 22;
          c.fillText(w.text, w.x, w.y);
          c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
        }
      }
      c.globalAlpha = 1;
    };
    return st;
  }
  /** o: { media (the room, or the result), title: ['a light line', 'heavy', 'heavy <em>lines.</em>'], url, lines: ['the page', 'the skills'] (chips
          at the lower left), below: ['linked', 'below.'] (a label over them), credit: ['sponsored by', 'a name'] (upper left),
          at: { title (or one phrase a line), url, lines, below, credit }, off (the labels leave) } */
  K.end = (id, o) => {
    const T = o.at || {},
      t0 = at(o.from),
      tT = T.title != null ? (isList(T.title) ? at(T.title[0]) : at(T.title)) : t0,
      G = o.title ? grains(o, tT, isList(T.title) ? T.title : null) : null;
    return scene(
      id,
      o,
      `${full('m')}${G ? `<div class="en-t"><i></i><canvas width="${CW}" height="${CH}"></canvas></div>` : ''}
        ${o.credit ? glass('tag', 'cr', `<span class="n">:: ${esc(o.credit[0])} ::</span>${esc(o.credit[1])}`, 'left:144px;top:108px') : ''}
        ${o.below ? glass('two', 'bl', `<span class="s1 w">${esc(o.below[0])}</span><span class="s2 w"><em>${esc(o.below[1])}</em></span>`, 'left:144px;top:704px') : ''}
        <div class="en-r">${(o.lines || []).map((l, i) => glass('tag', 'e' + i, esc(l))).join('')}</div>`,
      (t, $, s, b) => {
        const c = cutsOf(o.media, s.from),
          z = o.off != null ? at(o.off) : Infinity,
          ps = [F.pair($('.m'), t, c)];
        if (o.below) showWords($('.bl'), t, b('below', 0.3), z);
        if (o.credit) show($('.cr'), t, b('credit', 1), z);
        (o.lines || []).forEach((l, i) => show($('.e' + i), t, b('lines', o.below ? 0.65 : 1, i, 0.15), z));
        // a shot that is over goes on as a slow push, never a stop
        let cur = c && c[0];
        for (const x of c || []) if (t >= at(x[0])) cur = x;
        const end =
            cur && isClip(cur[1]) && !(cur[4] && (cur[4].loop || cur[4].pingpong))
              ? at(cur[0]) + (F.dur(cur[1]) - (cur[2] || 0)) / (cur[3] ?? 1)
              : s.from,
          u = Math.max(0, t - end);
        set($('.m'), 'transform', u > 0 ? `scale(${f2(1 + 0.004 * u + 0.009 * (1 - Math.exp(-u / 1.5)), 5)})` : '');
        if (G) {
          const cv = $('canvas'),
            d = () => G.draw(cv, t, tT - 0.4);
          ps.push(G.words.length && G.warm ? (d(), null) : G.load(cv).then(d));
        }
        return all(ps);
      },
      { ground: false, exit: false },
    );
  };
})();
