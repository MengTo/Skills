/* kit.js: the shared parts of the scene kit. The scenes are in kit-result.js (hook demo board desk chapter steps numbers say end),
   kit-agent.js (prompt agent code files) and kit-choice.js (pair grid compare dodont site). Every builder is K.name(id, o) and makes one scene.
   o.from      the phrase it starts on (required). It lasts until the next scene starts.
   o.chapter   'a' … (for --chapter in the tools)     o.mood, o.ground, o.cam, o.drift   as F.scene
   o.chips     [[phrase, 'words', 'key words', until?], …]   short labels, lower left, one at a time
   o.ptr       [[phrase, 'css selector' | [x, y], click?], …]   a pointer, only when the scene is about the click
   o.zoom      [[phrase, 'selector' | rect | null, { fill, dur }], …]   camera moves on the window, each on its word
   o.keys      [[phrase, 'Space', 'dodge'], …]   a key cap as it is pressed, with what it does (games, shortcuts)
   o.marks     [[phrase, 'ring' | 'pin', [x, y, w, h], 'label', until?], …]   marks on the page in the scene's window, in % of it
   media       a key of media.json, or cuts on words: [[phrase, key, from s, rate, { loop, pingpong, cut }], …]
   Anything bespoke: K.custom, or F.scene with the same parts (K.win, K.pic, K.title, K.chipsOf …). */
