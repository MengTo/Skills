/* film.js: a long film drawn from one clock, the voice's word times.
   Every scene is a pure function of t (film seconds), and every time in it is a phrase the voice says:
   F.A('the first version') is when that phrase starts. A new voice retimes the whole film without touching a scene.

   Three things drive the same page: tools/render.mjs (one __frame(t) per frame, captured at 4K), tools/stills.mjs and
   tools/probe.mjs (single frames), and a browser (film.html?controls, ?scene=<id>, ?at=<seconds>).

   build/data.js (made by tools/build.mjs) holds the words, the paragraphs, the media and the camera clips.

     F.A(phrase, nth = 1, k = 0)   when the nth saying of phrase starts (its k-th word). Never type a bare film time.
     F.after(phrase, nth)          when its last word ends          F.at(x)   a phrase, [phrase, nth, k] or a number
     F.seg(key)                    paragraph KEY: { start, end, text, section, cam }
     F.scene(id, from, o)          a scene, from that phrase until the next scene starts.
         o: { html, css, draw(t, $, s), setup($), chapter, mood, ground, drift, exit, cam }
     F.frame(img, key, s, o) / F.pair(root, t, cuts)     footage, frame exact, cut on words
     F.words, F.plane, F.land, F.type, F.tick, F.pointer, F.ring, F.zoom, F.lens, F.scan      motion (see each one)
     F.sfx(kind, at, o)            a sound for the mix (tools/sound.mjs places it)
     F.run()                       sorts the scenes, refuses two at one time, starts the film */
