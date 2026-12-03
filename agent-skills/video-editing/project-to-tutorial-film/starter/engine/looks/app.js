/* app.js: the Claude desktop app's Code tab, drawn in HTML from a pixel probe of the real window, in the app's own system face.
     CCApp.mount(el, opts)      builds it once inside el (a 1920 × 1080 box); it takes the film's one window place by itself
     CCApp.draw(el, state)      this frame, from state alone:
        items   [{ user: 'the prompt', p }, { tool: 'Read · game.js', done, p }, { text: 'the reply', p }, { media: ['hero'], p }, { files: [...], p }]
        composer { mode: 'typing', text, typed, textK, running }      zoom { part: 'composer' | 'item:2' …, pad, k }      right, browser
     CCApp.ramp(t, a, dur) · CCApp.typedAt(t, a, text, cps) · CCApp.rectOf(el, part)     progress values are 0 to 1, it eases them itself
   The account, its chats and its skills come from film.config.json → "app"; keepOut names never show. */
(function () {
  'use strict';

  const W0 = 1920,
    H0 = 1050;
  const STAGE_W = 1920,
    STAGE_H = 1080;
  const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif";
  const ASC = 0.952,
    DESC = 0.241,
    CAP = 0.7046;
  const capOff = (fs, lh) => (lh - (ASC + DESC) * fs) / 2 + ASC * fs - CAP * fs;
  const topAt = (capTop, fs, lh) => +(capTop - capOff(fs, lh)).toFixed(2);
  const midAt = (mid, fs, lh) => topAt(mid - (CAP * fs) / 2, fs, lh);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const io = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const out = (x) => {
    x = clamp(x);
    return 1 - Math.pow(1 - x, 3);
  };
  const expo = (x) => {
    x = clamp(x);
    return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  };
  const f2 = (v, d = 2) => +(+v).toFixed(d);
  const num = (v, d) => (v === true ? 1 : v === false ? 0 : v == null || isNaN(+v) ? d : +v);
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const st = (el, p, v) => {
    if (!el) return;
    const k = '_s' + p;
    if (el[k] !== v) {
      el[k] = v;
      el.style[p] = v;
    }
  };
  const vis = (el, on) => st(el, 'display', on ? '' : 'none');
  const txt = (el, s) => {
    if (el && el._t !== s) {
      el._t = s;
      el.textContent = s;
    }
  };
  const htm = (el, s) => {
    if (el && el._h !== s) {
      el._h = s;
      el.innerHTML = s;
    }
  };
  const fade = (el, k) => {
    st(el, 'opacity', String(f2(clamp(k), 3)));
    st(el, 'visibility', k > 0.001 ? 'visible' : 'hidden');
  };

  const WIN = (window.L && window.L.WIN) || { x: 58, y: 43, w: 1804, h: 994, r: 27, bar: 52, blur: 26 };

  const COL = {
    bg: '#191919',
    side: '#262625',
    sideLine: '#3b3b3a',
    topLine: '#353535',
    rightLine: '#303030',
    div: '#252525',
    ink: '#efefef',
    dim: '#9c9c9c',
    ph: '#838383',
    bubble: '#252525',
    bubbleInk: '#f0f0f0',
    comp: '#303030',
    compLine: '#414141',
    card: '#222222',
    orange: '#cc7c5e',
    sel: '#464645',
    on: {
      sideInk: '#ededec',
      sideHd: '#a1a1a0',
      selInk: '#f2f2f1',
      title: '#efefef',
      tb: '#d6d6d5',
      tbDim: '#5a5a5a',
      tr: '#c2c2c2',
      seg: '#b8b8b8',
      segOn: '#e6e6e6',
      foot: '#ededec',
    },
    off: {
      sideInk: '#939291',
      sideHd: '#939291',
      selInk: '#a3a2a2',
      title: '#696969',
      tb: '#727271',
      tbDim: '#4c4c4b',
      tr: '#696969',
      seg: '#7c7c7b',
      segOn: '#8a8a89',
      foot: '#939291',
    },
  };

  const I = {
    plus: '<path d="M12 4.6v14.8M4.6 12h14.8"/>',
    search: '<circle cx="10.6" cy="10.6" r="6.9"/><path d="m15.6 15.6 5 5"/>',
    projects:
      '<path d="M7.6 3.4h8.8M5.4 6.6h13.2"/><path d="M4.4 10.2h15.2l-1.1 8.6a2.2 2.2 0 0 1-2.2 1.9H7.7a2.2 2.2 0 0 1-2.2-1.9z"/>',
    artifacts:
      '<rect x="9.4" y="2.9" width="11" height="12.6" rx="2.3" transform="rotate(6 14.9 9.2)"/><rect x="3.4" y="7.6" width="11" height="13.2" rx="2.3" transform="rotate(-6 8.9 14.2)" fill="var(--cca-sidebg)"/>',
    clock: '<circle cx="12" cy="12" r="9.2"/><path d="M12 6.8v5.4l3.2 2.3"/>',
    plug: '<g transform="rotate(45 12 12)"><path d="M12 22v-4.6M9.2 7.6V3M14.8 7.6V3M17.6 7.6v4.8a4.6 4.6 0 0 1-4.6 4.6h-2a4.6 4.6 0 0 1-4.6-4.6V7.6z"/></g>',
    code: '<path d="m8.6 7.4-4.6 4.6 4.6 4.6M15.4 7.4l4.6 4.6-4.6 4.6M13.6 4.4l-3.2 15.2"/>',
    chat: '<path d="M12.4 15.9a7.2 7.2 0 1 0-8.1-2.3l-1.1 3.4h3.6"/><path d="M20.6 16.4a4.1 4.1 0 1 0-1.3 3l.1 1.1h1.9"/>',
    sideL: '<rect x="2.6" y="4.4" width="18.8" height="15.2" rx="3"/><path d="M7.2 8.8v6.4"/>',
    sideR: '<rect x="2.6" y="4.4" width="18.8" height="15.2" rx="3"/><path d="M16.8 8.8v6.4"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    share: '<path d="M12 3.8v10.8M7.4 8.2 12 3.6l4.6 4.6M3.6 13.6v4.2a2.6 2.6 0 0 0 2.6 2.6h11.6a2.6 2.6 0 0 0 2.6-2.6v-4.2"/>',
    list: '<circle cx="4.6" cy="6" r="1.15" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.15" fill="currentColor" stroke="none"/><circle cx="4.6" cy="18" r="1.15" fill="currentColor" stroke="none"/><path d="M9 6h11.2M9 12h11.2M9 18h11.2"/>',
    laptop: '<rect x="5" y="3.6" width="14" height="11" rx="2.2"/><rect x="2.4" y="14.6" width="19.2" height="4.4" rx="1.8"/>',
    folder:
      '<path d="M2.8 6.4a2.2 2.2 0 0 1 2.2-2.2h4.4l2.4 2.8H19a2.2 2.2 0 0 1 2.2 2.2v8.8a2.2 2.2 0 0 1-2.2 2.2H5a2.2 2.2 0 0 1-2.2-2.2z"/>',
    branch:
      '<circle cx="6" cy="5.4" r="2.3"/><circle cx="18" cy="5.4" r="2.3"/><circle cx="6" cy="18.6" r="2.3"/><path d="M6 7.7v8.6M18 7.7v1.6a2.7 2.7 0 0 1-2.7 2.7H6"/>',
    monitor: '<rect x="2.6" y="3.6" width="18.8" height="12.8" rx="2.4"/><path d="M8.8 16.4v3.6h6.4v-3.6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    file: '<path d="M14.6 3H7.2a2.6 2.6 0 0 0-2.6 2.6v12.8A2.6 2.6 0 0 0 7.2 21h9.6a2.6 2.6 0 0 0 2.6-2.6V7.8z"/><path d="M14.6 3v2.8a2 2 0 0 0 2 2h2.8"/>',
    image:
      '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="2.6"/><circle cx="15.2" cy="8.8" r="1.8"/><path d="M3.4 16.6c1.6-2.6 3.4-3.8 5-2.6 1.8 1.4 2.6 4.6 5 6.8"/>',
    film: '<rect x="3.2" y="4.2" width="17.6" height="15.6" rx="2.6"/><path d="m10 9.2 5 2.8-5 2.8z"/>',
    diff: '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="2.6"/><path d="M12 6.8v6.2M8.9 9.9h6.2M8.9 16.6h6.2"/>',
    task: '<path d="M8.6 5.2 15.4 12l-6.8 6.8L1.8 12z"/><path d="m15.4 5.2 6.8 6.8-6.8 6.8"/>',
    mic: '<rect x="8.6" y="2.6" width="6.8" height="11.6" rx="3.4"/><path d="M4.6 10.6a7.4 7.4 0 0 0 14.8 0M12 18v3.4"/>',
    check: '<path d="M5 12.6 9.6 17 19 7.6"/>',
    clip: '<path d="m20.2 11.4-8.4 8.4a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.5 3.5 0 0 1 4.9 4.9l-8.6 8.6a1.7 1.7 0 0 1-2.5-2.5l7.9-7.9"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18M3 12h18"/>',
    x: '<path d="M17 7 7 17M7 7l10 10"/>',
    back: '<path d="m12 19-7-7 7-7M19 12H5"/>',
    fwd: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    reload: '<path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1L20.5 8.5"/><path d="M20.5 3.5v5h-5"/>',
    up: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>',
    dots: '<circle cx="5" cy="12" r="1.55" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.55" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.55" fill="currentColor" stroke="none"/>',
    note: '<path d="M4 5.6A2.6 2.6 0 0 1 6.6 3h10.8A2.6 2.6 0 0 1 20 5.6v8.2a2.6 2.6 0 0 1-2.6 2.6H11l-4.6 4v-4h0A2.4 2.4 0 0 1 4 14z"/>',
    sparkle:
      '<path d="M12 3.6c.5 3.9 2.5 5.9 6.4 6.4-3.9.5-5.9 2.5-6.4 6.4-.5-3.9-2.5-5.9-6.4-6.4 3.9-.5 5.9-2.5 6.4-6.4z"/><path d="M18.4 15.6c.2 1.4.9 2.1 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.1 2-.8 2.2-2.2z"/>',
  };

  const ic = (name, size, x, y, cls = '', sw = 1.5, extra = '') =>
    `<svg class="cca-ic ${cls}" viewBox="0 0 24 24" style="left:${f2(x)}px;top:${f2(y)}px;width:${size}px;height:${size}px;stroke-width:${f2((sw * 24) / size, 3)}"${extra}>${I[name]}</svg>`;

  const icc = (name, size, cx, cy, cls, sw, extra) => ic(name, size, cx - size / 2, cy - size / 2, cls, sw, extra);

  const ici = (name, size, cls = '', sw = 1.5) =>
    `<svg class="cca-ii ${cls}" viewBox="0 0 24 24" style="width:${size}px;height:${size}px;stroke-width:${f2((sw * 24) / size, 3)}">${I[name]}</svg>`;

  const CFG = (window.FILM_DATA || {}).config || {};
  const APP = CFG.app || {}; // film.config.json → "app": { "account", "avatar", "project", "chats": ["…"], "skills": ["…"] }
  const PLUGINS = APP.plugins || [{ name: 'my-plugin', marketplace: 'my-marketplace', version: '1.0.0', enabled: true }];
  const SKILLS = APP.skills || ['frontend-design', 'threejs', 'gsap', 'impeccable', 'animate', 'web-design-guidelines'];
  // names that must never be readable are dropped from every list the window draws
  const OUT = (CFG.keepOut || []).map((x) => String(x).toLowerCase()).filter(Boolean);
  const KEEP_OUT = { test: (x) => OUT.some((n) => String(x).toLowerCase().includes(n)) };
  const clean = (x) => (KEEP_OUT.test(x) ? '' : x);

  const MODELS = ['Fable 5.2', 'Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5'];
  const LEVELS = ['Low', 'Medium', 'High', 'Extra high', 'Max'];

  const SIDE = {
    pinned: (APP.chats || ['New session']).map((t, i) => ({ t, sel: !i })),
    groups: [],
    account: APP.account || 'You',
    avatar: APP.avatar,
  };

  const CSS = `
@font-face { font-family: 'CCA Mono'; font-weight: 100 900; src: url(engine/fonts/GeistMono-Variable.woff2) format('woff2'); }
.cca { position: absolute; left: 0; top: 0; width: ${STAGE_W}px; height: ${STAGE_H}px; pointer-events: none; overflow: hidden; }
.cca-view { position: absolute; left: 0; top: 0; width: ${STAGE_W}px; height: ${STAGE_H}px; }
.cca-cam { position: absolute; left: 0; top: 0; width: ${STAGE_W}px; height: ${STAGE_H}px; transform-origin: 0 0; will-change: transform; }
.cca-pre { position: absolute; left: 0; top: 0; width: ${STAGE_W}px; height: ${STAGE_H}px; transform-origin: 0 0; }
.cca.cca-legacy .cca-cam { will-change: auto; }
.cca-win { position: absolute; transform-origin: 0 0; border-radius: 12px; box-shadow: var(--win-shadow, 0 34px 100px rgba(0,0,0,.62)); }
.cca-win > .cca-rim { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 40;
  box-shadow: inset 0 0 0 calc(var(--lg-hair, .5px) / var(--cca-s, 1)) var(--lg-ink, #d6e4fc); -webkit-mask: var(--lg-mask, none); mask: var(--lg-mask, none); }
.cca-app { --cca-sidebg: ${COL.side}; position: relative; overflow: hidden; border-radius: 12px; background: ${COL.bg}; color: ${COL.ink};
  font-family: ${FONT}; font-size: 15px; line-height: 22px; font-weight: 400; letter-spacing: 0; text-align: left;
  -webkit-font-smoothing: antialiased; font-kerning: normal; text-rendering: auto; }
.cca-app * { box-sizing: border-box; }
.cca-app p { margin: 0; }
.cca-ic { position: absolute; display: block; overflow: visible; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
.cca-ii { display: block; flex: none; overflow: visible; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
.cca-ab { position: absolute; white-space: nowrap; }
/* sidebar */
.cca-side { position: absolute; left: 0; top: 0; bottom: 0; width: 310px; background: ${COL.side}; border-right: 1px solid ${COL.sideLine}; color: var(--cca-side-ink); }
.cca-lt { position: absolute; top: 15px; width: 14px; height: 14px; border-radius: 50%; }
.cca-seg { position: absolute; left: 231px; top: 8px; width: 69px; height: 27.5px; border-radius: 8px; background: #353534; }
.cca-seg b { position: absolute; left: 34px; top: 0; width: 35px; height: 27.5px; border-radius: 7.5px; background: #4a4a49; box-shadow: inset 0 0 0 1px #5d5d5d; }
.cca-nav { position: absolute; left: 44px; font-size: 14px; line-height: 20px; }
.cca-beta { position: absolute; left: 105px; top: 124px; width: 38.5px; height: 18px; border-radius: 6px; background: #313130; color: #989898; font-size: 11.5px; line-height: 18px; text-align: center; }
.cca-shd { position: absolute; left: 18.5px; font-size: 12.5px; line-height: 18px; color: var(--cca-side-hd); display: flex; align-items: center; gap: 7px; white-space: nowrap; }
.cca-srow { position: absolute; left: 8px; width: 293px; height: 32px; border-radius: 8px; }
.cca-srow.sel { background: ${COL.sel}; color: var(--cca-sel-ink); }
.cca-srow .tx { position: absolute; top: 6px; font-size: 14px; line-height: 20px; white-space: nowrap; display: flex; align-items: center; gap: 7px; }
.cca-srow .dot { position: absolute; left: 273.5px; top: 13.25px; width: 5.5px; height: 5.5px; border-radius: 50%; background: #797979; }
.cca-foot { position: absolute; left: 0; right: 0; bottom: 0; height: 45px; border-top: 1px solid #404040; }
.cca-av { position: absolute; left: 16px; top: 11.5px; width: 20px; height: 20px; border-radius: 50%; background: #459a80; color: #fff; font-size: 11px; line-height: 20px; text-align: center; font-weight: 500; }
/* title bar */
.cca-top { position: absolute; left: 310px; right: 0; top: 0; height: 45px; background: linear-gradient(180deg, #ffffff0d, #ffffff03), rgba(25,25,25,.62); -webkit-backdrop-filter: blur(28px) saturate(125%); backdrop-filter: blur(28px) saturate(125%); border-bottom: 1px solid ${COL.topLine}; box-shadow: inset 0 1px 0 #ffffff1f; z-index: 6; }
.cca-title { position: absolute; left: 21px; font-size: 14px; line-height: 20px; white-space: nowrap; }
.cca-trbg { position: absolute; top: 8px; width: 27.5px; height: 27.5px; border-radius: 8px; background: #2a2a2a; }
/* transcript */
.cca-main { position: absolute; top: 0; bottom: 0; overflow: hidden; }
.cca-items { position: absolute; left: 0; top: 0; width: 100%; height: 100%; transform-origin: 0 0; }
.cca-ipre { position: absolute; left: 0; top: 0; width: 100%; height: 100%; transform-origin: 0 0; }
.cca.cca-legacy .cca-items { will-change: auto; }
.cca-it { position: absolute; left: 0; top: 0; }
.cca-tx { padding-left: 3.5px; color: ${COL.ink}; }
.cca-tx p + p { margin-top: 12px; }
.cca-tx b, .cca-tx strong { font-weight: 600; }
.cca-tx code { font: 13px/1 ui-monospace, 'SF Mono', Menlo, monospace; background: #2a2a2a; border-radius: 4px; padding: 2px 5px; }
.cca-tx .w { transition: none; }
.cca-u { display: flex; flex-direction: column; align-items: flex-end; gap: 8.5px; }
.cca-ub { max-width: 620px; padding: 11.5px 17px; border-radius: 12px; background: ${COL.bubble}; color: ${COL.bubbleInk}; white-space: pre-wrap; overflow-wrap: anywhere; }
.cca-att { position: relative; width: 480px; height: 270px; border-radius: 7px; overflow: hidden; background: #0b0b0c; box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.cca-att img, .cca-mc img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.cca-att::after, .cca-mc::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.cca-tl { height: 38px; display: flex; align-items: center; color: ${COL.dim}; white-space: nowrap; }
.cca-dots { position: absolute; left: 7px; top: 12.25px; width: 13.5px; height: 13.5px; }
.cca-dots b { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: ${COL.orange}; }
.cca-dots b:nth-child(1) { left: 0; top: 0; } .cca-dots b:nth-child(2) { left: 10px; top: 0; } .cca-dots b:nth-child(3) { left: 10px; top: 9.5px; } .cca-dots b:nth-child(4) { left: 0; top: 9.5px; }
.cca-tl .d { margin-left: 36px; overflow: hidden; text-overflow: ellipsis; }
.cca-tl .du { margin-left: 10.5px; flex: none; }
.cca-tl .cv { margin-left: 8.5px; flex: none; }
.cca-tl.done .cca-dots b { background: #6e6e6e; }
.cca-det { margin: 0 0 0 37px; border-radius: 8px; background: #1f1f1f; box-shadow: inset 0 0 0 1px #2a2a2a; overflow: hidden; }
.cca-det pre { margin: 0; padding: 10px 12px; font: 12.5px/19px ui-monospace, 'SF Mono', Menlo, monospace; color: #cfcfcf; white-space: pre-wrap; overflow-wrap: anywhere; }
.cca-plan { border-radius: 12px; box-shadow: inset 0 0 0 1px ${COL.card}; padding: 17px 17px 11px; }
.cca-plan .hd { font-size: 12px; line-height: 16px; color: ${COL.dim}; margin-left: -1px; }
.cca-plan .r { position: relative; height: 28px; font-size: 14px; line-height: 28px; color: ${COL.dim}; padding-left: 19.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cca-plan .r.doing { color: ${COL.ink}; }
.cca-plan .r .pi { position: absolute; left: 0; top: 7px; width: 14px; height: 14px; }
.cca-plan .r .pi svg { position: absolute; inset: 0; width: 14px; height: 14px; overflow: visible; }
.cca-md { display: flex; flex-wrap: wrap; gap: 8px; }
.cca-mc { position: relative; border-radius: 7px; overflow: hidden; background: #0b0b0c; }
.cca-files { display: flex; flex-wrap: wrap; gap: 8px; padding-left: 4.5px; }
.cca-chip { display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 12px 0 10px; border-radius: 8px; background: ${COL.bubble}; box-shadow: inset 0 0 0 1px #303030; font-size: 13.5px; line-height: 30px; color: ${COL.ink}; white-space: nowrap; }
.cca-chip svg { color: ${COL.dim}; }
/* composer */
.cca-comp { position: absolute; border-radius: 12px; background: ${COL.comp}; box-shadow: inset 0 0 0 1px ${COL.compLine}; overflow: hidden; z-index: 3; }
.cca-ctext, .cca-ph { position: absolute; left: 44px; right: 84px; font-size: 15px; line-height: 22px; white-space: pre-wrap; overflow-wrap: anywhere; }
.cca-ph { color: ${COL.ph}; white-space: nowrap; }
.cca-ctext { color: ${COL.ink}; }
.cca-ctext .ip { color: ${COL.dim}; }
.cca-caret { display: inline-block; width: 1.5px; height: 18px; margin-left: 1px; vertical-align: -3.5px; background: ${COL.ink}; }
.cca-stop { position: absolute; width: 12px; height: 12px; border-radius: 3px; background: #f0f0f0; }
.cca-micbg { position: absolute; width: 30px; height: 30px; border-radius: 50%; background: #f0f0f0; }
.cca-meter { position: absolute; height: 18px; width: 40px; display: flex; align-items: center; gap: 3px; }
.cca-meter b { display: block; width: 3px; border-radius: 1.5px; background: #f0f0f0; }
.cca-cchips { position: absolute; left: 12px; right: 12px; top: 10px; height: 30px; display: flex; gap: 8px; }
.cca-cchips .cca-chip { background: #3a3a3a; box-shadow: none; }
.cca-cchips .cca-chip .th { width: 22px; height: 15px; border-radius: 3px; background: #555 center / cover no-repeat; flex: none; }
.cca-queue { position: absolute; z-index: 2; display: flex; justify-content: flex-end; }
.cca-queue .q { max-width: 560px; padding: 9px 14px; border-radius: 12px; background: #202020; box-shadow: inset 0 0 0 1px #2e2e2e; color: ${COL.dim}; font-size: 14px; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cca-queue .q em { font-style: normal; color: #6f6f6f; margin-right: 8px; }
.cca-model { position: absolute; font-size: 13.2px; line-height: 18px; white-space: nowrap; display: flex; align-items: center; color: ${COL.ink}; }
.cca-model .lv { color: ${COL.dim}; margin-left: 6.5px; }
.cca-model .au { margin-left: 15.5px; }
.cca-model svg { margin-left: 16.5px; overflow: visible; }
.cca-menu { position: absolute; z-index: 8; border-radius: 12px; background: #262626; box-shadow: inset 0 0 0 1px #3a3a3a, 0 18px 50px rgba(0,0,0,.55); padding: 6px; transform-origin: 100% 100%; }
.cca-menu .mh { height: 28px; padding: 0 10px; font-size: 12px; line-height: 28px; color: ${COL.dim}; }
.cca-menu .mr { position: relative; height: 32px; padding: 0 34px 0 10px; border-radius: 7px; font-size: 14px; line-height: 32px; color: ${COL.ink}; white-space: nowrap; display: flex; align-items: center; gap: 9px; }
.cca-menu .mr .ck { position: absolute; right: 10px; top: 9px; width: 14px; height: 14px; }
.cca-menu .md { height: 1px; margin: 6px 4px; background: #3a3a3a; }
.cca-menu .hl { position: absolute; left: 6px; right: 6px; height: 32px; border-radius: 7px; background: #383838; }
/* right panel */
.cca-right { position: absolute; top: 45px; bottom: 0; width: 320px; border-left: 1px solid ${COL.rightLine}; z-index: 2; background: ${COL.bg}; }
.cca-rr { position: absolute; left: 0; right: 0; height: 32px; }
.cca-rr .h { position: absolute; left: 16.5px; top: 6px; font-size: 13px; line-height: 18px; color: ${COL.ink}; white-space: nowrap; display: flex; align-items: center; gap: 0; }
.cca-rr .l { position: absolute; left: 46px; top: 5px; right: 16px; font-size: 14px; line-height: 20px; color: ${COL.ink}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cca-rr .l em { font-style: normal; color: ${COL.dim}; }
.cca-rr .v { position: absolute; right: 16px; top: 6px; font-size: 13px; line-height: 18px; color: ${COL.dim}; white-space: nowrap; display: flex; align-items: center; }
.cca-rr .m { position: absolute; left: 16.5px; top: 5px; font-size: 14px; line-height: 20px; color: ${COL.dim}; }
.cca-rr .tm { position: absolute; right: 44px; top: 6px; font-size: 13px; line-height: 18px; color: ${COL.dim}; }
.cca-rr .sq { position: absolute; right: 19px; top: 10px; width: 10px; height: 10px; border-radius: 2.5px; background: ${COL.ink}; }
.cca-rr .ln { position: absolute; left: 16.5px; right: 16px; top: 15.5px; height: 1px; background: ${COL.div}; }
.cca-rr .ok { color: #6fbf73; }
.cca-rr .cca-ic, .cca-rr .cca-ii { color: ${COL.dim}; } .cca-rr .cca-ic.gear { color: ${COL.ink}; } .cca-rr .h .cca-ii { color: ${COL.ink}; } .cca-pr .cca-ic { color: #7c7c7c; }
.cca-tog { position: absolute; right: 16px; top: 7.5px; width: 29px; height: 15.5px; border-radius: 7.75px; background: linear-gradient(90deg, #797979, #707070); }
.cca-tog i { position: absolute; right: 2px; top: 2.25px; width: 11px; height: 11px; border-radius: 50%; background: #fff; }
.cca-bar { position: relative; width: 24px; height: 10px; border-radius: 5px; background: #302f2f; margin-left: 7px; }
.cca-bar i { position: absolute; left: 2px; top: 2px; height: 6px; border-radius: 3px; background: #797979; }
.cca-pr { position: absolute; right: 16px; top: 3px; width: 101.5px; height: 24px; border-radius: 6px; background: #252525; color: #7c7c7c; font-size: 14px; line-height: 24px; }
.cca-pr span { position: absolute; left: 8.5px; } .cca-pr i { position: absolute; left: 76.5px; top: 5px; width: 1px; height: 14px; background: #2d2d2d; }
/* browser pane */
.cca-bp { position: absolute; top: 0; bottom: 0; background: ${COL.bg}; border-left: 1px solid ${COL.rightLine}; overflow: hidden; z-index: 7; }
.cca-bp-bar { position: absolute; left: 0; right: 0; top: 0; height: 45px; border-bottom: 1px solid ${COL.topLine}; }
.cca-bp-tab { position: absolute; left: 8px; top: 8.5px; height: 27px; width: 207px; border-radius: 8px; background: #3b3b3b; color: #d6d6d6; font-size: 13.5px; line-height: 27px; }
.cca-bp-tab .tt { position: absolute; left: 38.5px; right: 30px; top: 0; white-space: nowrap; overflow: hidden; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 18px), transparent); }
.cca-bp-nav { position: absolute; left: 0; right: 0; top: 45px; height: 45px; border-bottom: 1px solid ${COL.topLine}; }
.cca-bp-url { position: absolute; left: 104.5px; right: 41px; top: 9px; height: 26.5px; border-radius: 6px; background: #252424; font-size: 14px; line-height: 26.5px; text-align: center; white-space: nowrap; overflow: hidden; color: #ebebeb; }
.cca-bp-url em { font-style: normal; color: #8f8f8f; }
.cca-bp-page { position: absolute; left: 0; right: 0; top: 90px; bottom: 0; overflow: hidden; background: #0a0a0a; }
.cca-bp-page img { position: absolute; left: 0; top: 0; width: 100%; display: block; }
.cca-ann { position: absolute; border-radius: 10px; box-shadow: inset 0 0 0 2px #d97757; background: rgba(217,119,87,.10); }
.cca-ann .n { position: absolute; left: -11px; top: -11px; width: 22px; height: 22px; border-radius: 50%; background: #d97757; color: #fff; font-size: 12px; line-height: 22px; text-align: center; font-weight: 600; }
.cca-note { position: absolute; width: 300px; border-radius: 12px; background: #262626; box-shadow: inset 0 0 0 1px #414141, 0 16px 44px rgba(0,0,0,.6); padding: 10px 44px 10px 14px; font-size: 14px; line-height: 20px; color: ${COL.ink}; min-height: 40px; }
.cca-note .ph { color: ${COL.ph}; }
.cca-note .sb { position: absolute; right: 8px; bottom: 8px; width: 24px; height: 24px; border-radius: 50%; background: #f0f0f0; color: #191919; }
.cca-fly { position: absolute; z-index: 9; }
/* plugins view */
.cca-plug { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: hidden; }
.cca-plug .ttl { position: absolute; font-size: 22px; line-height: 28px; font-weight: 600; color: ${COL.ink}; letter-spacing: -.01em; }
.cca-plug .sh { position: absolute; font-size: 13px; line-height: 18px; color: ${COL.dim}; }
.cca-plug .pc { position: absolute; height: 64px; border-radius: 12px; box-shadow: inset 0 0 0 1px ${COL.card}; }
.cca-plug .pc .pic { position: absolute; left: 14px; top: 14px; width: 36px; height: 36px; border-radius: 9px; background: #2a2a2a; color: #cfcfcf; }
.cca-plug .pc .nm { position: absolute; left: 62px; top: 12px; font-size: 15px; line-height: 20px; }
.cca-plug .pc .sb { position: absolute; left: 62px; top: 33px; font-size: 13px; line-height: 18px; color: ${COL.dim}; }
.cca-plug .pc .cca-tog { top: 24.5px; right: 16px; }
.cca-plug .sk { position: absolute; height: 34px; border-radius: 8px; font-size: 14px; line-height: 34px; padding-left: 36px; color: ${COL.ink}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cca-plug .sk svg { position: absolute; left: 10px; top: 9px; color: ${COL.dim}; }
.cca-plug .sk.hl { background: #2a2a2a; }
.cca-plug .lst { position: absolute; overflow: hidden; }
/* pointer and caption */
.cca-ptr { position: absolute; left: 0; top: 0; width: 22px; height: 31px; z-index: 20; filter: drop-shadow(0 2px 3px rgba(0,0,0,.55)); transform-origin: 3px 2px; }
.cca-cap { position: absolute; margin: 0; padding: 8px 16px 7px; border-radius: 10px; background: rgba(10,10,10,.85); font: 400 28px/1.3 'Geist Mono', 'CCA Mono', ui-monospace, monospace; color: #bdbbbb; white-space: nowrap; letter-spacing: 0; z-index: 30; }
`;
  function injectCSS() {
    if (document.getElementById('cca-css')) return;
    const s = document.createElement('style');
    s.id = 'cca-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const setSrc = (img, src) => {
    if (img.dataset.src === src) return null;
    img.dataset.src = src;
    img.src = src;
    return img.decode ? img.decode().catch(() => {}) : null;
  };
  function setMedia(img, m) {
    if (!img || m == null) return null;
    if (typeof m === 'string') m = /[/.]/.test(m) ? { src: m } : { media: m };
    if (m.src) return setSrc(img, m.src);
    if (window.F3 && typeof window.F3.frame === 'function') {
      try {
        return window.F3.frame(img, m.media, m.s || 0, { loop: m.loop, pingpong: m.pingpong });
      } catch (e) {
        console.warn('CCApp:', e.message);
        return null;
      }
    }
    const E = (window.F3MEDIA || {})[m.media];
    if (!E) {
      console.warn('CCApp: no media ' + m.media);
      return null;
    }
    if (E.still) return setSrc(img, E.still);
    const dur = E.n / E.fps,
      s = m.s || 0;
    let x;
    if (m.loop === false) x = clamp(s, 0, dur - 1 / E.fps);
    else if (m.pingpong) {
      const p = 2 * dur - 2 / E.fps,
        y = ((s % p) + p) % p;
      x = y < dur ? y : p - y;
    } else x = ((s % dur) + dur) % dur;
    const k = Math.max(1, Math.min(E.n, Math.floor(x * E.fps + 1e-6) + 1));
    return setSrc(img, E.dir + String(k).padStart(4, '0') + '.' + (E.ext || 'jpg'));
  }
  const mediaKind = (name) =>
    /\.(png|jpe?g|webp|gif)$/i.test(name) ? 'image' : /\.(mp4|mov|webm)$/i.test(name) ? 'film' : 'file';

  function sidebarHTML(side) {
    const navs = [
      ['plus', 17.5, 'New', 0, 0],
      ['search', 17.2, 'Search', 0, 0],
      ['projects', 19.5, 'Projects', 0, 0],
      ['artifacts', 18.7, 'Artifacts', 0.5, 0.75],
      ['clock', 18.4, 'Scheduled', 0, 0],
      ['plug', 18.4, 'Plugins', -0.75, 0],
    ];
    let h = `<div class="cca-lt" style="left:17px"></div><div class="cca-lt" style="left:40px"></div><div class="cca-lt" style="left:63px"></div>
      <span class="cca-tbi">${icc('sideL', 18, 97.75, 22.25)}</span><span class="cca-tbi">${icc('left', 18, 125.75, 21.75)}</span><span class="cca-tbi dim">${icc('right', 18, 153.75, 21.75)}</span>
      <div class="cca-seg"><b></b><span class="sg0">${icc('chat', 19.5, 17.75, 13.75)}</span><span class="sg1">${icc('code', 19.5, 51.75, 13.75)}</span></div>`;
    navs.forEach(([k, sz, l, dx, dy], i) => {
      const cap = 60 + 34 * i;
      h += `<div class="cca-navrow" data-nav="${l}"><i class="cca-navbg" style="position:absolute;left:8px;width:293px;height:32px;top:${cap - 11}px;border-radius:8px;background:${COL.sel};opacity:0"></i>${icc(k, sz, 25.75 + dx, cap + 4.75 + dy)}<div class="cca-nav" style="top:${topAt(cap, 14, 20)}px">${l}</div></div>`;
    });
    h += '<div class="cca-beta">Beta</div>';

    const rows = [];
    let cap = 283.25;
    rows.push(`<div class="cca-shd" style="top:${topAt(cap, 12.5, 18)}px">Pinned${ici('down', 10, '', 1.5)}</div>`);
    let rc = 316,
      ri = 0;
    for (const r of side.pinned || []) {
      const name = clean(r.t);
      rows.push(
        `<div class="cca-srow${r.sel ? ' sel' : ''}" data-ses="${ri++}" data-name="${esc(name)}" style="top:${rc - 11}px">${icc('code', 20, 17.75, 15.75)}<div class="tx" style="left:36px">${esc(name)}${r.sel ? ici('right', 11, '', 1.5) : ''}</div>${r.sel ? icc('dots', 19.5, 276.75, 16, 'rdots') : r.dot ? '<i class="dot"></i>' : ''}</div>`,
      );
      rc += 34;
    }
    let gc = rc - 34 + 53.2;
    for (const g of side.groups || []) {
      rows.push(
        `<div class="cca-shd" style="top:${topAt(gc, 12.5, 18)}px;left:18px">${esc(clean(g.hd))}${ici('down', 10, '', 1.5)}</div>`,
      );
      let c = gc + 33.3;
      for (const r of g.rows) {
        const name = clean(typeof r === 'string' ? r : r.t);
        rows.push(
          `<div class="cca-srow" data-ses="${ri++}" data-name="${esc(name)}" style="top:${c - 11}px"><div class="tx" style="left:10px">${esc(name)}</div>${r.dot ? '<i class="dot"></i>' : ''}</div>`,
        );
        c += 34;
      }
      gc = c - 34 + 52.2;
    }
    h += rows.join('');
    h += `<div class="cca-foot"><div class="cca-av">${side.avatar ? `<img class="av-img" alt="" src="${esc(side.avatar)}">` : esc(String(side.account || 'Y')[0])}</div><div class="cca-ab cca-me" style="left:44px;top:${topAt(1023 - 1005, 14, 20) - 0.5}px;font-size:14px;line-height:20px">${esc(clean(side.account || 'Meng'))}</div>${icc('down', 11, 284.75, 1027.75 - 1005, '', 1.8)}</div>`;
    return h;
  }

  const PRE = 3.2;
  const preOf = (o) => (window.__ccaLegacyZoom ? 0 : o.pre != null ? Math.max(1, +o.pre) : null);

  function mount(el, o = {}) {
    injectCSS();
    if (el._cca) el._cca.root.remove();

    const own = o.w != null || o.h != null || o.scale != null || o.x != null || o.y != null;
    const W = o.w || W0;
    const S = o.scale != null ? o.scale : own ? Math.min(0.94, (STAGE_W - 96) / W, (STAGE_H - 92) / (o.h || H0)) : WIN.w / W;
    const H = o.h || (own ? H0 : Math.round(WIN.h / S));
    const X = o.x != null ? o.x : own ? (STAGE_W - W * S) / 2 : WIN.x,
      Y = o.y != null ? o.y : own ? 16 : WIN.y;
    const side = Object.assign({}, SIDE, o.side || {});
    const root = document.createElement('div');
    root.className = 'cca';
    root.setAttribute('data-ui', '');
    root.innerHTML = `<div class="cca-view"><div class="cca-cam"><div class="cca-pre"><div class="cca-win" data-window style="left:${f2(X)}px;top:${f2(Y)}px;width:${W}px;height:${H}px;transform:scale(${f2(S, 5)});border-radius:${f2(WIN.r / S, 3)}px"><i class="cca-rim" style="--cca-s:${f2(S, 5)}"></i>
      <div class="cca-app" style="width:${W}px;height:${H}px;border-radius:${f2(WIN.r / S, 3)}px">
        <div class="cca-main"><div class="cca-items"><div class="cca-ipre"></div></div><div class="cca-plug"></div>
          <div class="cca-queue" data-deco><div class="q"></div></div>
          <div class="cca-comp"><div class="cca-cchips"></div>${ic('plus', 17.5, 0, 0, 'cplus', 1.6)}<div class="cca-ph"></div><div class="cca-ctext"></div>
            <i class="cca-stop"></i><div class="cca-meter">${'<b></b>'.repeat(7)}</div><i class="cca-micbg"></i>${ic('mic', 18.6, 0, 0, 'cmic', 1.5)}</div>
          <div class="cca-model"><span class="mn"></span><span class="lv"></span><span class="au"></span><svg class="ring" viewBox="0 0 14 14" style="width:14px;height:14px"><circle cx="7" cy="7" r="6" fill="none" stroke="#474747" stroke-width="2"/><circle class="rf" cx="7" cy="7" r="6" fill="none" stroke="#797979" stroke-width="2" stroke-dasharray="0 99" transform="rotate(-90 7 7)"/></svg></div>
          <div class="cca-menu cca-mmenu" data-deco></div><div class="cca-menu cca-pmenu" data-deco></div></div>
        <div class="cca-top"><div class="cca-title"></div><span class="cca-tchev"></span><i class="cca-trbg"></i><span class="cca-tri"></span></div>
        <div class="cca-right"></div>
        <div class="cca-bp"><div class="cca-bp-bar"><div class="cca-bp-tab">${icc('globe', 15, 21, 13.5)}<span class="tt"></span>${icc('x', 12, 192, 13.5, '', 1.6)}</div></div>
          <div class="cca-bp-nav">${icc('back', 17, 22, 22.5)}${icc('fwd', 17, 53.5, 22.5, 'dim')}${icc('reload', 16, 86, 22.5)}<div class="cca-bp-url"></div>${''}</div>
          <div class="cca-bp-page"><img class="pg" alt=""><div class="cca-ann"><i class="n">1</i></div><div class="cca-note" data-deco><span class="tx"></span><span class="sb">${icc('up', 14, 12, 12, '', 2)}</span></div></div></div>
        <div class="cca-side">${sidebarHTML(side)}</div>
        <div class="cca-fly" data-deco><span class="cca-chip">${ici('note', 14)}<span class="t"></span></span></div>
        <svg class="cca-ptr" viewBox="0 0 22 31" aria-hidden="true"><path d="M2 1.5 L2 24.5 L7.6 19.2 L11.5 28.3 L15 26.8 L11.2 17.8 L18.6 17.8 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>
      </div></div></div></div></div>
      <p class="cca-cap" data-probe-skip></p>`;
    el.appendChild(root);
    const q = (s) => root.querySelector(s);
    const C = {
      root,
      o,
      W,
      H,
      S,
      X,
      Y,
      side,
      q,
      own,
      cam: q('.cca-cam'),
      pre: q('.cca-pre'),
      P: preOf(o),
      win: q('.cca-win'),
      app: q('.cca-app'),
      main: q('.cca-main'),
      items: q('.cca-items'),
      ipre: q('.cca-ipre'),
      plug: q('.cca-plug'),
      comp: q('.cca-comp'),
      model: q('.cca-model'),
      mmenu: q('.cca-mmenu'),
      pmenu: q('.cca-pmenu'),
      queue: q('.cca-queue'),
      top: q('.cca-top'),
      right: q('.cca-right'),
      bp: q('.cca-bp'),
      side: q('.cca-side'),
      ptr: q('.cca-ptr'),
      cap: q('.cca-cap'),
      fly: q('.cca-fly'),
      itemCache: [],
      rrows: new Map(),
      skillEls: null,
      last: {},
    };

    q('.cca-tri').innerHTML =
      `${icc('share', 17, W - 86.25 - 310, 21.9)}${icc('list', 15.6, W - 54.25 - 310, 21.75)}${icc('sideR', 18, W - 22.25 - 310, 22.25)}`;
    st(q('.cca-trbg'), 'left', W - 68 - 310 + 'px');
    q('.cca-tchev').innerHTML = ic('down', 10, 0, 0, '', 1.9);
    el._cca = C;
    C.legacy = C.P === 0;
    if (C.legacy) root.classList.add('cca-legacy');

    C.band = own ? { top: Math.min(STAGE_H, Y + H * S), bottom: STAGE_H } : { top: STAGE_H, bottom: STAGE_H };
    st(C.cap, 'left', '144px');
    st(C.cap, 'top', f2(C.band.top + (STAGE_H - C.band.top - 44.4) / 2) + 'px');
    return C;
  }

  function draw(el, s = {}) {
    const C = el._cca;
    if (!C) throw new Error('CCApp.draw: mount the window first (CCApp.mount(el, opts))');
    const ps = [];
    const t = num(s.t, 0);
    C.t = t;
    const active = num(s.active != null ? s.active : C.o.active, 1) > 0.5;
    drawChrome(C, s, active);
    const L = layout(C, s);
    C._annChip = annChipOf(s, L);
    L.cb = composerBox(C, s, L);
    drawItems(C, s, L, ps);
    drawComposer(C, s, L, ps);
    drawMenus(C, s, L);
    drawRight(C, s, L);
    drawBrowser(C, s, L, ps);
    drawPlugins(C, s, L);
    drawPointer(C, s, L);
    drawZoom(C, s);
    ps.push(drawCaption(C, s));
    return Promise.all(ps.filter(Boolean));
  }

  function drawChrome(C, s, active) {
    const P = active ? COL.on : COL.off,
      app = C.app;
    if (C.last.active !== active) {
      C.last.active = active;
      app.style.setProperty('--cca-side-ink', P.sideInk);
      app.style.setProperty('--cca-side-hd', P.sideHd);
      app.style.setProperty('--cca-sel-ink', P.selInk);
      const lc = active ? ['#ff5f57', '#febc2e', '#28c840'] : ['#4a4a49', '#4a4a49', '#4a4a49'],
        lr = active ? ['#e2463f', '#e1a116', '#1aab29'] : ['#555554', '#555554', '#555554'];
      C.side.querySelectorAll('.cca-lt').forEach((e, i) => {
        e.style.background = lc[i];
        e.style.boxShadow = `inset 0 0 0 .5px ${lr[i]}`;
      });
      C.side.querySelectorAll('.cca-tbi').forEach((e) => {
        e.style.color = e.classList.contains('dim') ? P.tbDim : P.tb;
      });
      C.q('.sg0').style.color = P.seg;
      C.q('.sg1').style.color = P.segOn;
      C.q('.cca-title').style.color = P.title;
      C.q('.cca-tchev').style.color = P.title;
      C.q('.cca-tri').style.color = P.tr;
      C.side.querySelectorAll('.cca-ic').forEach((e) => {
        if (!e.closest('.cca-tbi') && !e.closest('.cca-seg')) e.style.color = P.sideInk;
      });
      C.q('.cca-me').style.color = P.foot;
    }

    const view = s.view || 'chat',
      vk = view === 'plugins' ? io(num(s.viewK, 1)) : 1 - io(num(s.viewK, 0) * (s.view === 'chat' ? 1 : 0));
    const navSel = s.nav || (view === 'plugins' ? 'Plugins' : null),
      nk = navSel ? (view === 'plugins' ? vk : 1) : 0;
    C.side.querySelectorAll('.cca-navrow').forEach((r) => {
      const on = r.dataset.nav === navSel;
      fade(r.querySelector('.cca-navbg'), on ? nk : 0);
    });
    const selName = s.session != null ? s.session : null;
    C.side.querySelectorAll('.cca-srow').forEach((r) => {
      const isSel =
        selName == null
          ? r.classList.contains('sel')
          : typeof selName === 'number'
            ? +r.dataset.ses === selName
            : r.dataset.name === selName;
      st(r, 'background', isSel ? `rgba(70,70,69,${f2(1 - nk, 3)})` : 'transparent');
    });

    const title = clean(
      s.title != null
        ? s.title
        : view === 'plugins' && vk > 0.5
          ? 'Plugins'
          : (C.side.querySelector('.cca-srow.sel') || {}).dataset?.name || '',
    );
    const te = C.q('.cca-title');
    if (te._t !== title) {
      txt(te, title);
      te.style.top = topAt(17, 14, 20) + 'px';
      C._tw = null;
    }
    if (!C._tw) C._tw = te.offsetWidth || null;
    const ch = C.q('.cca-tchev');
    st(ch, 'position', 'absolute');
    st(ch, 'left', f2(21 + (C._tw || 0) + 15) + 'px');
    st(ch, 'top', '17px');
    st(ch, 'width', '10px');
    st(ch, 'height', '10px');
    const tsw = C.q('.cca-title');
    st(tsw, 'opacity', view === 'plugins' && s.viewK != null ? String(f2(Math.abs(vk - 0.5) * 2, 3)) : '1');
  }

  function layout(C, s) {
    const W = C.W,
      H = C.H;
    const b = s.browser || null,
      bk = b ? io(num(b.k, 1)) : 0;
    const R = s.right || {},
      rk0 = num(R.k, 1) * (1 - ((s.view || 'chat') === 'plugins' ? io(num(s.viewK, 1)) : 0));
    const PANE_L = num(b && b.left, 733);
    const mainR = lerp(lerp(W, W - 320, rk0), PANE_L, bk);
    const mainL = 310,
      mainW = mainR - mainL;

    const TH = s.thread || null;
    const colW = TH && TH.w > 0 ? TH.w : Math.min(736, mainW - 72),
      colL = mainL + (mainW - colW) / 2;
    const compW = TH && TH.cw > 0 ? TH.cw : Math.min(768, mainW - 66),
      compL = mainL + (mainW - compW) / 2;
    return {
      W,
      H,
      bk,
      rk: rk0 * (1 - bk),
      mainL,
      mainR,
      mainW,
      colW,
      colL,
      compW,
      compL,
      paneL: lerp(W, PANE_L, bk),
      compBottom: H - 40,
    };
  }

  const KIND = (it) =>
    it.user != null
      ? 'user'
      : it.text != null
        ? 'text'
        : it.tool != null
          ? 'tool'
          : it.plan
            ? 'plan'
            : it.media
              ? 'media'
              : it.files
                ? 'files'
                : 'gap';
  function planIcon(sv) {
    if (sv === 'done')
      return `<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="7" fill="${COL.dim}"/><path d="M4.1 7.2 6.1 9.1 9.9 5.2" fill="none" stroke="${COL.bg}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    if (sv === 'doing')
      return `<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="6.25" fill="none" stroke="${COL.ink}" stroke-width="1.5"/><circle cx="4.5" cy="7" r=".95" fill="${COL.ink}"/><circle cx="7" cy="7" r=".95" fill="${COL.ink}"/><circle cx="9.5" cy="7" r=".95" fill="${COL.ink}"/></svg>`;
    return `<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="6.25" fill="none" stroke="${COL.dim}" stroke-width="1.5" stroke-dasharray="2.6 2.3" transform="rotate(-80 7 7)"/></svg>`;
  }
  function itemHTML(it, colW) {
    const k = KIND(it);
    if (k === 'user') {
      const ims = (it.images || []).map((m, i) => `<div class="cca-att" data-mi="${i}"><img alt=""></div>`).join('');
      return `<div class="cca-it cca-u" data-kind="user">${ims}<div class="cca-ub">${esc(it.user)}</div></div>`;
    }
    if (k === 'text') {
      let h = String(it.text);
      if (it.stream) h = h.replace(/(<[^>]+>)|([^<\s]+)/g, (m, tag, w) => (tag ? tag : `<span class="w">${w}</span>`));
      return `<div class="cca-it cca-tx" data-kind="text">${h}</div>`;
    }
    if (k === 'tool') {
      return `<div class="cca-it" data-kind="tool"><div class="cca-tl${it.done ? ' done' : ''}"><i class="cca-dots"><b></b><b></b><b></b><b></b></i><span class="d">${esc(it.tool)}</span>${it.dur ? `<span class="du">${esc(it.dur)}</span>` : ''}<span class="cv">${ici('right', 10, '', 1.8)}</span></div>${it.detail != null ? `<div class="cca-det"><pre>${esc(it.detail)}</pre></div>` : ''}</div>`;
    }
    if (k === 'plan') {
      const P = it.plan;
      return `<div class="cca-it cca-plan" data-kind="plan"><div class="hd">${esc(P.title || 'Plan')}</div>${(P.rows || []).map((r, i) => `<div class="r ${r.s || 'todo'}" data-pr="${i}"><span class="pi"><span class="a">${planIcon(r.s || 'todo')}</span>${r.from ? `<span class="b">${planIcon(r.from)}</span>` : ''}</span>${esc(r.t)}</div>`).join('')}</div>`;
    }
    if (k === 'media') {
      const n = it.media.length,
        cols = it.cols || Math.min(3, n),
        w = n === 1 ? Math.min(it.w || 480, colW) : (colW - 4.5 - (cols - 1) * 8) / cols,
        h = w * (it.ratio || 9 / 16);
      return `<div class="cca-it cca-md" data-kind="media" style="padding-left:${n === 1 ? 4.5 : 4.5}px">${it.media.map((m, i) => `<div class="cca-mc" data-mi="${i}" style="width:${f2(w)}px;height:${f2(h)}px"><img alt=""></div>`).join('')}</div>`;
    }
    if (k === 'files')
      return `<div class="cca-it cca-files" data-kind="files">${it.files
        .map((f) => {
          const n = typeof f === 'string' ? f : f.name;
          return `<span class="cca-chip">${ici(mediaKind(n), 14)}${esc(n)}</span>`;
        })
        .join('')}</div>`;
    return `<div class="cca-it" data-kind="gap" style="height:${num(it.h, 0)}px"></div>`;
  }
  const sigOf = (it) =>
    JSON.stringify(it, (k, v) =>
      k === 'p' || k === 'open' || k === 'k' || (k === 's' && typeof v === 'number') ? undefined : v,
    );
  function gapBefore(prev, cur) {
    if (!prev) return 0;

    if (cur === 'user') return 56.5;
    if (prev === 'user') return cur === 'tool' ? 31 : 39.25;
    if (cur === 'tool' && prev === 'tool') return 0;
    if (cur === 'tool') return 15.25;
    if (prev === 'tool') return 8;
    return 14.25;
  }
  function drawItems(C, s, L, ps) {
    const items = s.items || [];
    const cache = C.itemCache,
      host = C.items,
      viewOn = (s.view || 'chat') !== 'plugins' || num(s.viewK, 1) < 1;
    st(C.main, 'left', L.mainL + 'px');
    st(C.main, 'width', f2(L.mainW) + 'px');

    for (let i = 0; i < Math.max(items.length, cache.length); i++) {
      const it = items[i],
        c = cache[i];
      if (!it) {
        if (c) {
          c.el.remove();
          if (c.el._mvBox) c.el._mvBox.remove();
          cache[i] = null;
        }
        continue;
      }
      const sig = sigOf(it);
      if (!c || c.sig !== sig) {
        if (c) {
          c.el.remove();
          if (c.el._mvBox) c.el._mvBox.remove();
        }
        const d = document.createElement('div');
        d.innerHTML = itemHTML(it, L.colW);
        const e = d.firstElementChild;
        (C.ipre || host).appendChild(e);
        cache[i] = { sig, el: e, kind: KIND(it), h: {}, words: it.stream ? [...e.querySelectorAll('.w')] : null };
      }
    }
    cache.length = items.length;
    let y = 74,
      prev = null;
    const pos = [];
    const colKey = Math.round(L.colW);
    for (let i = 0; i < items.length; i++) {
      const it = items[i],
        c = cache[i],
        p = clamp(num(it.p, 1));
      const kind = c.kind;
      const x = kind === 'user' ? L.colL : L.colL,
        w = L.colW;
      st(c.el, 'left', f2(x - L.mainL) + 'px');
      st(c.el, 'width', f2(w) + 'px');
      const det = c.el.querySelector('.cca-det');
      if (c.h[colKey] == null) {
        if (det) {
          st(det, 'height', '');
          st(det, 'marginTop', '0px');
        }
        const hh = c.el.offsetHeight;
        if (hh || !c.el.textContent.trim()) c.h[colKey] = hh;
        if (det) c.detH = det.offsetHeight;
      }
      let h = c.h[colKey] || 0;
      if (det) {
        const ok = io(num(it.open, 0));
        const dh = (c.detH || 0) * ok;
        h = 38 + (dh > 0.5 ? dh + 4 * ok : 0);
        st(det, 'height', f2((c.detH || 0) * ok) + 'px');
        st(det, 'marginTop', f2(4 * ok) + 'px');
        st(det, 'opacity', String(f2(ok, 3)));
      }
      if (p <= 0) {
        vis(c.el, false);
        pos.push(null);
        continue;
      }
      vis(c.el, true);
      const lk = io(clamp(p / 0.4));
      y += gapBefore(prev, kind) * lk;
      prev = kind;
      pos.push({ y, h, lk });
      y += h * lk;

      const r = out(clamp((p - 0.12) / 0.6));
      st(c.el, 'opacity', String(f2(c.words ? Math.min(1, p * 6) : r, 3)));
      c._dy = (1 - r) * (kind === 'user' ? 12 : 8);
      if (c.words) {
        const n = c.words.length * clamp(p);
        c.words.forEach((w, j) => st(w, 'opacity', String(f2(clamp(n - j), 2))));
      }

      if (kind === 'user' && it.images)
        it.images.forEach((m, j) => ps.push(setMedia(c.el.querySelector(`.cca-att[data-mi="${j}"] img`), m)));
      if (kind === 'media') {
        const n = it.media.length,
          cols = it.cols || Math.min(3, n),
          cw = n === 1 ? Math.min(it.w || 480, L.colW - 4.5) : (L.colW - 4.5 - (cols - 1) * 8) / cols,
          chh = cw * (it.ratio || 9 / 16);
        it.media.forEach((m, j) => {
          const card = c.el.querySelector(`.cca-mc[data-mi="${j}"]`);
          st(card, 'width', f2(cw) + 'px');
          st(card, 'height', f2(chh) + 'px');
          ps.push(setMedia(card.querySelector('img'), m));
        });

        const SR = window.L && window.L.scanReveal;
        if (SR && (it.scan || it.pick || c._srv)) {
          c._srv = true;
          const sc = it.scan || {},
            pk = it.pick || null;
          it.media.forEach((m, j) => {
            const card = c.el.querySelector(`.cca-mc[data-mi="${j}"]`);
            const a = sc.at == null ? null : Array.isArray(sc.at) ? sc.at[j] : sc.at + j * num(sc.gap, 0.15);
            ps.push(
              SR(card, C.t, {
                at: a,
                dur: sc.dur,
                gen: sc.gen,
                pick: pk && pk.i === j ? pk.at : null,
                dim: pk && pk.i !== j && pk.dim !== false ? pk.at : null,
                seed: i * 7 + j + 1,
                r: 7,
              }),
            );
          });
        }
      }

      if (kind === 'tool') {
        const ds = c.el.querySelectorAll('.cca-dots b');
        ds.forEach((d, j) =>
          st(
            d,
            'opacity',
            it.done ? '1' : String(f2(0.38 + 0.62 * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * (C.t * 1.15 - j / 4)), 2), 3)),
          ),
        );
      }
      if (kind === 'plan')
        c.el.querySelectorAll('.r').forEach((re, j) => {
          const row = (it.plan.rows || [])[j];
          if (!row) return;
          const b = re.querySelector('.pi .b'),
            a = re.querySelector('.pi .a');
          if (b) {
            const k = io(num(row.k, 1));
            st(a, 'opacity', String(f2(k, 3)));
            st(b, 'opacity', String(f2(1 - k, 3)));
          }
          st(re, 'color', row.s === 'doing' ? COL.ink : COL.dim);
        });
    }

    const viewBottom = L.cb.viewTop - 43;
    let S = Math.max(0, y - viewBottom);
    const sc = s.scroll || {};
    if (sc.pin != null && pos[sc.pin]) {
      const pk = io(num(sc.k, 1));
      const pp = pos[sc.pin];
      const target = clamp(pp.y + pp.h / 2 - (45 + viewBottom) / 2, 0, Math.max(S, 0));
      S = lerp(S, target, pk);
    }
    if (sc.by != null) S = Math.max(0, S - num(sc.by, 0));
    C._scroll = S;
    C._pos = pos;

    const P2 = C.legacy ? 1 : C.P2 || (C.P ? (C.P2 = Math.max(1, C.P * C.S)) : 1);

    const S0 = S;
    st(C.items, 'transform', '');
    st(C.ipre, 'transform', '');

    const LB = false;
    for (let i = 0; i < items.length; i++) {
      const c = cache[i],
        pp = pos[i];
      if (!pp) continue;
      const yy = pp.y - S0 + (c._dy || 0);
      if (LB) window.L.lens.box(c.el, [f2(L.colL - L.mainL, 4), yy], 1, P2);
      else st(c.el, 'transform', `translateY(${f2(yy, 4)}px)`);

      if (pp.y - S + (c._dy || 0) < 43 || pp.y - S + (c._dy || 0) + pp.h * pp.lk > L.cb.top + 2)
        st(c.el, 'opacity', String(f2(Math.min(parseFloat(c.el.style.opacity) || 1, 0.94), 3)));
    }
    fade(host, (viewOn ? 1 - (s.view === 'plugins' ? io(num(s.viewK, 1)) : 0) : 0) * clamp(num((s.thread || {}).k, 1)));
  }

  function measureLines(C, text, width) {
    const key = width + '|' + text;
    if (C._ml && C._ml.key === key) return C._ml;
    let m = C._meas;
    if (!m) {
      m = C._meas = document.createElement('div');
      m.className = 'cca-ctext';
      Object.assign(m.style, { visibility: 'hidden', left: '-9999px', top: '0', right: 'auto' });
      C.app.appendChild(m);
    }
    m.style.width = width + 'px';
    m.textContent = text || ' ';
    const node = m.firstChild,
      lines = new Int16Array(text.length + 1);
    const range = document.createRange();
    let top0 = null,
      li = 0,
      lastTop = null;
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rs = range.getClientRects();
      const r = rs[rs.length - 1] || range.getBoundingClientRect();
      if (text[i] === '\n') {
        lines[i] = li;
        li++;
        lastTop = null;
        continue;
      }
      if (r && r.height) {
        if (top0 == null) top0 = r.top;
        if (lastTop != null && r.top > lastTop + 4) li++;
        lastTop = r.top;
      }
      lines[i] = li;
    }
    lines[text.length] = li;
    const firsts = [];
    for (let i = 0; i <= text.length; i++) if (firsts[lines[i]] == null) firsts[lines[i]] = i;
    return (C._ml = { key, lines, firsts });
  }

  function composerBox(C, s, L) {
    const cp = s.composer || {};
    const running = io(num(cp.running, 0)),
      dict = io(num(cp.dictate != null ? cp.dictate : cp.mode === 'dictating' ? 1 : 0, 0));
    const textW = L.compW - 44 - 84;

    const full = String(cp.text || '');
    let shown = '',
      interim = '';
    const typed = clamp(num(cp.typed, full ? 1 : 0));
    if (cp.mode === 'dictating' && full) {
      const words = full.split(' '),
        n = typed * words.length,
        whole = Math.min(words.length, Math.floor(n + 1e-6));
      shown = words.slice(0, whole).join(' ');
      if (whole < words.length && n - whole > 0.2) {
        interim = words[whole];
        if (shown) shown += ' ';
      }
    } else shown = full.slice(0, Math.round(typed * full.length));

    let calmAt = null,
      calmH = 0;
    const TX = window.L && window.L.typeFx && window.L.typeFx.text;
    if (TX && cp.mode === 'typing' && cp.from != null && cp.cps && cp.cps <= 60 && full) {
      const c = TX(full, C.t, (i) => cp.from + (i + 0.5) / cp.cps);
      shown = c.s;
      calmAt = c.at;
      calmH = c.h;
    }

    const chips = (cp.chips || []).concat(C._annChip ? [C._annChip] : []);
    const chipK = chips.length ? Math.max(...chips.map((c) => io(num(c.p, 1)))) : 0;
    const chipH = 40 * chipK;

    let lines = 1,
      grow = 0;
    if (shown) {
      const ml = measureLines(C, full, textW),
        n = shown.length,
        li = ml.lines[Math.max(0, n - 1)] || 0,
        first = ml.firsts[li] || 0;

      const N = Math.max(4, cp.cps ? cp.cps * 0.22 : 30);
      lines = li + 1;
      grow = li > 0 ? io(clamp((n - first) / N)) : 1;
    }
    const maxL = Math.max(1, num(cp.maxLines, 8)),
      ln = Math.min(maxL, lines),
      extra = Math.max(0, ln - 1 - (lines <= maxL ? 1 - grow : 0)) * 22 * io(clamp(num(cp.textK, 1)));
    const H = 44 + Math.max(0, extra) + chipH;
    const top = L.compBottom - H;
    const qk = cp.queued ? io(num(cp.queued.p, 1)) : 0;
    return {
      cp,
      running,
      dict,
      textW,
      full,
      shown,
      interim,
      typed,
      chips,
      chipK,
      chipH,
      lines,
      grow,
      maxL,
      H,
      top,
      qk,
      viewTop: top - 48 * qk,
      calmAt,
      calmH,
    };
  }
  function drawComposer(C, s, L, ps) {
    const { cp, running, dict, full, shown, interim, typed, chips, chipK, chipH, lines, grow, maxL, H, top, qk } = L.cb,
      comp = C.comp;
    C._compTop = top;
    st(comp, 'left', f2(L.compL - L.mainL) + 'px');
    st(comp, 'width', f2(L.compW) + 'px');
    st(comp, 'top', f2(top) + 'px');
    st(comp, 'height', f2(H) + 'px');
    const bottomRow = H - 22;
    const plus = comp.querySelector('.cplus');
    st(plus, 'left', f2(21.75 - 8.75) + 'px');
    st(plus, 'top', f2(bottomRow - 0.25 - 8.75) + 'px');
    st(plus, 'color', '#f0f0f0');

    const cc = comp.querySelector('.cca-cchips');
    const chipSig = chips.map((c) => c.label + '|' + (c.thumb || '')).join('§');
    if (cc._sig !== chipSig) {
      cc._sig = chipSig;
      cc.innerHTML = chips
        .map(
          (c) =>
            `<span class="cca-chip">${c.thumb ? `<i class="th" style="background-image:url('${esc(c.thumb)}')"></i>` : ici(c.kind === 'file' ? 'file' : c.kind === 'image' ? 'image' : 'note', 14)}<span>${esc(c.label)}</span></span>`,
        )
        .join('');
    }
    [...cc.children].forEach((e, i) => {
      const k = io(num(chips[i].p, 1));
      st(e, 'opacity', String(f2(k, 3)));
      st(e, 'transform', `translateY(${f2((1 - k) * 8)}px) scale(${f2(0.94 + 0.06 * k, 4)})`);
    });
    st(cc, 'top', '10px');
    fade(cc, chipK);

    const ph = comp.querySelector('.cca-ph'),
      tx = comp.querySelector('.cca-ctext');
    const placeholder = cp.placeholder != null ? cp.placeholder : running > 0.5 ? '⌘⏎ to queue' : 'Type / for commands';

    const tk = clamp(num(cp.textK, 1));
    txt(ph, placeholder);
    st(ph, 'opacity', String(f2(shown || interim ? 1 - tk : 1, 3)));
    st(ph, 'top', f2(chipH + 11) + 'px');
    const shift = lines > maxL ? (lines - maxL - (1 - grow)) * 22 : 0;
    st(tx, 'opacity', String(f2(clamp(num(cp.textK, 1)), 3)));
    st(tx, 'top', f2(chipH + 11 - shift) + 'px');
    st(tx, 'clipPath', shift > 0 ? `inset(${f2(shift)}px 0 0 0)` : '');

    const caretOn = cp.mode === 'typing' || cp.mode === 'dictating' || cp.caret === true;
    const blink = !caretOn ? 0 : cp.mode === 'typing' && typed > 0 && typed < 1 ? 1 : (C.t * 1.9) % 1 < 0.6 ? 1 : 0;

    let body = esc(shown);
    const TFX = window.L && window.L.typeFx;
    if (TFX && L.cb.calmAt && shown) body = TFX.field(shown, C.t, L.cb.calmAt, { full, h: L.cb.calmH });
    else if (TFX && (cp.mode === 'typing' || (cp.from != null && cp.mode !== 'dictating')) && shown) {
      const cps = cp.cps || 28,
        nx = cp.from != null ? (C.t - cp.from) * cps : typed < 1 ? typed * full.length : null;
      if (nx != null) body = TFX.field(shown, C.t, (i) => C.t - (nx - i - 0.5) / cps, { full });
    }
    const sig = body + '|' + interim + '|' + blink;
    if (tx._sig !== sig) {
      tx._sig = sig;
      tx.innerHTML =
        shown || interim
          ? `${body}${interim ? `<span class="ip">${esc(interim)}</span>` : ''}<i class="cca-caret" style="opacity:${blink}"></i>`
          : blink
            ? '<i class="cca-caret"></i>'
            : '';
    }

    const stop = comp.querySelector('.cca-stop');
    st(stop, 'left', f2(L.compW - 64) + 'px');
    st(stop, 'top', f2(bottomRow - 6) + 'px');
    fade(stop, running);
    const mic = comp.querySelector('.cmic'),
      mbg = comp.querySelector('.cca-micbg');
    st(mic, 'left', f2(L.compW - 21.5 - 9.3) + 'px');
    st(mic, 'top', f2(bottomRow + 0.5 - 9.3) + 'px');
    st(mbg, 'left', f2(L.compW - 22.25 - 15) + 'px');
    st(mbg, 'top', f2(bottomRow - 0.25 - 15) + 'px');
    fade(mbg, dict);
    st(mbg, 'transform', `scale(${f2(0.7 + 0.3 * dict, 3)})`);
    st(mic, 'color', dict > 0.5 ? COL.bg : '#f0f0f0');
    const meter = comp.querySelector('.cca-meter');
    st(meter, 'left', f2(L.compW - 22.25 - 15 - 12 - 40 - running * 26) + 'px');
    st(meter, 'top', f2(bottomRow - 9) + 'px');
    fade(meter, dict);
    const lev = clamp(num(cp.level, 0.6));
    meter.querySelectorAll('b').forEach((b, i) => {
      const w = 0.5 + 0.5 * Math.sin(C.t * (7.3 + i * 1.7) + i * 1.9) * Math.sin(C.t * 3.1 + i);
      st(
        b,
        'height',
        f2(3 + 15 * lev * clamp(0.25 + 0.75 * Math.abs(w)) * (0.6 + 0.4 * Math.sin((Math.PI * (i + 0.5)) / 7))) + 'px',
      );
    });

    const qd = cp.queued,
      qe = C.queue;
    if (qd) htm(qe.querySelector('.q'), `<em>Queued</em>${esc(qd.text)}`);
    st(qe, 'left', f2(L.compL - L.mainL) + 'px');
    st(qe, 'width', f2(L.compW) + 'px');
    st(qe, 'top', f2(top - 48 + (1 - qk) * 10) + 'px');
    fade(qe, qk);

    const md = Object.assign({ name: 'Fable 5.2', level: 'Medium', auto: 'Auto', ctx: 0.47 }, s.model || {});
    const ml = C.model;
    txt(ml.querySelector('.mn'), md.name);
    txt(ml.querySelector('.lv'), md.level);
    txt(ml.querySelector('.au'), md.auto);
    const ctx = clamp(num(md.ctx, 0.47)),
      circ = 2 * Math.PI * 6;
    ml.querySelector('.rf').setAttribute('stroke-dasharray', `${f2(circ * ctx, 2)} 99`);
    if (!ml._w || ml._sig !== md.name + md.level + md.auto) {
      ml._sig = md.name + md.level + md.auto;
      ml._w = ml.offsetWidth;
    }
    st(ml, 'left', f2(L.compL + L.compW - 15.5 - ml._w - L.mainL) + 'px');
    st(ml, 'top', topAt(L.H - 15.5 - CAP * 13.2, 13.2, 18) + 'px');
    st(C.model, 'height', '18px');
  }

  function drawMenus(C, s, L) {
    const m = s.menu || null,
      mk = m ? io(num(m.open, 1)) : 0,
      mm = C.mmenu;
    if (m) {
      const sel = m.model || (s.model && s.model.name) || 'Fable 5.2',
        lv = m.level || (s.model && s.model.level) || 'Medium';
      const sig = sel + '|' + lv;
      if (mm._sig !== sig) {
        mm._sig = sig;
        mm.innerHTML = `<i class="hl"></i>${MODELS.map((n) => `<div class="mr" data-m="${n}">${n}${n === sel ? icc('check', 14, 0, 0, 'ck', 1.8).replace('class="cca-ic ck"', 'class="cca-ic ck" ') : ''}</div>`).join('')}<div class="md"></div><div class="mh">Thinking</div>${LEVELS.map((n) => `<div class="mr" data-l="${n}">${n}${n === lv ? icc('check', 14, 0, 0, 'ck', 1.8) : ''}</div>`).join('')}`;
        mm.querySelectorAll('.ck').forEach((e) => {
          e.style.left = 'auto';
          e.style.right = '10px';
          e.style.top = '9px';
        });
        mm._h = null;
      }
      st(mm, 'width', '232px');
      if (!mm._h) mm._h = mm.offsetHeight;
      const right = L.compL + L.compW - L.mainL,
        bottom = C._compTop - 8;
      st(mm, 'left', f2(right - 232) + 'px');
      st(mm, 'top', f2(bottom - mm._h) + 'px');

      const rows = [...mm.querySelectorAll('.mr')],
        hv = m.hover;
      const hl = mm.querySelector('.hl');
      if (hv != null && rows.length) {
        const i0 = Math.floor(clamp(hv, 0, rows.length - 1)),
          i1 = Math.min(rows.length - 1, i0 + 1),
          fr = io(hv - i0);
        st(hl, 'top', f2(lerp(rows[i0].offsetTop, rows[i1].offsetTop, fr)) + 'px');
        fade(hl, 1);
      } else fade(hl, 0);
    }
    fade(mm, mk);
    if (!moveEl(C, mm, 0, (1 - mk) * 8, 0.97 + 0.03 * mk, [1, 1]))
      st(mm, 'transform', `translateY(${f2((1 - mk) * 8)}px) scale(${f2(0.97 + 0.03 * mk, 4)})`);

    const pk = io(num(s.plus, 0)),
      pm = C.pmenu;
    if (pk > 0 && !pm._b) {
      pm._b = 1;
      pm.innerHTML = `<div class="mr">${ici('clip', 15)}Add files or photos</div>`;
      st(pm, 'width', '216px');
      st(pm, 'transformOrigin', '0 100%');
    }
    if (pm._b) {
      st(pm, 'left', f2(L.compL - L.mainL) + 'px');
      st(pm, 'top', f2(C._compTop - 8 - 44) + 'px');
    }
    fade(pm, pk);
    if (!moveEl(C, pm, 0, (1 - pk) * 8, 0.97 + 0.03 * pk, [0, 1]))
      st(pm, 'transform', `translateY(${f2((1 - pk) * 8)}px) scale(${f2(0.97 + 0.03 * pk, 4)})`);
  }

  function rightRows(R) {
    const env = Object.assign(
      {
        name: APP.project || 'my-project',
        folder: APP.project || 'my-project',
        path: '~/Projects',
        branch: 'main',
        remote: true,
      },
      R.env || {},
    );
    const rows = [];
    const add = (id, h, html, k = 1) => rows.push({ id, h, html, k });
    add('hd-env', 32, `<span class="h">Environment</span>`);
    add(
      'env-0',
      32,
      `${icc('laptop', 17, 26.25, 16.75)}<span class="l">${esc(env.name)}</span>${icc('gear', 13, 295.75, 16.25, 'gear')}`,
    );
    add(
      'env-1',
      32,
      `${icc('folder', 17.5, 26.25, 16.25)}<span class="l">${esc(env.folder)}${env.path ? ` <em>· ${esc(env.path)}</em>` : ''}</span>`,
    );
    add('env-2', 32, `${icc('branch', 16.5, 26.25, 15.5)}<span class="l">${esc(env.branch)}</span>`);
    if (env.remote !== null)
      add(
        'env-3',
        32,
        `${icc('monitor', 17.5, 26.25, 15.25)}<span class="l">Remote Control</span><span class="cca-tog"${env.remote ? '' : ' style="background:#3a3a3a"'}><i${env.remote ? '' : ' style="right:auto;left:2px"'}></i></span>`,
      );
    add('dv-1', 16, '<i class="ln"></i>');
    const ctx = clamp(num(R.context, 0.47));
    add(
      'hd-ctx',
      32,
      `<span class="h">Context<span style="display:block;margin:1.5px 0 0 7px">${ici('right', 11.5, '', 1.5)}</span></span><span class="v">${Math.round(ctx * 100)}%<span class="cca-bar"><i style="width:${f2(20 * ctx)}px"></i></span></span>`,
    );
    add('dv-2', 16, '<i class="ln"></i>');
    const cn = R.connectors || {},
      cok = io(num(cn.open, 0));
    add(
      'hd-conn',
      32,
      `<span class="h">Connectors<span class="cv" style="display:block;margin:1.5px 0 0 7px;width:11.5px;height:11.5px;transform:rotate(${f2(90 * cok)}deg)">${ici('right', 11.5, '', 1.5)}</span></span>${cn.value ? `<span class="v">${esc(cn.value)}</span>` : ''}`,
    );
    (cn.list || []).forEach((c, i) =>
      add(
        'conn-' + i,
        32,
        `${icc('plug', 15, 26.5, 16)}<span class="l">${esc(clean(c.name))}</span><span class="v">${esc(c.status || 'Connected')}</span>`,
        cok,
      ),
    );
    add('dv-3', 16, '<i class="ln"></i>');
    const outs = R.outputs || [];
    const ok = outs.length ? Math.max(...outs.map((o) => num(o.p, 1))) : 0;
    if (outs.length || R.outputsAlways) {
      const sk = Math.min(1, ok * 3);
      add('hd-out', 32, `<span class="h">Outputs</span>`, sk);
      outs.forEach((o, i) =>
        add(
          'out-' + i,
          32,
          `${icc(mediaKind(o.name) === 'image' ? 'image' : 'file', 17, 26.25, 15.25)}<span class="l">${esc(clean(o.name))}</span>`,
          num(o.p, 1),
        ),
      );
      if (R.moreOutputs) add('more-out', 32, `<span class="m">Show more</span>`, sk);
      add('dv-4', 16, '<i class="ln"></i>', sk);
    }
    if (R.changes !== false) {
      add('hd-chg', 32, `<span class="h">Changes</span>`);
      add(
        'chg-0',
        32,
        `${icc('diff', 17, 26.25, 15.25)}<span class="cca-pr"><span>Create PR</span><i></i>${icc('down', 11, 89.5, 12, '', 1.5)}</span>`,
      );
      add('dv-5', 16, '<i class="ln"></i>');
    }
    const tasks = R.tasks || [],
      fin = R.finished || 0;
    if (tasks.length || fin) {
      const tk = Math.min(1, Math.max(fin ? 1 : 0, ...tasks.map((o) => num(o.p, 1))) * 3);
      add('hd-task', 32, `<span class="h">Background tasks</span>`, tk);
      tasks.forEach((o, i) =>
        add(
          'task-' + i,
          32,
          `${icc('task', 17, 26.25, 15.25)}<span class="l" style="right:84px">${esc(clean(o.name))}</span><span class="tm">${esc(o.time || '')}</span><i class="sq" style="opacity:${f2(1 - clamp(num(o.done, 0)), 3)}"></i>`,
          num(o.p, 1),
        ),
      );
      if (R.moreTasks) add('more-task', 32, `<span class="m">Show more</span>`, tk);
      if (fin) add('fin', 32, `${icc('task', 17, 26.25, 15.25)}<span class="l">${esc(fin)} finished</span>`, tk);
    }
    return rows;
  }
  function drawRight(C, s, L) {
    const R = s.right || {},
      rp = C.right;
    st(rp, 'left', f2(L.W - 320) + 'px');
    const pk = (s.view || 'chat') === 'plugins' ? io(num(s.viewK, 1)) : 0;
    fade(rp, clamp(L.rk * 1.4 - 0.4 * L.bk) * (1 - pk));
    if (!moveEl(C, rp, L.bk * 40, 0)) st(rp, 'transform', `translateX(${f2(L.bk * 40)}px)`);
    if (L.rk <= 0.001) return;
    const rows = rightRows(R);
    let y = 53.5 - 45;
    const seen = new Set();
    for (const r of rows) {
      let e = C.rrows.get(r.id);
      if (!e) {
        e = document.createElement('div');
        e.className = 'cca-rr';
        e.dataset.r = r.id;
        rp.appendChild(e);
        C.rrows.set(r.id, e);
      }
      if (e._h !== r.html) {
        e._h = r.html;
        e.innerHTML = r.html;
      }
      const k = clamp(r.k),
        lk = io(clamp(k / 0.5)),
        vk = out(clamp((k - 0.2) / 0.8));
      st(e, 'opacity', String(f2(vk, 3)));
      st(e, 'visibility', vk > 0.001 ? 'visible' : 'hidden');
      st(e, 'top', f2(y - (r.h === 16 ? 8 : 0)) + 'px');
      st(e, 'transform', vk < 1 ? `translateY(${f2((1 - vk) * 6)}px)` : '');
      y += r.h * lk;
      seen.add(r.id);
    }
    for (const [id, e] of C.rrows)
      if (!seen.has(id)) {
        e.remove();
        if (e._mvBox) e._mvBox.remove();
        C.rrows.delete(id);
      }
  }

  function drawBrowser(C, s, L, ps) {
    const b = s.browser,
      bp = C.bp;
    if (!b || L.bk <= 0.001) {
      vis(bp, false);
      vis(C.fly, false);
      return;
    }
    vis(bp, true);
    st(bp, 'left', f2(L.paneL) + 'px');
    st(bp, 'width', f2(L.W - L.paneL + 1) + 'px');
    txt(bp.querySelector('.tt'), b.tab || APP.project || 'Preview');
    htm(bp.querySelector('.cca-bp-url'), b.urlHTML || esc(b.url || 'index.html'));

    const page = bp.querySelector('.cca-bp-page'),
      img = page.querySelector('.pg');
    const PW = L.W - PANE_LEFT(L),
      PH = L.H - 90;

    const PP = window.L && window.L.pagePane;
    if (b.page && PP) {
      vis(img, false);

      st(page, 'right', 'auto');
      st(page, 'width', f2(L.W - num(b.left, 733)) + 'px');
      ps.push(PP(page, C.t, { page: b.page, focus: b.focus, scroll: b.scroll, pan: b.pan, loopS: b.s, clip: b.clipMedia }));
    } else {
      if (PP) PP.off(page);
      vis(img, true);
      st(page, 'right', '');
      st(page, 'width', '');
      if (b.media || b.src)
        ps.push(setMedia(img, b.media ? { media: b.media, s: b.s || 0, loop: b.loop, pingpong: b.pingpong } : { src: b.src }));
      st(img, 'transform', `translateY(${f2(-num(b.scroll, 0))}px)`);
      st(img, 'clipPath', b.clip ? `inset(${b.clip.map((v) => f2(v * 100, 3) + '%').join(' ')})` : '');
      if (b.fit === 'height') {
        st(img, 'width', 'auto');
        st(img, 'height', '100%');
        st(img, 'left', '50%');
        st(img, 'marginLeft', '');
        st(img, 'transform', `translateX(-50%) translateY(${f2(-num(b.scroll, 0))}px)`);
      } else {
        st(img, 'width', '100%');
        st(img, 'height', 'auto');
        st(img, 'left', '0');
      }
    }

    const a = clamp(num(b.annotate, 0)),
      ann = page.querySelector('.cca-ann'),
      note = page.querySelector('.cca-note');
    if (a <= 0) {
      fade(ann, 0);
      fade(note, 0);
      vis(C.fly, false);
      C._ptrAuto = null;
      return;
    }
    const rp =
      b.rectPage && b.page && PP
        ? ((m) => ({
            x: m(b.rectPage[0], b.rectPage[1])[0] / PW,
            y: m(b.rectPage[0], b.rectPage[1])[1] / PH,
            w: (b.rectPage[2] * (page._ppG ? page._ppG.k : 1)) / PW,
            h: (b.rectPage[3] * (page._ppG ? page._ppG.k : 1)) / PH,
          }))((x, y) => PP.map(page, x, y))
        : null;
    const r = Object.assign({ x: 0.16, y: 0.2, w: 0.42, h: 0.34 }, rp || b.rect || {});
    const x0 = r.x * PW,
      y0 = r.y * PH,
      x1 = (r.x + r.w) * PW,
      y1 = (r.y + r.h) * PH;
    const drag = io(clamp((a - 0.12) / 0.26));
    const bx = x0,
      by = y0,
      bw = Math.max(0, (x1 - x0) * drag),
      bh = Math.max(0, (y1 - y0) * drag);
    const done = a >= 0.86;
    st(ann, 'left', f2(bx) + 'px');
    st(ann, 'top', f2(by) + 'px');
    st(ann, 'width', f2(bw) + 'px');
    st(ann, 'height', f2(bh) + 'px');
    fade(ann, a < 0.12 ? 0 : Math.min(1, (a - 0.12) * 20));
    fade(ann.querySelector('.n'), io(clamp((a - 0.86) / 0.06)));

    const open = out(clamp((a - 0.4) / 0.08)) * (1 - io(clamp((a - 0.86) / 0.05)));
    const nx = x1 + 14 + 300 < PW - 12 ? x1 + 14 : Math.max(12, x0),
      ny = x1 + 14 + 300 < PW - 12 ? y0 : y1 + 12;
    st(note, 'left', f2(nx) + 'px');
    st(note, 'top', f2(ny) + 'px');
    fade(note, open);
    st(note, 'transform', `translateY(${f2((1 - open) * 6)}px) scale(${f2(0.96 + 0.04 * open, 4)})`);
    const nt = String(b.note || ''),
      tk = clamp((a - 0.5) / 0.3),
      shownN = nt.slice(0, Math.round(tk * nt.length));
    if (note._full !== nt) {
      note._full = nt;
      const tx0 = note.querySelector('.tx');
      tx0._sig = null;
      tx0.textContent = nt || ' ';
      st(note, 'minHeight', '');
      st(note, 'height', '');
      note._nh = Math.max(40, note.offsetHeight);
      st(note, 'height', note._nh + 'px');
    }
    const caret = a > 0.42 && a < 0.86 && (C.t * 1.9) % 1 < 0.6;
    const sigN = shownN + caret;
    const ntx = note.querySelector('.tx');
    if (ntx._sig !== sigN) {
      ntx._sig = sigN;
      ntx.innerHTML = shownN
        ? `${esc(shownN)}${caret ? '<i class="cca-caret"></i>' : ''}`
        : `<span class="ph">Add a comment</span>`;
    }

    const pl = PANE_LEFT(L) + 1,
      pt = 90;
    const start = [pl + PW * 0.72, pt + PH * 0.86];
    let px, py;
    if (a < 0.12) {
      const k = io(a / 0.12);
      px = lerp(start[0], pl + x0, k);
      py = lerp(start[1], pt + y0, k);
    } else if (a < 0.4) {
      px = pl + x0 + (x1 - x0) * drag;
      py = pt + y0 + (y1 - y0) * drag;
    } else if (a < 0.5) {
      const k = io((a - 0.4) / 0.1);
      px = lerp(pl + x1, pl + nx + 150, k);
      py = lerp(pt + y1, pt + ny + 26, k);
    } else if (a < 0.8) {
      px = pl + nx + 150;
      py = pt + ny + 26;
    } else {
      const k = io(clamp((a - 0.8) / 0.05));
      px = lerp(pl + nx + 150, pl + nx + 300 - 20, k);
      py = lerp(pt + ny + 26, pt + ny + note.offsetHeight - 20, k);
    }
    C._ptrAuto = {
      x: px,
      y: py,
      k: 1 - io(clamp((a - 0.9) / 0.08)),
      down: (a >= 0.12 && a < 0.4 ? 1 : 0) + (a >= 0.84 && a < 0.87 ? 1 : 0),
    };

    const label = noteLabel(b);
    const fk = io(clamp((a - 0.86) / 0.1));
    if (a >= 0.86 && label) {
      const land = clamp((a - 0.95) / 0.05);
      const fx0 = pl + nx,
        fy0 = pt + ny,
        fx1 = L.compL + 12,
        fy1 = (C._compTop != null ? C._compTop : L.compBottom - 84) + 10;
      vis(C.fly, land < 1);
      txt(C.fly.querySelector('.t'), label);
      st(C.fly, 'left', '0px');
      st(C.fly, 'top', '0px');
      if (!moveEl(C, C.fly, lerp(fx0, fx1, fk), lerp(fy0, fy1, fk) - Math.sin(Math.PI * fk) * 40))
        st(
          C.fly,
          'transform',
          `translate(${f2(lerp(fx0, fx1, fk))}px, ${f2(lerp(fy0, fy1, fk) - Math.sin(Math.PI * fk) * 40)}px)`,
        );
      st(C.fly, 'opacity', String(f2(1 - land, 3)));
    } else vis(C.fly, false);
  }
  const PANE_LEFT = (L) => L.paneL;
  const noteLabel = (b) => {
    const nt = String(b.note || '');
    return b.chip != null ? b.chip : nt.length > 34 ? nt.slice(0, 33) + '…' : nt;
  };
  function annChipOf(s, L) {
    const b = s.browser;
    if (!b || L.bk <= 0.001) return null;
    const a = clamp(num(b.annotate, 0)),
      label = noteLabel(b);
    if (a < 0.86 || !label) return null;
    return { label, kind: 'note', p: clamp((a - 0.95) / 0.05) * clamp(num(b.chipP, 1)) };
  }

  function drawPlugins(C, s, L) {
    const on = (s.view || 'chat') === 'plugins',
      k = on ? io(num(s.viewK, 1)) : 0,
      pv = C.plug;
    fade(pv, k);

    const rest = 1 - k;
    st(C.comp, 'opacity', String(f2(rest, 3)));
    st(C.model, 'opacity', String(f2(rest, 3)));
    st(C.queue, 'visibility', rest > 0.01 ? C.queue.style.visibility : 'hidden');
    if (k <= 0.001) return;
    const P = s.plugins || {};
    const colW = Math.min(736, L.mainW - 72),
      x = (L.mainW - colW) / 2;
    if (!C.skillEls) {
      const pl = PLUGINS[0];
      pv.innerHTML = `<div class="ttl" style="top:78px">Plugins</div><div class="sh" style="top:124px">Installed</div>
        <div class="pc" style="top:150px"><span class="pic">${icc('plug', 18, 18, 18)}</span><span class="nm">${esc(pl.name)}</span><span class="sb">${esc(pl.marketplace)} · ${esc(pl.version)}</span><span class="cca-tog"><i></i></span></div>
        <div class="sh sk-h" style="top:242px">Skills</div><div class="lst" style="top:268px"></div>`;
      const lst = pv.querySelector('.lst');
      lst.innerHTML = SKILLS.filter((n) => !KEEP_OUT.test(n))
        .map((n) => `<div class="sk" data-sk="${esc(n)}">${ic('sparkle', 16, 10, 9, '', 1.4)}${esc(n)}</div>`)
        .join('');
      C.skillEls = [...lst.querySelectorAll('.sk')];
    }
    pv.querySelectorAll('.ttl, .sh, .pc, .lst').forEach((e) => {
      st(e, 'left', f2(x) + 'px');
      st(e, 'width', f2(colW) + 'px');
    });
    const lst = pv.querySelector('.lst'),
      lh = L.H - 268 - 24;
    st(lst, 'height', f2(lh) + 'px');
    const cw = (colW - 8) / 2,
      sc = num(P.scroll, 0);
    C.skillEls.forEach((e, i) => {
      const col = i % 2,
        row = Math.floor(i / 2);
      st(e, 'left', f2(col * (cw + 8)) + 'px');
      st(e, 'width', f2(cw) + 'px');
      st(e, 'top', f2(row * 34 - sc) + 'px');
      e.classList.toggle('hl', P.highlight === e.dataset.sk);
    });
    if (!moveEl(C, pv, 0, (1 - k) * 10)) st(pv, 'transform', `translateY(${f2((1 - k) * 10)}px)`);
  }

  function drawPointer(C, s, L) {
    const p = s.pointer || C._ptrAuto;
    if (!p || num(p.k, 1) <= 0.001) {
      fade(C.ptr, 0);
      return;
    }
    fade(C.ptr, num(p.k, 1));
    const d = clamp(num(p.down, 0));
    st(C.ptr, 'transform', `translate(${f2(p.x - 2)}px, ${f2(p.y - 1.5)}px) scale(${f2(1 - 0.12 * d, 3)})`);
  }

  function drawZoom(C, s) {
    const z = s.zoom;
    const view = { w: STAGE_W, h: C.band.top >= STAGE_H ? STAGE_H : C.band.top - 2 };
    let k = 0,
      R = null;
    if (z) {
      k = io(num(z.k, 1));
      if (z.part) {
        const r = rectWin(C, z.part);
        if (r) {
          const pad = num(z.pad, 28);
          R = { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad };
        }
      } else if (z.w) R = { x: z.x, y: z.y, w: z.w, h: z.h };
    }
    if (!R || k <= 0.0005) {
      C._cam = { z: 1, tx: 0, ty: 0 };
      camTo(C, 0, 0, 1);
      bandMask(C, null);
      return;
    }
    const S = C.S,
      Pc = [C.X + S * (R.x + R.w / 2), C.Y + S * (R.y + R.h / 2)];

    const fit = C.own ? view : { w: WIN.w, h: WIN.h };
    let Z = Math.min(fit.w / (R.w * S), fit.h / (R.h * S));
    Z = Math.min(Z, num(z.max, 3.4));
    const zk = Math.pow(Z, k);
    const Vc = [view.w / 2, view.h / 2];
    let Lx = lerp(Vc[0], Pc[0], k),
      Ly = lerp(Vc[1], Pc[1], k);

    const fz = Math.min(STAGE_W / (C.W * S), STAGE_H / (C.H * S)),
      wgt = clamp((zk - 1) / Math.min(0.15, Math.max(0.03, fz - 1)));
    if (wgt > 0) {
      const wx0 = C.X,
        wx1 = C.X + C.W * S,
        wy0 = C.Y,
        wy1 = C.Y + C.H * S;
      const cl = (v, a0, a1, half) => {
        const lo = a0 + half,
          hi = a1 - half;
        return lo > hi ? (a0 + a1) / 2 : clamp(v, lo, hi);
      };
      Lx = lerp(Lx, cl(Lx, wx0, wx1, view.w / 2 / zk), wgt);
      Ly = lerp(Ly, cl(Ly, wy0, wy1, view.h / 2 / zk), wgt);
    }
    const tx = Vc[0] - Lx * zk,
      ty = Vc[1] - Ly * zk;
    C._cam = { z: zk, tx, ty };
    camTo(C, tx, ty, zk);

    bandMask(C, { top: C.band.top, a: 1 - k });
  }

  function camTo(C, tx, ty, z) {
    if (C.legacy) {
      st(C.cam, 'transform', z === 1 && !tx && !ty ? '' : `translate(${f2(tx, 2)}px, ${f2(ty, 2)}px) scale(${f2(z, 5)})`);
      return;
    }
    if (C.P == null) {
      const w = C.root.getBoundingClientRect().width / STAGE_W;
      if (!(w > 0.01)) {
        st(C.cam, 'transform', `translate(${f2(tx, 5)}px, ${f2(ty, 5)}px) scale(${f2(z, 9)})`);
        st(C.pre, 'transform', '');
        return;
      }
      C.P = clamp(Math.ceil(PRE * Math.min(1, w) * 10 - 1e-6) / 10, 1, PRE);
    }
    st(C.pre, 'transform', C.P === 1 ? '' : `scale(${C.P})`);
    st(C.cam, 'transform', `translate(${f2(tx, 5)}px, ${f2(ty, 5)}px) scale(${f2(z / C.P, 9)})`);
  }

  function moveEl(C, el, dx, dy, s = 1, O = [0.5, 0.5]) {
    return false;
    if (C.legacy || !C.P || !window.L || !window.L.lens || !window.L.lens.tr || !el) return false;
    window.L.lens.tr(el, dx, dy, s, C.P2 || Math.max(1, C.P * C.S), O);
    return true;
  }
  function bandMask(C, b) {
    const el = C.legacy ? C.root.querySelector('.cca-view') : C.root;
    C.root._ccaBand = !C.legacy && b ? b : null;
    const m = b
      ? `linear-gradient(to bottom, #000 0, #000 ${f2(b.top - 34)}px, rgba(0,0,0,${f2(b.a, 3)}) ${f2(b.top)}px, rgba(0,0,0,${f2(b.a, 3)}) 100%)`
      : '';
    st(el, 'webkitMaskImage', m);
    st(el, 'maskImage', m);
  }

  function drawCaption(C, s) {
    fade(C.cap, 0);
    txt(C.cap, '');
    return null;
  }

  function rectWin(C, name) {
    const els = partEls(C, name);
    if (!els || !els.length) return null;
    const A = C.app.getBoundingClientRect(),
      k = A.width / C.W || 1;
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const e of els) {
      const r = e.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      x0 = Math.min(x0, r.left);
      y0 = Math.min(y0, r.top);
      x1 = Math.max(x1, r.right);
      y1 = Math.max(y1, r.bottom);
    }
    if (x0 === Infinity) return null;
    return { x: (x0 - A.left) / k, y: (y0 - A.top) / k, w: (x1 - x0) / k, h: (y1 - y0) / k };
  }
  function partEls(C, name) {
    if (name instanceof Element) return [name];
    const q = (sel) => [...C.root.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || e === C.app);
    const [base, arg] = String(name).split(':');

    const nth = (arr) => (arg != null ? (arr[+arg] ? [arr[+arg]] : []) : arr.length ? [arr[0]] : []);
    const itemsOf = (kind) =>
      C.itemCache.filter((c) => c && (!kind || c.kind === kind) && c.el.style.display !== 'none').map((c) => c.el);
    switch (base) {
      case 'window':
        return [C.app];
      case 'sidebar':
        return [C.side];
      case 'nav':
        return q(`.cca-navrow[data-nav="${arg}"] .cca-nav`).concat(q(`.cca-navrow[data-nav="${arg}"] .cca-ic`));
      case 'session':
        return arg != null ? q(`.cca-srow[data-ses="${arg}"]`) : q('.cca-srow.sel');
      case 'titlebar':
        return [C.top];
      case 'transcript':
        return [C.main];
      case 'item':
        return nth(itemsOf());
      case 'user':
        return nth(itemsOf('user').map((e) => e.querySelector('.cca-ub')));
      case 'text':
        return nth(itemsOf('text'));
      case 'tool':
        return nth(itemsOf('tool'));
      case 'plan': {
        const p = itemsOf('plan')[0];
        if (!p) return [];
        return arg != null ? [p.querySelectorAll('.r')[+arg]].filter(Boolean) : [p];
      }
      case 'card':
        return nth(itemsOf().flatMap((e) => [...e.querySelectorAll('.cca-mc, .cca-att')]));
      case 'media':
        return nth(itemsOf('media'));
      case 'files':
        return nth(itemsOf('files'));
      case 'composer':
        return [C.comp];
      case 'plus':
        return [C.comp.querySelector('.cplus')];
      case 'mic':
        return [C.comp.querySelector('.cmic')];
      case 'stop':
        return [C.comp.querySelector('.cca-stop')];
      case 'chips':
        return [C.comp.querySelector('.cca-cchips')];
      case 'queued':
        return [C.queue.querySelector('.q')];
      case 'model':
        return arg === 'name'
          ? [C.model.querySelector('.mn')]
          : arg === 'level'
            ? [C.model.querySelector('.lv')]
            : arg === 'ring'
              ? [C.model.querySelector('.ring')]
              : [C.model];
      case 'ring':
        return [C.model.querySelector('.ring')];
      case 'menu':
        return arg ? q(`.cca-mmenu .mr[data-m="${arg}"], .cca-mmenu .mr[data-l="${arg}"]`) : [C.mmenu];
      case 'plusmenu':
        return [C.pmenu];
      case 'right':
        return [C.right];
      case 'environment':
        return q('.cca-rr[data-r="hd-env"], .cca-rr[data-r^="env-"]');
      case 'context':
        return q('.cca-rr[data-r="hd-ctx"]');
      case 'connectors':
        return q('.cca-rr[data-r="hd-conn"], .cca-rr[data-r^="conn-"]');
      case 'connector':
        return q(`.cca-rr[data-r="conn-${arg || 0}"]`);
      case 'outputs':
        return q('.cca-rr[data-r="hd-out"], .cca-rr[data-r^="out-"]');
      case 'output':
        return q(`.cca-rr[data-r="out-${arg || 0}"]`);
      case 'changes':
        return q('.cca-rr[data-r="hd-chg"], .cca-rr[data-r="chg-0"]');
      case 'tasks':
        return q('.cca-rr[data-r="hd-task"], .cca-rr[data-r^="task-"], .cca-rr[data-r="fin"]');
      case 'task':
        return q(`.cca-rr[data-r="task-${arg || 0}"]`);
      case 'finished':
        return q('.cca-rr[data-r="fin"]');
      case 'browser':
        return [C.bp];
      case 'url':
        return [C.bp.querySelector('.cca-bp-url')];
      case 'tabs':
        return [C.bp.querySelector('.cca-bp-bar')];
      case 'page':
        return [C.bp.querySelector('.cca-bp-page')];
      case 'annotation':
        return [C.bp.querySelector('.cca-ann')];
      case 'note':
        return [C.bp.querySelector('.cca-note')];
      case 'chip':
        return q('.cca-cchips .cca-chip');
      case 'plugins':
        return [C.plug];
      case 'plugin':
        return [C.plug.querySelector('.pc')];
      case 'skill':
        return C.skillEls ? C.skillEls.filter((e) => e.dataset.sk === arg) : [];
      case 'pointer':
        return [C.ptr];
      default:
        return [];
    }
  }

  function rectOf(el, name) {
    const C = el._cca;
    if (!C) return null;
    if (name === 'caption' || name === 'band')
      return {
        x: 0,
        y: C.band.top,
        w: STAGE_W,
        h: STAGE_H - C.band.top,
        win: null,
        text: name === 'caption' ? rectStage(C, C.cap) : null,
      };
    const w = rectWin(C, name);
    if (!w) return null;
    const cam = C._cam || { z: 1, tx: 0, ty: 0 },
      S = C.S;
    const sx = (C.X + w.x * S) * cam.z + cam.tx,
      sy = (C.Y + w.y * S) * cam.z + cam.ty;
    return { x: sx, y: sy, w: w.w * S * cam.z, h: w.h * S * cam.z, win: w };
  }
  function rectStage(C, e) {
    const A = C.root.getBoundingClientRect(),
      r = e.getBoundingClientRect(),
      k = A.width / STAGE_W || 1;
    return { x: (r.left - A.left) / k, y: (r.top - A.top) / k, w: r.width / k, h: r.height / k };
  }

  const ramp = (t, a, dur = 0.5) => clamp((t - a) / dur);

  const typedAt = (t, a, text, cps = 28) => clamp(((t - a) * cps) / Math.max(1, String(text).length));

  window.CCApp = {
    mount,
    draw,
    rectOf,
    rectWin: (el, n) => (el._cca ? rectWin(el._cca, n) : null),
    ramp,
    typedAt,
    ease: io,
    REC: '',
    HOW: '',
    MODELS,
    LEVELS,
    SKILLS,
    PLUGINS,
    SIDE,
    W: W0,
    H: H0,
    version: '1.0',
  };
})();