(function () {
  'use strict';
  const { A, at, ease, expo, mj, clamp, lerp, f2, esc, set, vis, all } = F;
  const K = {};
  /** A window 5 % clear of every edge whose body is exactly 16:9, so a 4K page capture is never cropped or enlarged. */
  const WIN = (K.WIN = { x: 148, y: 57, w: 1624, h: 966, bar: 52 });
  /** cam: 'beside' on K.demo, K.prompt and K.agent: the window makes room and stands clear of the camera box. The box never moves. */
  const BESIDE = { x: 96, y: 200, w: 1280, h: 772 },
    place = (o) => (o.cam === 'beside' ? BESIDE : {});
  const cutsOf = (m, t0) =>
    m == null
      ? null
      : typeof m === 'string'
        ? [[t0, m]]
        : Array.isArray(m)
          ? m
          : [[m.at ?? t0, m.key, m.from || 0, m.rate ?? 1, m]];
  const pic = (K.pic = (cls, style = '', extra = '') =>
    `<div class="fb ${cls}" data-pic style="${style}"><img class="a" alt=""><img class="b" alt="">${extra}</div>`);
  const win = (K.win = (o = {}) => {
    const b = { ...WIN, ...o };
    return `<div class="win ${o.cls || ''}" data-window style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><div class="bar" data-ui><i></i><i></i><i></i><span>${esc(o.title || '')}</span></div><div class="body">${o.html || ''}</div></div>`;
  });
  const title = (K.title2 = (tt, o = {}) =>
    tt
      ? `<div class="plane"><h1 class="ttl t-${o.size || 'm'}${o.right ? ' r' : ''}" data-maxw="${o.maxw || 1632}" style="${o.pos || 'left:144px;top:380px'}"><span class="a">${tt[0]}</span><span class="b">${tt[1]}</span></h1></div>`
      : '');
  const drawTitle = (K.drawTitle = (h, t, t0, leave, o) => {
    if (!h) return;
    F.plane(h, t, t0, { leave, ...o });
    F.words(h.children[0], t, t0, { leave });
    F.words(h.children[1], t, t0 + 0.16, { leave });
  });
  const PTR =
    '<div class="ptr" data-skip><svg viewBox="0 0 34 48"><path d="M3 2V37l8.500-8 6 14 5.300-2.200-5.900-13.800H28z" fill="#111" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/></svg></div>';

  /** One scene with the shared parts: beats from o.at, chips, pointer, zoom. */
  function mk(id, o, html, draw, d = {}) {
    if (o.from == null) throw new Error(`${id}: o.from is required`);
    const t0 = at(o.from),
      T = o.at || {};
    const one = (v) => !Array.isArray(v) || (typeof v[0] === 'string' && typeof v[1] === 'number'); // 'phrase' or ['phrase', nth], not a list of beats
    const b = (name, off, i, gap = 0) => {
      const v = T[name];
      if (i != null)
        return v != null && !one(v)
          ? v[i] != null
            ? at(v[i])
            : at(v[v.length - 1]) + (i - v.length + 1) * gap
          : v != null
            ? at(v) + i * gap
            : t0 + off + i * gap;
      return v != null ? at(v) : t0 + off;
    };
    // what is there at the cut has already arrived: a part due in a scene's first 0.2 s starts 0.45 s before it, so no scene opens on nothing
    b.v = (...a) => {
      const x = b(...a);
      return x <= t0 + 0.2 ? Math.min(x, t0) - 0.45 : x;
    };
    for (const v of Object.values(T)) (one(v) ? [v] : v).forEach((x) => at(x));
    const chips = (o.chips || []).map((c) => [at(c[0]), c[1], c[2], c[3] != null ? at(c[3]) : Infinity]);
    chips.forEach((c) => F.sfx('tick', c[0]));
    (o.ptr || []).forEach((p) => p[2] && F.sfx('click', p[0]));
    (o.zoom || []).forEach((z) => {
      at(z[0]);
      F.sfx('whoosh', z[0]);
    });
    const caps = (o.keys || []).map((k) => [at(k[0]), k[1], k[2]]);
    caps.forEach((k) => F.sfx('key', k[0]));
    const marks = (o.marks || []).map((m) => [at(m[0]), ...m.slice(1, 4), m[4] != null ? at(m[4]) : Infinity]);
    marks.forEach((m) => F.sfx('tick', m[0]));
    F.scene(id, o.from, {
      ...d,
      chapter: o.chapter,
      mood: o.mood ?? d.mood,
      ground: o.ground ?? d.ground,
      cam: o.cam,
      drift: o.drift ?? d.drift,
      exit: o.exit,
      css: o.css,
      html: `${html}${chips.map((c, i) => `<p class="chip c${i}">${c[1] ? esc(c[1]) + ' ' : ''}${c[2] ? `<b>${esc(c[2])}</b>` : ''}</p>`).join('')}${caps.map((k, i) => `<p class="keycap q${i}"><kbd>${esc(k[1])}</kbd>${esc(k[2] || '')}</p>`).join('')}${o.ptr ? PTR : ''}`,
      draw: (t, $, s) => {
        const r = draw(t, $, s, b);
        chips.forEach((c, i) =>
          F.pop(
            $('.chip.c' + i),
            t,
            c[0],
            Math.min(chips[i + 1] ? chips[i + 1][0] - 0.35 : Infinity, o.chipsOff ? at(o.chipsOff) : Infinity, c[3]),
          ),
        );
        caps.forEach((k, i) => {
          const e = $('.q' + i),
            d = Math.exp(-((t - k[0] - 0.12) ** 2) / 0.006);
          F.pop(e, t, k[0] - 0.15, Math.min(k[0] + 1.5, caps[i + 1] ? caps[i + 1][0] - 0.4 : Infinity));
          set(e.firstChild, 'transform', `translateY(${f2(5 * d, 1)}px)`);
        });
        if (o.ptr) F.pointer($('.ptr'), t, o.ptr);
        if (marks.length) {
          const h = $('.m') || $('.fb') || $('.body') || $('.card') || document.getElementById(id);
          if (!h._mk) {
            h._mk = 1;
            h.insertAdjacentHTML(
              'beforeend',
              marks
                .map(
                  (m, i) =>
                    `<div class="mark ${m[1]} k${i}" style="left:${m[2][0]}%;top:${m[2][1]}%;${m[1] === 'ring' ? `width:${m[2][2]}%;height:${m[2][3]}%` : ''}"><i></i>${m[3] ? `<b>${esc(m[3])}</b>` : ''}</div>`,
                )
                .join(''),
            );
          }
          marks.forEach((m, i) => {
            const e = $('.k' + i),
              k = expo(t, m[0], m[0] + 0.45),
              q = ease(t, m[4], m[4] + 0.3);
            vis(e, t >= m[0] && q < 1);
            set(e, 'opacity', f2(Math.min(1, k * 1.4) * (1 - q), 3));
            set(e.firstChild, 'transform', m[1] === 'ring' ? `scale(${f2(1 + (1 - k) * 0.12, 4)})` : `scale(${f2(k, 3)})`);
          });
        }
        return r;
      },
    });
    return { id, t0, b };
  }
  K.mk = mk;
  const PRE = 0.4;
  /** The key sounds of a typed line: one a letter, about 11 a second, never two under 55 ms apart. */
  function keySounds(text, a, z, quiet) {
    const { T, had } = F.typeTimes(text, a, z);
    let last = -1;
    [...text].forEach((c, i) => {
      if (i < had || T[i] - last < 0.088) return;
      last = T[i];
      F.sfx(c === ' ' ? 'space' : 'key', T[i], quiet ? { gain: -2 } : {});
    });
  }
  K.keySounds = keySounds;

  K.custom = (id, o) => mk(id, o, o.html || '', o.draw || (() => null));
  K.parts = { mk, win, pic, title, drawTitle, cutsOf, place, keySounds, WIN, BESIDE, PRE, PTR };
  window.K = K;
})();