(function () {
  'use strict';
  const D = window.FILM_DATA || { words: [], segments: [], media: {}, cams: {}, config: {}, chapters: {} };
  const C = D.config || {},
    W = 1920,
    H = 1080,
    FPS = C.fps || 60,
    SAFE = { x: 144, y: 108 };
  const stage = document.getElementById('stage');

  // ── numbers ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const lin = (t, a, b) => (b === a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const ease = (t, a, b) => {
    const x = lin(t, a, b);
    return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  }; // moves between two rests
  const expo = (t, a, b) => {
    const x = lin(t, a, b);
    return x >= 1 ? 1 : 1 - 2 ** (-10 * x);
  }; // arrivals
  const out3 = (t, a, b) => 1 - (1 - lin(t, a, b)) ** 3;
  const mj = (t, a, b) => {
    const k = lin(t, a, b);
    return k * k * k * (k * (6 * k - 15) + 10);
  }; // the camera: minimum jerk
  const sine = (t, a, b) => 0.5 - 0.5 * Math.cos(Math.PI * lin(t, a, b));
  const bezier = (x1, y1, x2, y2) => (x) => {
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
  const SOFT = bezier(0.2, 0.72, 0.22, 1); // the ease of words and small parts
  const f2 = (x, d = 2) => (+x).toFixed(d);
  /** 0–1, always the same for the same a and b. Nothing on the stage is random. */
  const rnd = (a, b = 0) => {
    let h = Math.imul((a | 0) + 0x632be5ab, 374761393) ^ Math.imul((b | 0) + 0x9e3779b9, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const seedOf = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const set = (el, k, v) => {
    const c = el._st || (el._st = {});
    if (c[k] !== v) {
      c[k] = v;
      el.style[k] = v;
    }
  };
  const vis = (el, on) => set(el, 'visibility', on ? '' : 'hidden');
  const all = (...p) => Promise.all(p.flat(3).filter(Boolean));

  // ── the clock ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const WORDS = D.words || [],
    norm = (w) =>
      String(w)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ''),
    WN = WORDS.map((w) => norm(w[0]));
  const misses = [],
    calls = [],
    memo = new Map();
  const where = () => {
    const m = ((new Error().stack || '').match(/(ch-[\w-]+|[\w-]+)\.js:\d+/g) || []).filter((x) => !/^(film|kit)\.js/.test(x));
    return m[0] || '?';
  };
  function A(phrase, nth = 1, k = 0) {
    const id = phrase + '|' + nth + '|' + k;
    if (memo.has(id)) return memo.get(id);
    const p = String(phrase).split(/\s+/).map(norm).filter(Boolean);
    let hit = -1,
      seen = 0;
    for (let i = 0; i + p.length <= WN.length; i++) if (p.every((x, j) => WN[i + j] === x) && ++seen === nth) hit = i;
    const file = where();
    calls.push({ phrase, nth, count: seen, file });
    let v;
    if (p.length && hit >= 0) v = WORDS[Math.min(WORDS.length - 1, hit + k)][1];
    else {
      misses.push({ phrase, nth, file });
      console.warn(`anchor miss: "${phrase}" #${nth} (${file})`);
      v = 1e6 + misses.length;
    } // parked past the end
    memo.set(id, v);
    return v;
  }
  const at = (x) => (typeof x === 'string' ? A(x) : Array.isArray(x) ? A(...x) : x);
  function after(phrase, nth = 1) {
    const n = String(phrase).split(/\s+/).filter(Boolean).length,
      s = A(phrase, nth, n - 1);
    const w = WORDS.find((x) => x[1] === s);
    return w ? w[2] : s;
  }
  const SEG = D.segments || [];
  function seg(key) {
    const s = SEG.find((x) => x.key === key);
    if (!s) {
      misses.push({ phrase: 'paragraph ' + key, nth: 1, file: where() });
      return null;
    }
    return s;
  }
  /** The middle of the silence before the word at x: a dissolve's middle goes here, never on the word's first sound. */
  const before = (x) => {
    const v = at(x),
      i = WORDS.findIndex((w) => Math.abs(w[1] - v) < 1e-6);
    return i > 0 && WORDS[i - 1][2] < v ? (WORDS[i - 1][2] + v) / 2 : v;
  };
  const VEND = WORDS.length ? WORDS[WORDS.length - 1][2] : 0;
  const grid = (x) => Math.round(x * FPS) / FPS; // every cut sits on the frame grid, or a join shows one frame of the wrong scene

  // ── scenes ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const scenes = [];
  const css = (text) => {
    const s = document.createElement('style');
    s.textContent = text;
    document.head.append(s);
  };
  function scene(id, from, o = {}) {
    if (scenes.some((s) => s.id === id)) throw new Error('two scenes called ' + id);
    const el = o.el || document.createElement('section');
    el.classList.add('scene', ...(o.cls || '').split(' ').filter(Boolean));
    el.id = id;
    if (!o.el) el.innerHTML = o.html || '';
    el.style.display = 'none';
    stage.append(el);
    if (o.css) css(o.css);
    scenes.push({ id, el, from: at(from), file: where(), ...o, $: (q) => el.querySelector(q) });
    return id;
  }

  // ── sounds for the mix ─────────────────────────────────────────────────────────────────────────────────────────────
  const cues = [];
  /** A piece of a real recording at that moment: F.sound('captures/boss.mp4', 'and he jumps', { from: 2.1, dur: 3, gain: -6 }). */
  const sound = (file, t, o = {}) => sfx('file', t, { file, ...o });
  /** kind: key, space, send, click, land, open, tick, hover, scan, whoosh (tools/sound.mjs has their levels). */
  const sfx = (kind, t, o = {}) => {
    const x = at(t);
    if (x < 1e6) cues.push({ kind, t: +x.toFixed(4), ...o });
  };

  // ── footage: frame folders and stills, made by tools/media.mjs ─────────────────────────────────────────────────────
  const MEDIA = D.media || {};
  const used = new Set(); // what a scene really showed: tools/render.mjs --fresh draws it again when one of these was cut again
  const ent = (key) => (used.add(key), MEDIA[key]) || (/[/.]/.test(key) ? { still: key } : (missing.add(key), { missing: key }));
  const missing = new Set();
  // a picture that does not load is remembered, and tools/render.mjs stops on it: a quiet fallback is how a blank frame ships
  const load = (img, src) => {
    if (img._src === src) return null;
    img._src = src;
    img.src = src;
    return img.decode().catch(() => {
      if (img._src === src && !(img.complete && img.naturalWidth)) missing.add(src);
    });
  };
  /** Clip key, s seconds in, into img. Holds its last frame unless o.loop or o.pingpong. A still just shows. */
  function frame(img, key, s = 0, o = {}) {
    if (!img || !key) return null;
    const m = ent(key);
    if (m.missing) {
      const host = img.parentElement;
      if (host && !host.querySelector(':scope > .miss'))
        host.insertAdjacentHTML('beforeend', `<span class="miss" data-skip>missing media: ${esc(key)}</span>`);
      return null;
    }
    if (m.still) return load(img, m.still);
    const n = m.n,
      dur = n / m.fps;
    let x = s;
    if (o.pingpong) {
      const p = 2 * dur - 2 / m.fps;
      x = ((s % p) + p) % p;
      if (x >= dur) x = p - x;
    } else if (o.loop) x = ((s % dur) + dur) % dur;
    const k = clamp(Math.floor(x * m.fps + 1e-6) + 1, 1, n);
    return load(img, m.dir + String(k).padStart(5, '0') + '.' + (m.ext || 'jpg'));
  }
  /** Two stacked <img> (.a under .b) playing cuts [[when, key, from = 0, rate = 1, { loop, pingpong, cut, xf }], …]. A cut
      is a 0.22 s dissolve between the two words, unless { cut: true } (use it when both framings hold the same text). Before the first cut the first clip already plays, so nothing holds. */
  function pair(root, t, cuts) {
    if (!root || !cuts || !cuts.length) return null;
    const a = root.querySelector('.a'),
      b = root.querySelector('.b'),
      S = cuts.map((c, j) => {
        const p = c[4] || {},
          w = p.xf ?? 0.22;
        return [grid(j && !p.cut ? before(c[0]) - w / 2 : at(c[0])), c[1], c[2] || 0, c[3] ?? 1, { ...p, xf: w }];
      });
    let i = 0;
    S.forEach((c, k) => {
      if (t >= c[0] - 1e-6) i = k;
    });
    const play = (img, c) => frame(img, c[1], c[2] + Math.max(0, t - c[0]) * c[3], c[4]);
    const k = i > 0 && !S[i][4].cut ? ease(t, S[i][0], S[i][0] + S[i][4].xf) : 1,
      ps = [play(b, S[i])];
    set(b, 'opacity', f2(k, 4));
    if (k < 1) {
      set(a, 'visibility', 'visible');
      ps.push(play(a, S[i - 1]));
    } else set(a, 'visibility', 'hidden');
    return all(ps);
  }
  const dur = (key) => {
    const m = MEDIA[key];
    return m && m.n ? m.n / m.fps : 0;
  };

  // ── motion ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const splitWords = (el) => {
    if (el._ww) return el._ww;
    const list = [],
      walk = (n) => {
        for (const c of [...n.childNodes]) {
          if (c.nodeType === 3) {
            const fr = document.createDocumentFragment();
            for (const tok of c.nodeValue.split(/(\s+)/)) {
              if (!tok) continue;
              if (!tok.trim()) {
                fr.append(tok);
                continue;
              }
              const s = document.createElement('span');
              s.className = 'ww';
              s.textContent = tok;
              list.push(s);
              fr.append(s);
            }
            c.replaceWith(fr);
          } else if (c.nodeType === 1) walk(c);
        }
      };
    walk(el);
    return (el._ww = list);
  };
  /** Words arrive one by one, in reading order: 0.52 s each, 44 ms apart, from 0.36 em down and 5 px of blur. */
  function words(el, t, t0, o = {}) {
    if (!el) return 0;
    const ws = splitWords(el),
      gap = o.gap ?? 0.044,
      d = o.dur ?? 0.52,
      leave = o.leave ?? Infinity;
    if (t < t0 - 1e-6 || t > leave + 0.3) {
      vis(el, false);
      return 0;
    }
    vis(el, true);
    const q = ease(t, leave, leave + 0.3);
    let last = 0;
    ws.forEach((w, i) => {
      const k = SOFT(clamp((t - t0 - Math.min(i, 10) * gap) / d)),
        b = (1 - k) * 5 + q * 4;
      last = k;
      set(w, 'opacity', f2(k * (1 - q), 4));
      set(w, 'transform', k < 1 || q ? `translateY(${f2((1 - k) * 0.36 - q * 0.12, 4)}em)` : '');
      set(w, 'filter', b > 0.02 ? `blur(${f2(b)}px)` : '');
    });
    return last * (1 - q);
  }
  /** A title as a flat plane in 3D (inside .plane, perspective 1500 px): swings in from 52° and 720 px deep in 0.85 s,
      rests 9° off the lens and keeps drifting closer, 5 px a second. */
  function plane(el, t, t0, o = {}) {
    if (!el) return 0;
    const leave = o.leave ?? Infinity;
    if (t < t0 - 0.1 || t > leave + 0.35) {
      vis(el, false);
      return 0;
    }
    vis(el, true);
    const e = 1 - (1 - clamp((t - t0 + 0.1) / (o.dur ?? 0.85))) ** 4,
      q = ease(t, leave, leave + 0.35),
      side = o.side ?? (el.classList.contains('r') ? -1 : 1);
    const yaw = side * ((o.yaw ?? 9) + 52 * (1 - e)),
      pitch = (o.pitch ?? 3) - 12 * (1 - e),
      z = -720 * (1 - e) - 60 + Math.min(60, 5 * Math.max(0, t - t0)) + q * 40;
    set(el, 'transform', `translate3d(0,0,${f2(z, 1)}px) rotateY(${f2(yaw, 3)}deg) rotateX(${f2(pitch, 3)}deg)`);
    set(el, 'opacity', f2(Math.min(1, e * 1.4) * (1 - q), 4));
    return e * (1 - q);
  }
  /** A card or window flying in from depth to rest: 1.1 s, 60 px up, 300 px back. o: x y z ry rx dur after leave */
  function land(el, t, t0, o = {}) {
    if (!el) return 0;
    const leave = o.leave ?? Infinity;
    if (t < t0 - 1e-6 || t > leave + 0.3) {
      vis(el, false);
      return 0;
    }
    vis(el, true);
    const p = expo(t, t0, t0 + (o.dur ?? 1.1)),
      k = 1 - p,
      q = ease(t, leave, leave + 0.3);
    set(el, 'opacity', f2(Math.min(1, p * 1.5) * (1 - q), 3));
    set(
      el,
      'transform',
      `translate3d(${f2(k * (o.x ?? 0), 1)}px,${f2(k * (o.y ?? 60) - q * 16, 1)}px,${f2(-k * (o.z ?? 300), 1)}px) rotateY(${f2(k * (o.ry ?? 0))}deg) rotateX(${f2(k * (o.rx ?? 0))}deg) ${o.after || ''}`,
    );
    return p * (1 - q);
  }
  /** A part fading up in place (chips, labels, captions): 0.45 s, 18 px, 0.96 → 1. */
  function pop(el, t, t0, leave = Infinity, o = {}) {
    if (!el) return 0;
    if (t < t0 - 1e-6 || t > leave + 0.35) {
      vis(el, false);
      return 0;
    }
    vis(el, true);
    const k = expo(t, t0, t0 + (o.dur ?? 0.45)),
      q = ease(t, leave, leave + 0.35);
    set(el, 'opacity', f2(Math.min(1, k * 1.25) * (1 - q), 3));
    set(
      el,
      'transform',
      `translateY(${f2((1 - k) * (o.y ?? 18), 1)}px) scale(${f2((0.96 + 0.04 * k) * (1 - 0.04 * q), 4)}) ${o.after || ''}`,
    );
    return k * (1 - q);
  }
  /** A number rolling in: each digit up from 3 below, 0.45 s, 40 ms apart, then it holds. */
  function tick(el, t, t0, text) {
    if (!el) return;
    const s = String(text);
    if (el._tick !== s) {
      el._tick = s;
      el.innerHTML = [...s]
        .map((c) =>
          /\d/.test(c)
            ? `<span class="dg"><span class="col">${[3, 2, 1, 0].map((d) => `<i>${(+c - d + 10) % 10}</i>`).join('')}</span></span>`
            : `<span class="dc">${esc(c)}</span>`,
        )
        .join('');
    }
    vis(el, t >= t0 - 0.05);
    [...el.children].forEach((g, i) => {
      const k = 1 - (1 - clamp((t - t0 - i * 0.04) / 0.45)) ** 3,
        b = (1 - k) * 6;
      set(g, 'opacity', f2(Math.min(1, k * 1.6), 3));
      set(g, 'filter', b > 0.05 ? `blur(${f2(b)}px)` : '');
      const c = g.firstElementChild;
      if (c) set(c, 'transform', `translateY(${f2(-3 * k, 4)}lh)`);
    });
  }

  // ── typed prompts: 17 letters a second at most, each letter condensing out of a few fine particles ──────────────────
  /** When each letter of text lands, typed from a and done by b, never faster than 18 nor slower than 15 a second: a line
      that would have to run faster starts with its first letters already there. Returns { T, done, had }. */
  function typeTimes(text, a, b) {
    const n = Math.max(1, text.length),
      d = Math.max(0.05, b - a),
      T = new Float64Array(n);
    if (n / d > 18) {
      const K = Math.min(n, Math.floor(d * 17) + 1),
        g = K > 1 ? d / (K - 1) : 0,
        had = n - K;
      for (let i = 0; i < n; i++) T[i] = i < had ? a : a + (i - had) * g;
      return { T, done: b, had };
    }
    const cps = Math.max(15, n / d);
    for (let i = 0; i < n; i++) T[i] = a + i / cps;
    return { T, done: a + n / cps, had: 0 };
  }
  /** Types text into el. o: { to (done by), leave, particles (true), flow (an app's field: it grows as the words come) } → when done */
  function type(el, t, text, t0, o = {}) {
    if (!el) return Infinity;
    const s = String(text);
    if (!el._ty || el._ty.s !== s || el._ty.a !== t0) {
      const k = typeTimes(s, t0, o.to ?? t0 + s.length / 17);
      el.innerHTML =
        s
          .split(/(\s+)/)
          .map((w) =>
            /^\s*$/.test(w)
              ? esc(w)
              : `<span class="tw">${[...w].map((c) => `<span class="tc">${esc(c)}</span>`).join('')}</span>`,
          )
          .join('') + '<i class="caret"></i><canvas class="tp" data-skip></canvas>';
      const idx = [];
      [...s].forEach((c, i) => {
        if (!/\s/.test(c)) idx.push(i);
      });
      el._ty = {
        s,
        a: t0,
        ...k,
        cs: [...el.querySelectorAll('.tc')],
        idx,
        caret: el.querySelector('.caret'),
        cv: el.querySelector('.tp'),
        sd: seedOf(s),
      };
    }
    const Y = el._ty,
      leave = o.leave ?? Infinity,
      gone = ease(t, leave, leave + 0.35);
    vis(el, t >= t0 - 1e-6 && gone < 1);
    set(el, 'opacity', f2(1 - gone, 3));
    let last = null;
    const young = [];
    Y.cs.forEach((c, j) => {
      const a = Y.T[Y.idx[j]],
        u = t - a;
      if (o.flow && c === c.parentNode.firstChild) set(c.parentNode, 'display', u < 0 ? 'none' : '');
      if (u < 0) {
        set(c, 'opacity', '0');
        return;
      }
      last = c;
      const k = 1 - (1 - clamp(u / 0.2)) ** 3;
      set(c, 'opacity', f2(k, 3));
      if (u < 0.26 && Y.idx[j] >= Y.had) young.push([c, u, j]);
    });
    if (last && Y.caret.previousSibling !== last && Y.caret.parentNode !== last) last.append(Y.caret);
    set(Y.caret, 'opacity', f2(t >= t0 ? 1 - clamp((t - Y.done - 0.2) / 0.25) : 0, 3));
    if (o.particles !== false) particles(el, Y, young);
    return Y.done;
  }
  /** Fourteen soft points a letter, from about a letter's width away, converging on it as it sharpens. */
  function particles(el, Y, young) {
    const cv = Y.cv,
      w = el.clientWidth,
      h = el.clientHeight,
      r = window.devicePixelRatio || 1,
      pad = 24;
    if (!young.length) {
      if (Y.drawn) {
        cv.width = cv.width;
        Y.drawn = false;
      }
      return;
    }
    const cw = Math.ceil((w + pad * 2) * r),
      ch = Math.ceil((h + pad * 2) * r);
    if (cv.width !== cw || cv.height !== ch) {
      cv.width = cw;
      cv.height = ch;
      cv.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px;pointer-events:none`;
    }
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cw, ch);
    g.save();
    g.scale(r, r);
    g.translate(pad, pad);
    Y.drawn = true;
    const acc = getComputedStyle(el).getPropertyValue('--accent').trim() || '#fff';
    for (const [c, u, j] of young) {
      let x = c.offsetLeft,
        y = c.offsetTop;
      for (let p = c.offsetParent; p && p !== el; p = p.offsetParent) {
        x += p.offsetLeft;
        y += p.offsetTop;
      }
      const ww = c.offsetWidth,
        hh = c.offsetHeight,
        R = 0.22;
      for (let p = 0; p < 14; p++) {
        const k1 = rnd(j * 37 + p, Y.sd),
          k2 = rnd(j * 37 + p, Y.sd + 1),
          k3 = rnd(j * 37 + p, Y.sd + 2),
          k = 1 - (1 - clamp(u / (R * (0.72 + 0.28 * k3)))) ** 3,
          th = 6.283 * k1,
          rho = (0.3 + 0.7 * k2) * ww * 0.85 * (1 - k);
        const a = 0.85 * Math.min(1, u / 0.035) * (1 - clamp((u / R - 0.5) / 0.5));
        if (a < 0.02) continue;
        g.globalAlpha = a;
        g.fillStyle = k2 < 0.4 ? '#fff' : acc;
        g.beginPath();
        g.arc(
          x + ww * (0.15 + 0.7 * k3) + Math.cos(th) * rho,
          y + hh * (0.28 + 0.44 * k2) + Math.sin(th) * rho * 0.8,
          0.7,
          0,
          6.283,
        );
        g.fill();
      }
    }
    g.restore();
  }

  // ── pointer and highlight ──────────────────────────────────────────────────────────────────────────────────────────
  /** The point (stage px) of an element of the scene: 'sel' or ['sel', 0.5, 0.5]; [x, y] stays as it is. */
  const pointOf = (root, p) => {
    if (typeof p === 'string') p = [p];
    if (typeof p[0] === 'number') return p;
    const e = root.querySelector(p[0]);
    if (!e) return [W / 2, H / 2];
    const r = rectOf(e);
    return [r.x + r.w * (p[1] ?? 0.5), r.y + r.h * (p[2] ?? 0.5)];
  };
  const rectOf = (e) => {
    const s = stage.getBoundingClientRect(),
      k = s.width / W || 1,
      r = e.getBoundingClientRect();
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  };
  /** A pointer on path [[when, target, click?], …]: minimum-jerk moves that take as long as the distance asks and arrive on
      their word, a slight arc, a ring on the click. Show it only when the scene is about the click. */
  function pointer(el, t, path) {
    if (!el || !path.length) return;
    const P = path.map((p) => [at(p[0]), p[1], p[2]]),
      sc = el.closest('.scene'),
      first = P[0][0] - 0.5;
    if (!el._ring) {
      el.insertAdjacentHTML('beforeend', '<i class="pr"></i>');
      el._ring = el.lastElementChild;
    }
    const leave = P[P.length - 1][0] + 1.4;
    if (t < first || t > leave + 0.3) {
      vis(el, false);
      return;
    }
    vis(el, true);
    set(el, 'opacity', f2(ease(t, first, first + 0.3) * (1 - ease(t, leave, leave + 0.3)), 3));
    let xy = pointOf(sc, P[0][1]),
      press = 0,
      ring = 0;
    for (let i = 1; i < P.length; i++) {
      const q = pointOf(sc, P[i][1]),
        d = Math.hypot(q[0] - xy[0], q[1] - xy[1]),
        T = clamp(0.45 + d / 1500, 0.4, 1.4),
        x = clamp((t - P[i][0] + T) / T);
      if (x <= 0) break;
      const k = x * x * x * (x * (6 * x - 15) + 10),
        bow = Math.sin(Math.PI * k) * d * 0.05;
      xy = [
        lerp(xy[0], q[0], k) - (d ? ((q[1] - xy[1]) / d) * bow : 0),
        lerp(xy[1], q[1], k) + (d ? ((q[0] - xy[0]) / d) * bow : 0),
      ];
    }
    for (const p of P)
      if (p[2]) {
        press = Math.max(press, Math.exp(-((t - p[0]) ** 2) / 0.006));
        if (t >= p[0] && t < p[0] + 0.3) ring = (t - p[0]) / 0.3;
      }
    const o =
      el.parentElement === sc
        ? [0, 0]
        : (() => {
            const r = rectOf(el.parentElement);
            return [r.x, r.y];
          })();
    set(el, 'transform', `translate(${f2(xy[0] - o[0], 1)}px,${f2(xy[1] - o[1], 1)}px) scale(${f2(1 - 0.1 * press, 3)})`);
    set(el._ring, 'opacity', ring ? f2(0.85 * (1 - ring), 3) : '0');
    set(el._ring, 'transform', `scale(${f2(0.35 + 0.75 * (1 - (1 - ring) ** 3), 3)})`);
  }
  /** One highlight rule for the whole film: an even 8 px gap round the target, its corner radius + 8, a 2.5 px line. Drawn
      inside the target's own parent so every move carries it. Never a filled band, never across text. */
  function ring(target, t, t0, leave = Infinity, gap = 8) {
    if (!target) return;
    let r = target._hl;
    if (!r) {
      r = document.createElement('i');
      r.className = 'hl';
      r.dataset.skip = '';
      target.offsetParent.append(r);
      target._hl = r;
    }
    const k = expo(t, t0, t0 + 0.4) * (1 - ease(t, leave, leave + 0.25));
    vis(r, k > 0.01);
    if (k <= 0.01) return;
    const g = gap + (1 - expo(t, t0, t0 + 0.4)) * 10;
    set(r, 'left', target.offsetLeft - g + 'px');
    set(r, 'top', target.offsetTop - g + 'px');
    set(r, 'width', target.offsetWidth + 2 * g + 'px');
    set(r, 'height', target.offsetHeight + 2 * g + 'px');
    set(r, 'borderRadius', (parseFloat(getComputedStyle(target).borderRadius) || 6) + g + 'px');
    set(r, 'opacity', f2(k, 3));
  }

  // ── the camera on a window: painted once, then only moved ──────────────────────────────────────────────────────────
  /** Zooms el to keys [[when, rect | 'sel' | null, { fill = 0.8, dur = 1.1, fx, fy, tight }], …]. el fills a box that clips it (a
      window's body), so the window itself stays whole. A changing scale on live text makes Chromium set each line on the pixel
      grid again every frame, and the text ticks: so the content is painted once at o.P (its largest zoom) in a layer that only
      moves. P: 1 for pictures (painted every frame, they stay smooth). Returns the zoom (1 = whole). */
  function zoom(el, t, keys, o = {}) {
    let Z = el._z;
    if (!Z) {
      const pre = document.createElement('div');
      pre.className = 'zpre';
      while (el.firstChild) pre.append(el.firstChild);
      Z = el._z = { pre, W: el.offsetWidth || W, H: el.offsetHeight || H, P: o.P || 2 };
      el.append(pre);
      el.style.transformOrigin = '0 0';
      if (Z.P > 1) el.style.willChange = 'transform';
      pre.style.zoom = Z.P;
      pre.style.width = Z.W + 'px';
      pre.style.height = Z.H + 'px';
    }
    const w0 = Z.W,
      h0 = Z.H,
      full = { x: 0, y: 0, w: w0, h: h0 },
      fit = (k) => {
        let r = k[1];
        const p = k[2] || {};
        if (!r) return full;
        if (typeof r === 'string') {
          const e = el.querySelector(r);
          if (!e || !e.offsetWidth) return full;
          let x = 0,
            y = 0;
          for (let q = e; q && q !== Z.pre; q = q.offsetParent) {
            x += q.offsetLeft;
            y += q.offsetTop;
          }
          r = { x, y, w: e.offsetWidth, h: e.offsetHeight };
        }
        // never tighter than 760 × 400 round a small part (a lone line has no context), never past o.max, always inside
        if (!p.tight) {
          const w = Math.max(r.w, 760),
            h = Math.max(r.h, 400);
          r = { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h };
        }
        const z = Math.max(1, Math.min(((p.fill ?? 0.8) * w0) / r.w, (0.9 * h0) / r.h, o.max || 2)),
          w = w0 / z,
          h = h0 / z;
        return {
          x: clamp(r.x + r.w / 2 - (p.fx ?? 0.5) * w, 0, w0 - w),
          y: clamp(r.y + r.h / 2 - (p.fy ?? 0.5) * h, 0, h0 - h),
          w,
          h,
        };
      };
    let v = full,
      i = -1;
    keys.forEach((k, j) => {
      if (t >= at(k[0])) i = j;
    });
    if (i >= 0) {
      const a = i ? Z['v' + (i - 1)] || fit(keys[i - 1]) : full,
        b = fit(keys[i]),
        k = mj(t, at(keys[i][0]), at(keys[i][0]) + ((keys[i][2] || {}).dur ?? 1.1));
      Z['v' + i] = b;
      v = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) };
    }
    const z = w0 / v.w,
      push = 1 + (o.push ?? 0.003) * Math.max(0, t - (o.from ?? t)),
      s = z * push,
      cx = v.x + v.w / 2,
      cy = v.y + v.h / 2; // a slow push, so a waiting window is never a frozen frame
    set(el, 'transform', `translate(${f2(w0 / 2 - cx * s, 4)}px,${f2(h0 / 2 - cy * s, 4)}px) scale(${f2(s / Z.P, 8)})`);
    return z;
  }
  /** The lens: an emphasis beat on one window. The plane turns a few degrees in true perspective (ry 11, rx 3, 2100 px) and
      pushes in 1.08; a little blur grows with depth away from the subject (10 stacked slices of backdrop blur cut by
      half-planes), which stays sharp. One beat at a time, back to flat before the next. beat: { in, out, at: rect, ry, rx, push } */
  function lens(el, t, b, o = {}) {
    const host = el.parentElement,
      N = 10,
      B = o.blur ?? 8;
    let X = el._lens;
    if (!X) {
      const box = document.createElement('div');
      box.className = 'lensfx';
      box.dataset.skip = '';
      const sl = [];
      let prev = 0;
      for (let i = 0; i < N; i++) {
        const q = (B * (i + 1)) / N,
          d = document.createElement('i');
        d.style.backdropFilter = `blur(${f2(Math.sqrt(q * q - prev * prev), 3)}px)`;
        prev = q;
        box.append(d);
        sl.push(d);
      }
      host.append(box);
      X = el._lens = { box, sl };
    }
    const k = ease(t, at(b.in), at(b.in) + 1) * (1 - ease(t, at(b.out), at(b.out) + 0.8));
    if (k < 0.0005) {
      set(el, 'transform', '');
      set(X.box, 'display', 'none');
      el.removeAttribute('data-lens');
      return 0;
    }
    el.setAttribute('data-lens', '');
    const r = b.at || { x: 660, y: 340, w: 600, h: 400 },
      c = [r.x + r.w / 2, r.y + r.h / 2],
      age = Math.max(0, t - at(b.in));
    const ry = ((b.ry ?? 11) + 1.1 * Math.sin(age * 0.23 + 0.6)) * k,
      rx = ((b.rx ?? 3) + 0.6 * Math.sin(age * 0.17 + 2)) * k,
      s = 1 + ((b.push ?? 1.08) * (1 + 0.004 * Math.min(age, 10)) - 1) * k;
    const to = [lerp(c[0], lerp(c[0], W / 2, 0.34), k), lerp(c[1], lerp(c[1], H / 2, 0.34), k)];
    set(el, 'transformOrigin', `${f2(c[0])}px ${f2(c[1])}px`);
    set(
      el,
      'transform',
      `translate(${f2(to[0] - c[0], 4)}px,${f2(to[1] - c[1], 4)}px) perspective(2100px) rotateY(${f2(ry, 5)}deg) rotateX(${f2(rx, 5)}deg) scale(${f2(s, 7)})`,
    );
    set(X.box, 'display', 'block');
    const band = (r.w / 2) * s + 40,
      reach = W * 0.42;
    X.sl.forEach((d, i) => {
      const m = band + (reach * (i + 0.5)) / N,
        L = f2(to[0] - m, 1),
        R = f2(to[0] + m, 1);
      set(d, 'clipPath', `path(evenodd,'M0 0L${L} 0L${L} ${H}L0 ${H}ZM${R} 0L${W} 0L${W} ${H}L${R} ${H}Z')`);
      set(d, 'opacity', f2(k, 4));
    });
    return k;
  }
  /** A picture arriving by a scan: a slanted band of dots crosses it and the picture is there behind the band (0.7 s). */
  function scan(box, t, t0, o = {}) {
    if (!box) return 0;
    const d = o.dur ?? 0.9,
      k = lin(t, t0, t0 + d);
    vis(box, t >= t0 - 1e-6);
    if (t < t0 - 1e-6) return 0;
    let X = box._scan;
    if (!X) {
      const cv = document.createElement('canvas');
      cv.className = 'scan';
      cv.dataset.skip = '';
      box.append(cv);
      X = box._scan = { cv };
    }
    const w = box.clientWidth,
      h = box.clientHeight,
      sl = 0.2 * h,
      x = lerp(-sl - 60, w + 60, out3(k, 0, 1)),
      img = box.firstElementChild;
    set(img, 'clipPath', k >= 1 ? '' : `polygon(0 0,${f2(x + sl, 1)}px 0,${f2(x, 1)}px 100%,0 100%)`);
    const r = window.devicePixelRatio || 1;
    if (k >= 1) {
      if (X.on) {
        X.cv.width = 1;
        X.on = false;
      }
      return 1;
    }
    if (!X.on) {
      X.cv.width = w * r;
      X.cv.height = h * r;
      X.on = true;
    }
    const g = X.cv.getContext('2d');
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, h);
    const acc = getComputedStyle(box).getPropertyValue('--accent').trim() || '#fff';
    for (let yy = 3; yy < h; yy += 5.5) {
      const ex = x + sl * (1 - yy / h);
      for (let xx = Math.max(2, ex - 10 - ((ex - 10) % 5.5)); xx < Math.min(w, ex + 150); xx += 5.5) {
        const q = (xx - ex) / 150,
          a = q < 0 ? 0.9 : (1 - q) ** 2 * (0.35 + 0.65 * rnd(xx | 0, yy | 0));
        if (a < 0.04) continue;
        g.globalAlpha = a;
        g.fillStyle = q < 0.12 ? '#fff' : acc;
        g.beginPath();
        g.arc(xx, yy, 0.85, 0, 6.283);
        g.fill();
      }
    }
    return k;
  }
  /** The four corners of a screen in a still or a frame → the matrix that puts a 1920 × 1080 page exactly on it. */
  function quad(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const a1 = x1 - x2,
      a2 = x3 - x2,
      a3 = x0 - x1 + x2 - x3,
      b1 = y1 - y2,
      b2 = y3 - y2,
      b3 = y0 - y1 + y2 - y3,
      den = a1 * b2 - a2 * b1,
      g = (a3 * b2 - a2 * b3) / den,
      i = (a1 * b3 - a3 * b1) / den;
    const m = [
      (x1 - x0 + g * x1) / w,
      (x3 - x0 + i * x3) / h,
      x0,
      (y1 - y0 + g * y1) / w,
      (y3 - y0 + i * y3) / h,
      y0,
      g / w,
      i / h,
    ];
    return `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => +v.toFixed(9)).join(',')})`;
  }

  // ── the person on camera: one box over every scene, frame exact to the voice, never graded ─────────────────────────
  const CAMS = D.cams || {},
    CB = C.camera || {},
    BOX = {
      corner: CB.box || { x: 1456, y: 652, w: 320, h: 320, r: 22 },
      half: { x: 1000, y: 108, w: 776, h: 864, r: 32 },
      full: { x: 0, y: 0, w: W, h: H, r: 0 },
    };
  BOX.beside = BOX.corner;
  const spans = (D.camSpans || []).map((s) => ({ ...s }));
  const SIL =
    '<svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMax slice"><rect width="160" height="160" fill="#23252b"/><circle cx="80" cy="66" r="27" fill="#3a3d46"/><path d="M22 160c3-38 28-50 58-50s55 12 58 50z" fill="#3a3d46"/></svg>';
  let camEl = null;
  const faces = [];
  function camera(t, cur) {
    faces.length = 0;
    const sp = spans.find((s) => t >= s.from - 1e-6 && t < s.to + 0.35),
      off = cur && cur.cam === false;
    if (!camEl) {
      if (!spans.length) return null;
      stage.insertAdjacentHTML('beforeend', '<div class="cam" data-pic data-cam><img alt=""></div>');
      camEl = stage.lastElementChild;
    }
    if (!sp || off || (window.__final && !CAMS[sp.key])) {
      vis(camEl, false);
      return null;
    } // no stand-in in anything you hand over
    const lay = cur && typeof cur.cam === 'string' ? cur.cam : 'corner',
      prev = cur && cur.prevCam,
      B0 = BOX[prev] || BOX[lay],
      B1 = BOX[lay],
      m = prev ? ease(t, cur.from, cur.from + 0.54) : 1;
    const b = Object.fromEntries(['x', 'y', 'w', 'h', 'r'].map((k) => [k, lerp(B0[k], B1[k], m)])),
      ki = expo(t, sp.from, sp.from + 0.45),
      ko = ease(t, sp.to, sp.to + 0.35);
    vis(camEl, true);
    for (const [k, v] of [
      ['left', b.x],
      ['top', b.y],
      ['width', b.w],
      ['height', b.h],
      ['borderRadius', b.r],
    ])
      set(camEl, k, f2(v) + 'px');
    set(camEl, 'opacity', f2(Math.min(1, ki * 1.25) * (1 - ko), 3));
    set(camEl, 'transform', `translateY(${f2((1 - ki) * 18, 1)}px) scale(${f2((0.96 + 0.04 * ki) * (1 - 0.04 * ko), 4)})`);
    faces.push({ key: sp.key, box: b });
    const c = CAMS[sp.key],
      img = camEl.firstElementChild;
    if (c) used.add('cam:' + sp.key);
    if (!c) {
      if (!camEl._sil) {
        camEl._sil = 1;
        camEl.insertAdjacentHTML('beforeend', `<div class="sil">${SIL}<span data-skip>STAND-IN</span></div>`);
      }
      set(camEl.querySelector('.sil'), 'display', 'block');
      set(img, 'display', 'none');
      return null;
    }
    if (camEl._sil) set(camEl.querySelector('.sil'), 'display', 'none');
    // the clip's full height fills the box and only its sides are cropped: never a zoom on the face
    const s = Math.max(b.w / c.w, b.h / c.h),
      fx = c.face ? c.face[0] + c.face[2] / 2 : c.w / 2;
    set(img, 'display', 'block');
    set(img, 'width', f2(c.w * s) + 'px');
    set(img, 'height', f2(c.h * s) + 'px');
    set(img, 'left', f2(clamp(b.w / 2 - fx * s, b.w - c.w * s, 0)) + 'px');
    set(img, 'top', f2((b.h - c.h * s) / 2) + 'px');
    const k = clamp(Math.floor((t - c.start) * c.fps + 1e-6) + 1, 1, c.n);
    return load(img, c.dir + String(k).padStart(5, '0') + '.' + c.ext);
  }

  // ── the film ───────────────────────────────────────────────────────────────────────────────────────────────────────
  function run(o = {}) {
    const q = new URLSearchParams(location.search);
    const parked = scenes.filter((s) => s.from >= 1e6);
    parked.forEach((s) => console.error(`scene ${s.id} (${s.file}) starts on a phrase the voice doesn't say: left out`));
    const L = scenes.filter((s) => s.from < 1e6).sort((a, b) => a.from - b.from);
    if (!L.length) throw new Error('no scenes');
    L[0].from = 0;
    // the film ends with the voice; while later chapters have no scenes yet, it ends with the chapter its last scene is in
    const tail = L[L.length - 1].from,
      sec = (SEG.findLast((s) => s.start <= tail + 0.05) || {}).section,
      stop = SEG.findLast((s) => s.section === sec),
      end = grid(o.end ?? C.end ?? (stop && stop !== SEG[SEG.length - 1] ? stop.end : VEND) + 1.2);
    L.forEach((s, i) => {
      s.at0 = s.from;
      s.from = grid(s.from);
      if (i && s.from <= L[i - 1].from) throw new Error(`two scenes start on one frame: ${L[i - 1].id} and ${s.id}`);
    });
    L.forEach((s, i) => {
      s.to = L[i + 1] ? L[i + 1].from : end;
      s.soft = s.exit === true;
      s.prevCam =
        i && typeof L[i - 1].cam === 'string' && L[i - 1].cam !== s.cam
          ? L[i - 1].cam
          : i && typeof s.cam === 'string'
            ? 'corner'
            : null;
    });
    const fitStage = () => {
      const k = Math.min(innerWidth / W, (innerHeight - (q.has('controls') ? 44 : 0)) / H) || 1;
      stage.style.transform = k === 1 ? '' : `scale(${k})`;
      stage.style.left = Math.max(0, (innerWidth - W * k) / 2) + 'px';
    };
    addEventListener('resize', fitStage);
    fitStage();
    if (window.World) window.World.init(stage);
    if (D.estimated && !window.__final)
      stage.insertAdjacentHTML(
        'beforeend',
        `<div class="est" data-skip>${esc(D.voice === 'scratch' ? 'draft voice' : 'estimated clock')}</div>`,
      );
    let fade = null;
    const draw = (t) => {
      const i = Math.max(
          0,
          L.findLastIndex((s) => t >= s.from - 1e-6),
        ),
        s = L[i],
        ps = [];
      for (const x of L) if (x !== s && x.el.style.display !== 'none') x.el.style.display = 'none';
      if (s.el.style.display !== 'block') s.el.style.display = 'block';
      if (window.World) ps.push(window.World.draw(t, s, L[i - 1], ease(t, s.from, s.from + 0.7)));
      try {
        if (s.draw) ps.push(s.draw(t, s.$, s));
      } catch (e) {
        if (!s.err) {
          s.err = 1;
          console.error(`scene ${s.id}: ${e.stack || e}`);
        }
      }
      // joins are cuts (a soft exit only where you ask for it, exit: true: over a picture it dips to the bare ground). A slow drift keeps a still alive
      const k = !s.soft ? 0 : ease(t, s.to - 0.3, s.to),
        dx = s.drift === false ? 0 : -0.6 * (t - (s.from + s.to) / 2);
      set(s.el, 'transform', dx || k ? `translate(${f2(dx)}px,${f2(-16 * k)}px)` : '');
      set(s.el, 'opacity', k ? f2(1 - k, 3) : '');
      set(s.el, 'filter', k > 0.002 ? `blur(${f2(9 * k)}px)` : '');
      ps.push(camera(t, s));
      const z = ease(t, end - 1.1, end);
      if (z > 0 || fade) {
        if (!fade) {
          stage.insertAdjacentHTML('beforeend', '<i class="fade" data-skip></i>');
          fade = stage.lastElementChild;
        }
        set(fade, 'opacity', f2(z, 3));
      } // the film goes out to its own ground
      return all(ps);
    };
    let ready = null;
    const prepare = () =>
      ready ||
      (ready = (async () => {
        await Promise.race([
          Promise.all([...document.fonts].map((x) => x.load().catch(() => {}))),
          new Promise((r) => setTimeout(r, 15000)),
        ]);
        await document.fonts.ready;
        for (const s of L) {
          s.el.style.display = 'block';
          for (const h of s.el.querySelectorAll('.ttl[data-maxw]')) fitTitle(h);
          if (s.setup) await s.setup(s.$, s);
          s.el.style.display = 'none';
        }
      })());
    window.__film = {
      W,
      H,
      fps: FPS,
      end,
      estimated: !!D.estimated,
      voice: D.voice || null,
      scenes: L.map((s) => ({ id: s.id, from: s.from, to: s.to, chapter: s.chapter || null, file: s.file })),
      parked: parked.map((s) => s.id),
      misses,
      calls,
      cues,
      faces,
      missing: [...missing],
    };
    window.__missing = () => [...missing];
    window.__used = (clear) => {
      const u = [...used];
      if (clear) used.clear();
      return u;
    };
    window.__ready = prepare;
    let driven = window.__driven === true;
    window.__frame = async (t) => {
      driven = true;
      await prepare();
      await draw(t);
    };
    if (!driven) prepare().then(() => live(draw, L, end, q));
  }
  /** Titles wider than their room are set smaller, both lines by one factor. */
  function fitTitle(h) {
    const m = +h.dataset.maxw,
      a = [...h.children],
      w = Math.max(...a.map((x) => x.scrollWidth));
    if (w > m)
      a.forEach((x) => {
        x.style.fontSize = f2(parseFloat(getComputedStyle(x).fontSize) * (m / w), 1) + 'px';
      });
  }
  function live(draw, L, end, q) {
    const one = L.find((s) => s.id === q.get('scene')),
      a = one ? one.from : 0,
      b = one ? one.to : end,
      au = new Audio(D.voiceFile || '');
    let t = clamp(+q.get('at') || a, a, b),
      on = false,
      last = 0;
    const bar = document.createElement('div');
    bar.className = 'ctl';
    bar.innerHTML = '<button>Play</button><input type="range" step="0.01"><span></span>';
    const [btn, r, lab] = bar.children;
    r.min = a;
    r.max = b;
    if (q.has('controls')) document.body.append(bar);
    const show = () => {
      r.value = t;
      const s = L.findLast((x) => t >= x.from) || L[0];
      lab.textContent = `${Math.floor(t / 60)}:${f2(t % 60, 1).padStart(4, '0')}  ${s.id}`;
      return draw(t);
    };
    const play = (v) => {
      on = v;
      btn.textContent = v ? 'Pause' : 'Play';
      last = performance.now();
      if (D.voiceFile) {
        au.currentTime = t;
        v ? au.play().catch(() => {}) : au.pause();
      }
      if (v) requestAnimationFrame(step);
    };
    const step = async (now) => {
      if (!on) return;
      t = D.voiceFile && !au.paused ? au.currentTime : t + (now - last) / 1000;
      last = now;
      if (t >= b) {
        t = a;
        if (D.voiceFile) au.currentTime = a;
      }
      await show();
      requestAnimationFrame(step);
    };
    btn.onclick = () => play(!on);
    r.oninput = () => {
      t = +r.value;
      if (D.voiceFile) au.currentTime = t;
      show();
    };
    addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        play(!on);
      }
    });
    show();
    if (!q.has('controls') && !q.has('still')) play(true);
  }

  window.F = {
    W,
    H,
    FPS,
    SAFE,
    A,
    at,
    after,
    before,
    seg,
    grid,
    scene,
    css,
    sfx,
    sound,
    frame,
    pair,
    dur,
    words,
    plane,
    land,
    pop,
    tick,
    type,
    typeTimes,
    pointer,
    ring,
    zoom,
    lens,
    scan,
    quad,
    rectOf,
    set,
    vis,
    all,
    ease,
    expo,
    out3,
    mj,
    sine,
    lin,
    lerp,
    clamp,
    rnd,
    seedOf,
    esc,
    f2,
    SOFT,
    MEDIA,
    SEG,
    VEND,
    run,
    config: C,
    data: D,
  };
})();
