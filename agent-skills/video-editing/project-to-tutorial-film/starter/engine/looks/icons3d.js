/* icons3d.js: small live 3D objects that act out a number, each in a disc of frosted glass. Every frame is a function of t.
     const c = L.icon3d('calendar', { el, day: 34 })     kinds: calendar (its last leaf is the day), thread, counter, html (a file), hourglass, contract, appstack
     c.draw(t, { a: enter, b: leave, value: '250', at: when the counter lands, flips: [times], from: when the thread runs })
     L.icon3d.html(cls, style) the disc · chipHTML / chip the pill under it · scrimHTML / scrim the soft dark behind a row · layout('hook') the row's places */
(function () {
  'use strict';
  const L = window.L,
    T = window.THREE,
    F3 = window.F3;
  if (!L || !F3) return;
  const { clamp, lerp, f2, vis } = F3;
  const { ease, expo } = F3.X;
  const TAU = Math.PI * 2;
  const mj = (k) => {
    k = clamp(k);
    return k * k * k * (k * (6 * k - 15) + 10);
  };
  const sm = (a, b, x) => {
    const k = clamp((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const eoc = (k) => 1 - (1 - clamp(k)) ** 3;
  const eob = (k, s = 1.70158) => {
    k = clamp(k);
    const c = k - 1;
    return 1 + (s + 1) * c * c * c + s * c * c;
  };

  const settle = (tau, w = 26, d = 9) => (tau <= 0 ? 0 : Math.sin(w * tau) * Math.exp(-d * tau) * (1 - Math.exp(-60 * tau)));
  const prng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let q = s;
      q = Math.imul(q ^ (q >>> 15), q | 1);
      q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
      return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
    };
  };

  F3.css(`.i3 { position: absolute; border-radius: 50%; overflow: hidden; transform-origin: 50% 50%; z-index: 22; }
    .i3.tglass { --tg-blur: 18px; background: radial-gradient(circle at 50% 38%, rgb(30 38 74 / 30%), rgb(9 12 24 / 44%) 72%), linear-gradient(155deg, #ffffff14, #ffffff03 55%, #ffffff0a);
      -webkit-backdrop-filter: blur(18px) saturate(115%) brightness(.62); backdrop-filter: blur(18px) saturate(115%) brightness(.62);
      box-shadow: 0 10px 18px #00000024, 0 26px 50px -20px #020411a0, inset 0 1px 0 #ffffff3a, inset 0 -1px 0 #ffffff14, inset 0 0 18px #a6bfff14; }
    .i3 > canvas.i3-cv { position: absolute; inset: 0; width: 100%; height: 100%; display: block; border-radius: 50%; }
    .i3 > .i3-l { position: absolute; left: 0; right: 0; top: auto !important; bottom: 16%; text-align: center; font: 450 14px/1 var(--mono); letter-spacing: .03em; color: #dfe6f7; white-space: nowrap; z-index: 5; text-shadow: 0 1px 4px #03051880; }
    .i3-cw { position: absolute; transform: translateX(-50%); z-index: 22; }
    .i3-cw > .i3-chip { position: relative; display: block; padding: 13px 26px 14px; font: 500 38px/1.1 var(--sans); color: var(--ink); white-space: nowrap; letter-spacing: -.02em; }
    .i3-cw > .i3-chip .tk-n { color: var(--peri); } .i3-cw > .i3-chip .ab { color: #c9d3ea; display: inline-block; }
    .i3-cw.fixw > .i3-chip { box-sizing: border-box; width: var(--i3w); height: var(--i3h, 52px); padding: 0 10px; display: flex; align-items: center; justify-content: center; gap: .26em; line-height: 1.1; font-size: var(--i3fs, 22px); letter-spacing: -.018em; }
    .i3-cw.fixw > .i3-chip .ab { font-size: .82em; transform-origin: 100% 70%; }
    .i3-scrim { position: absolute; z-index: 21; pointer-events: none; background: rgb(6 8 18 / 34%);
      -webkit-backdrop-filter: blur(18px) brightness(.6) saturate(.9); backdrop-filter: blur(18px) brightness(.6) saturate(.9);
      -webkit-mask: linear-gradient(90deg, transparent, #000 64px, #000 calc(100% - 64px), transparent), linear-gradient(180deg, transparent, #000 48px, #000 calc(100% - 48px), transparent);
      -webkit-mask-composite: source-in; mask: linear-gradient(90deg, transparent, #000 64px, #000 calc(100% - 64px), transparent), linear-gradient(180deg, transparent, #000 48px, #000 calc(100% - 48px), transparent); mask-composite: intersect; }`);

  const html = (cls, style, inner = '') =>
    `<div class="i3 tglass ${cls}" style="${style}" data-pic><canvas class="i3-cv"></canvas>${inner}</div>`;

  function pose(el, t, a, b = Infinity) {
    const on = t >= a - 1e-6 && t < b + 0.5;
    vis(el, on);
    if (!on) return { on, k: 0, out: 0 };
    const k = expo(t, a, a + 0.6),
      out = clamp((t - b) / 0.5);
    el.style.opacity = f2(Math.min(1, k * 1.4) * (1 - out * out), 3);
    const sc = 0.84 + 0.16 * k + 0.035 * out;
    el.style.transform = `translateY(${f2(-10 * out, 2)}px) scale(${f2(sc, 4)})`;
    const bl = (1 - k) * 10;
    el.style.filter = bl > 0.03 ? `blur(${f2(bl, 2)}px)` : '';
    if (out > 0) {
      const r1 = 4.7 * (1 - mj(out * 1.35)),
        r2 = 4.7 * (1 - mj(out * 1.35 - 0.3)),
        d = f2(-8 * out, 2);
      const m = `radial-gradient(circle at 4px 4px, #000 ${f2(r1, 3)}px, transparent ${f2(r1 + 0.7, 3)}px), radial-gradient(circle at 0px 0px, #000 ${f2(r2, 3)}px, transparent ${f2(r2 + 0.7, 3)}px)`;
      el.style.webkitMaskImage = el.style.maskImage = m;
      el.style.webkitMaskSize = el.style.maskSize = '8px 8px, 8px 8px';
      el.style.webkitMaskPosition = el.style.maskPosition = `0 ${d}px, 0 ${d}px`;
    } else if (el.style.maskImage) {
      el.style.webkitMaskImage = el.style.maskImage = '';
    }
    return { on, k, out };
  }

  const chipHTML = (cls, x, y, inner, w) =>
    w
      ? `<div class="i3-cw fixw ${cls}" style="left:${x}px;top:${y}px;--i3w:${w}px"><div class="tglass pill i3-chip">${inner}</div></div>`
      : `<div class="i3-cw ${cls}" style="left:${x}px;top:${y}px"><div class="tglass pill i3-chip">${inner}</div></div>`;

  function fitChips(el) {
    const host = el.parentElement;
    if (!host || host._i3fit) return;
    host._i3fit = true;
    const all = [...host.querySelectorAll(':scope > .i3-cw.fixw')];
    let fs = 22;
    for (const cw of all) {
      const c = cw.firstElementChild,
        w = parseFloat(cw.style.getPropertyValue('--i3w')) || 200;
      const probe = document.createElement('span');
      probe.style.cssText =
        'position:absolute;visibility:hidden;white-space:nowrap;font:500 100px/1 var(--sans);letter-spacing:-.018em';
      probe.innerHTML = c.innerHTML;
      for (const ab of probe.querySelectorAll('.ab')) ab.style.fontSize = '.82em';
      for (const tk of probe.querySelectorAll('[style]')) tk.removeAttribute('style');
      document.body.append(probe);
      const nat = probe.getBoundingClientRect().width / 100;
      probe.remove();
      if (nat > 0) fs = Math.min(fs, (w - 26) / nat);
    }
    fs = Math.max(18, Math.floor(fs * 2) / 2);
    for (const cw of all) cw.style.setProperty('--i3fs', fs + 'px');
  }
  function chip(el, t, a, b = Infinity) {
    if (!el) return 0;
    if (el.classList.contains('fixw') && !el.parentElement._i3fit && document.fonts && document.fonts.status === 'loaded')
      fitChips(el);
    const on = t >= a - 1e-6 && t < b + 0.35;
    vis(el, on);
    if (!on) return 0;
    const k = expo(t, a, a + 0.45),
      q = ease(t, b, b + 0.35),
      c = el.firstElementChild;
    el._pin = a;
    c.style.opacity = f2(Math.min(1, k * 1.3) * (1 - q), 3);
    c.style.transform = `translateY(${f2((1 - k) * 12 - 8 * q, 2)}px)`;
    return k * (1 - q);
  }
  const scrimHTML = (cls, x, y, w, h) =>
    `<i class="i3-scrim ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></i>`;
  function scrim(el, t, a, b = Infinity) {
    if (!el) return 0;
    const on = t >= a - 1e-6 && t < b + 0.5;
    vis(el, on);
    if (!on) return 0;
    const k = ease(t, a, a + 0.55) * (1 - ease(t, b, b + 0.5));
    el.style.opacity = f2(k, 3);
    return k;
  }

  const LAYOUT = {
    hook: { n: 3, x0: 214, y: 608, s: 196, gap: 46, chipGap: 14, chipH: 50, scrim: [150, 574, 818, 332] },
    file: { n: 1, x0: 214, y: 608, s: 196, gap: 0, chipGap: 14, chipH: 50, scrim: [150, 574, 400, 332] },
    take: { n: 4, x0: 168, y: 430, s: 204, gap: 56, chipGap: 16, chipH: 52, scrim: null },
  };
  function layout(name) {
    const g = LAYOUT[name];
    if (!g) return null;
    const xs = Array.from({ length: g.n }, (_, i) => g.x0 + i * (g.s + g.gap));
    return {
      ...g,
      xs,
      cx: xs.map((x) => x + g.s / 2),
      chipY: g.y + g.s + g.chipGap,
      style: (i) => `left:${xs[i]}px;top:${g.y}px;width:${g.s}px;height:${g.s}px`,
    };
  }

  let R = null,
    ENV = null;
  const M = {};

  function metal(color, metalness, roughness, o = {}) {
    const m = new T.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: o.env ?? 1 });
    if (metalness < 0.45) return m;
    const k = (o.grain ?? 172).toFixed(1),
      amp = (o.amp ?? 0.036).toFixed(3);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader =
        'varying vec3 vFin;\nvarying vec3 vFinN;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin = position; vFinN = normal;');
      sh.fragmentShader =
        'varying vec3 vFin;\nvarying vec3 vFinN;\n' +
        sh.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        float face = smoothstep(.55, .85, abs(vFinN.y));
        float cut = mix(vFin.y, length(vFin.xz), face) * ${k} + 1.5 * sin(7. * vFin.x + 4. * vFin.z);
        float brush = sin(cut) * (1. - smoothstep(.7, 3.1, fwidth(cut)));
        roughnessFactor = clamp(roughnessFactor + ${amp} * brush, .07, .93);`,
        );
    };
    m.customProgramCacheKey = () => 'i3metal' + k + amp;
    return m;
  }

  function enamel(color, o = {}) {
    const m = new T.MeshPhysicalMaterial({
      color,
      metalness: o.metalness ?? 0.55,
      roughness: o.roughness ?? 0.34,
      clearcoat: o.clearcoat ?? 0.85,
      clearcoatRoughness: o.ccr ?? 0.12,
      envMapIntensity: o.env ?? 1,
    });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader =
        'varying vec3 vEn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEn = position;');
      sh.fragmentShader =
        'varying vec3 vEn;\n' +
        sh.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        vec3 pe = vEn * 16.;
        float patina = .5 + .5 * sin(dot(pe, vec3(1.7, .53, 2.13)) + .8 * sin(pe.y * .73));
        roughnessFactor += patina * .05;`,
        );
    };
    m.customProgramCacheKey = () => 'i3enamel';
    return m;
  }

  function glass(o = {}) {
    const m = new T.MeshPhysicalMaterial({
      color: o.color ?? 0xffffff,
      metalness: 0,
      roughness: o.roughness ?? 0.045,
      transmission: 1,
      thickness: o.thickness ?? 0.08,
      ior: o.ior ?? 1.5,
      attenuationColor: new T.Color(o.tint ?? 0xd6e2ff),
      attenuationDistance: o.att ?? 1.6,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      specularIntensity: 1,
      envMapIntensity: o.env ?? 1.7,
      side: o.side ?? T.FrontSide,
    });
    const rim = (o.rim ?? 0.55).toFixed(3);
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <output_fragment>',
        `float rimF = pow(1. - saturate(abs(dot(normal, geometry.viewDir))), 3.2);
        outgoingLight += vec3(.78, .85, 1.) * rimF * ${rim};
        #include <output_fragment>`,
      );
    };
    m.customProgramCacheKey = () => 'i3glass' + rim;
    return m;
  }

  function crystal(o = {}) {
    const m = new T.MeshPhysicalMaterial({
      color: 0xd3e5ed,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: o.opacity ?? 0.1,
      depthWrite: false,
      envMapIntensity: 1.6,
    });
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <output_fragment>',
        `#include <output_fragment>
        float rimC = pow(1. - saturate(abs(dot(normal, geometry.viewDir))), 3.);
        gl_FragColor.rgb += vec3(.8, .87, 1.) * rimC * .7;
        gl_FragColor.a = max(gl_FragColor.a, rimC * .5);`,
      );
    };
    m.customProgramCacheKey = () => 'i3crystal';
    return m;
  }

  function rimify(mat, k = 2.7) {
    if (!mat || mat.userData.i3rim || !mat.isMeshStandardMaterial || (mat.transparent && mat.opacity < 0.5)) return;
    mat.userData.i3rim = true;
    const prev = mat.onBeforeCompile,
      prevKey = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <output_fragment>',
        `{ float nvR = saturate(dot(normal, geometry.viewDir));
        float sideR = saturate(dot(normal, normalize(vec3(1., .1, 0.))) * 1.25 + .02);
        outgoingLight += vec3(.44, .55, 1.) * pow(1. - nvR, 3.6) * sideR * ${k.toFixed(2)}; }
        #include <output_fragment>`,
      );
    };
    mat.customProgramCacheKey = function () {
      return prevKey.call(this) + '|i3rim';
    };
    mat.needsUpdate = true;
  }

  function canvasTex(w, h, paint, o = {}) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    paint(x, w, h);
    const tx = new T.CanvasTexture(c);
    if (o.color !== false) tx.encoding = T.sRGBEncoding;
    tx.anisotropy = 8;
    tx.userData = {
      repaint: () => {
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, w, h);
        paint(x, w, h);
        tx.needsUpdate = true;
      },
    };
    return tx;
  }
  let fontsP = null;
  const late = [];
  const fonts = () =>
    fontsP ||
    (fontsP = Promise.all([
      document.fonts.load('640 200px Geist'),
      document.fonts.load('500 60px Geist'),
      document.fonts.load('500 60px "Geist Mono"'),
    ])
      .then(() => {
        for (const tx of late) tx.userData.repaint();
      })
      .catch(() => {}));

  function fibre(x, w, h, base, seed, amt = 1) {
    const img = x.createImageData(w, h),
      d = img.data,
      r = prng(seed),
      cl = [];
    for (let i = 0; i < 26; i++) cl.push([r() * w, r() * h, (0.08 + r() * 0.2) * w, r() - 0.5]);
    const fib = [];
    for (let i = 0; i < 900; i++) fib.push([r() * w, r() * h, r() * Math.PI, 4 + r() * 18, (r() - 0.5) * 2]);
    const field = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let xx = 0; xx < w; xx++) {
        let v = 0;
        for (const [cx, cy, rr, s] of cl) {
          const q = ((xx - cx) ** 2 + (y - cy) ** 2) / (rr * rr);
          if (q < 1) v += s * (1 - q) * (1 - q) * 0.5;
        }
        field[y * w + xx] = v + (r() - 0.5) * 0.35;
      }
    for (const [fx, fy, a, len, s] of fib) {
      const ca = Math.cos(a),
        sa = Math.sin(a);
      for (let k = 0; k < len; k++) {
        const px = Math.round(fx + ca * k),
          py = Math.round(fy + sa * k);
        if (px >= 0 && py >= 0 && px < w && py < h) field[py * w + px] += s * 0.3;
      }
    }
    for (let i = 0; i < w * h; i++) {
      const v = field[i] * 9 * amt;
      d[i * 4] = base[0] + v;
      d[i * 4 + 1] = base[1] + v;
      d[i * 4 + 2] = base[2] + v * 0.9;
      d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }

  function renderer() {
    if (R || !T) return R;
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 16;
    R = new T.WebGLRenderer({
      canvas: cv,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    R.setPixelRatio(1);
    R.outputEncoding = T.sRGBEncoding;
    R.toneMapping = T.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.05;
    R.setClearColor(0x000000, 0);
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFShadowMap;

    const room = new T.Scene();
    room.background = new T.Color(0x13151a);
    for (const [w, h, color, power, x, y, z] of [
      [6, 0.45, 0xf1f4ff, 2.3, 1, 3.4, -3.8],
      [4.8, 3.5, 0xffd9ae, 2.3, -3.4, 3.2, 3.6],
      [0.8, 5, 0xb2d9fc, 2.1, 3.6, -0.4, 1.5],
      [3, 0.55, 0x8a9ccd, 0.68, -1, -3, 2.5],
      [5.4, 2.6, 0xb4bcc7, 0.49, 0.3, -4.7, -2.6],
      [0.7, 4.5, 0xa5b9ff, 2.4, -3.8, 0.6, -2.4],
      [0.7, 4.5, 0x9db3ff, 2.2, 3.9, 0.8, -2.2],
    ]) {
      const p = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide, toneMapped: false }),
      );
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      room.add(p);
    }
    const pm = new T.PMREMGenerator(R);
    ENV = pm.fromScene(room, 0.035, 0.1, 30).texture;
    pm.dispose();

    M.silver = metal(0xaab2b8, 0.96, 0.28, { amp: 0.05 });
    M.fineSilver = metal(0xb4bfcc, 0.96, 0.26, { grain: 760, amp: 0.04 });
    M.coolPlate = metal(0x98a6bb, 0.95, 0.24, { grain: 640, amp: 0.06 });
    M.polish = metal(0xd4dae0, 0.98, 0.13, { grain: 900 });
    M.chrome = metal(0xdfe4ea, 1.0, 0.1, { grain: 900 });
    M.steel = metal(0xc9d0d6, 0.97, 0.16);
    M.gun = metal(0x4a525d, 0.9, 0.3, { grain: 520, amp: 0.025 });
    M.brass = metal(0xb49c69, 0.86, 0.27);
    M.ink = new T.MeshStandardMaterial({ color: 0x18202a, metalness: 0.4, roughness: 0.4 });
    M.ivory = new T.MeshStandardMaterial({ color: 0xe1e0d2, metalness: 0.1, roughness: 0.38 });
    M.navy = enamel(0x0c1328, { metalness: 0.6, roughness: 0.3, env: 0.26, clearcoat: 0.6, ccr: 0.16 });
    M.enamel = enamel(0x39465e);
    M.navyMetal = metal(0x161d38, 0.85, 0.38, { env: 0.32 });
    M.peri = new T.MeshPhysicalMaterial({
      color: 0xa5b9ff,
      metalness: 0.3,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: new T.Color(0x34459a),
      emissiveIntensity: 0.45,
    });
    M.periDeep = new T.MeshPhysicalMaterial({
      color: 0x2c46d8,
      metalness: 0.3,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: new T.Color(0x0c1a6a),
      emissiveIntensity: 0.4,
    });
    M.periLit = new T.MeshStandardMaterial({
      color: 0x2a40f0,
      emissive: new T.Color(0x2236e0),
      emissiveIntensity: 1.0,
      roughness: 0.4,
      metalness: 0,
    });
    M.shadow = new T.ShadowMaterial({ color: 0x02040c, opacity: 0.42, depthWrite: false });
    return R;
  }

  const V2 = (r, y) => new T.Vector2(r, y);

  const turned = (prof, seg = 96) =>
    new T.LatheGeometry(
      prof.map(([r, y]) => V2(Math.max(0.0005, r), y)),
      seg,
    );
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const rrect = (w, h, r, cx = 0, cy = 0, P = T.Shape) => {
    const s = new P(),
      x = cx - w / 2,
      y = cy - h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const extrude = (shape, depth, bevel, seg = 4, curve = 24) => {
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: seg,
      curveSegments: curve,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const rbox = (w, h, d, r, bevel = 0.02) =>
    extrude(rrect(w - 2 * bevel, h - 2 * bevel, Math.max(0.001, r - bevel)), Math.max(0.001, d - 2 * bevel), bevel, 4);

  const squircle = (s, n = 4.6, seg = 96) => {
    const sh = new T.Shape();
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU,
        c = Math.cos(a),
        si = Math.sin(a);
      const x = (Math.sign(c) * Math.abs(c) ** (2 / n) * s) / 2,
        y = (Math.sign(si) * Math.abs(si) ** (2 / n) * s) / 2;
      if (i) sh.lineTo(x, y);
      else sh.moveTo(x, y);
    }
    return sh;
  };

  function fittings(parent, geo, mat, n, place) {
    const im = new T.InstancedMesh(geo, mat, n),
      o = new T.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      place(o, i);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.castShadow = true;
    im.receiveShadow = true;
    parent.add(im);
    return im;
  }

  function capsule(x0, y0, x1, y1, th, d, bevel = 0.008) {
    const len = Math.hypot(x1 - x0, y1 - y0),
      g = extrude(
        rrect(len + th - 2 * bevel, th - 2 * bevel, (th - 2 * bevel) / 2 - 0.0005),
        Math.max(0.001, d - 2 * bevel),
        bevel,
        3,
      );
    g.rotateZ(Math.atan2(y1 - y0, x1 - x0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    return g;
  }

  function liveTube(n, m) {
    const g = new T.BufferGeometry(),
      pos = new Float32Array((n + 1) * (m + 1) * 3),
      nor = new Float32Array(pos.length),
      uv = new Float32Array((n + 1) * (m + 1) * 2),
      idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        uv[(i * (m + 1) + j) * 2] = i / n;
        uv[(i * (m + 1) + j) * 2 + 1] = j / m;
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = i * (m + 1) + j,
          b = a + m + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(idx);
    const t = new T.Vector3(),
      nn = new T.Vector3(),
      b = new T.Vector3(),
      up = new T.Vector3(),
      tmp = new T.Vector3();
    g.userData.write = (pts, rad) => {
      const N = pts.length - 1;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * N,
          i0 = Math.min(N - 1, Math.floor(u)),
          f = u - i0,
          p0 = pts[i0],
          p1 = pts[i0 + 1];
        const px = p0.x + (p1.x - p0.x) * f,
          py = p0.y + (p1.y - p0.y) * f,
          pz = p0.z + (p1.z - p0.z) * f;
        t.set(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z).normalize();
        if (i === 0) {
          up.set(0, 0, 1);
          if (Math.abs(t.dot(up)) > 0.9) up.set(1, 0, 0);
          nn.crossVectors(t, up).normalize();
        } else {
          tmp.crossVectors(nn, t);
          nn.crossVectors(t, tmp).normalize();
        }
        b.crossVectors(t, nn);
        const r = rad(i / n);
        for (let j = 0; j <= m; j++) {
          const a = (j / m) * TAU,
            c = Math.cos(a),
            s = Math.sin(a),
            k = (i * (m + 1) + j) * 3;
          const ox = nn.x * c + b.x * s,
            oy = nn.y * c + b.y * s,
            oz = nn.z * c + b.z * s;
          pos[k] = px + ox * r;
          pos[k + 1] = py + oy * r;
          pos[k + 2] = pz + oz * r;
          nor[k] = ox;
          nor[k + 1] = oy;
          nor[k + 2] = oz;
        }
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
      g.computeBoundingSphere();
    };
    return g;
  }

  function leafSlab(W, nv, th) {
    const g = new T.BufferGeometry(),
      rows = nv + 1;
    const nVert = rows * 2 * 4 + 8,
      pos = new Float32Array(nVert * 3),
      nor = new Float32Array(nVert * 3),
      uv = new Float32Array(nVert * 2);
    const F = 0,
      B = rows * 2,
      SL = rows * 4,
      SR = rows * 6,
      END = rows * 8,
      TOP = END + 4;
    const iF = [],
      iB = [],
      iE = [];
    for (let j = 0; j < nv; j++) {
      const a = j * 2,
        c = a + 2;
      iF.push(F + a, F + c, F + a + 1, F + a + 1, F + c, F + c + 1);
      iB.push(B + a, B + a + 1, B + c, B + a + 1, B + c + 1, B + c);
      iE.push(
        SL + a,
        SL + a + 1,
        SL + c,
        SL + a + 1,
        SL + c + 1,
        SL + c,
        SR + a,
        SR + c,
        SR + a + 1,
        SR + a + 1,
        SR + c,
        SR + c + 1,
      );
    }
    iE.push(END, END + 1, END + 2, END + 1, END + 3, END + 2, TOP, TOP + 2, TOP + 1, TOP + 1, TOP + 2, TOP + 3);
    for (let j = 0; j < rows; j++)
      for (let s = 0; s < 2; s++) {
        const v = 1 - j / nv;
        uv[(F + j * 2 + s) * 2] = s;
        uv[(F + j * 2 + s) * 2 + 1] = v;
        uv[(B + j * 2 + s) * 2] = 1 - s;
        uv[(B + j * 2 + s) * 2 + 1] = v;
      }
    g.setIndex([...iF, ...iB, ...iE]);
    g.addGroup(0, iF.length, 0);
    g.addGroup(iF.length, iB.length, 1);
    g.addGroup(iF.length + iB.length, iE.length, 2);
    g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const C = Array.from({ length: rows }, () => [0, 0]);
    const put = (i, x, y, z, nx, ny, nz) => {
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      nor[i * 3] = nx;
      nor[i * 3 + 1] = ny;
      nor[i * 3 + 2] = nz;
    };

    g.userData.bend = (al, len, s0, off = 0) => {
      const ds = len / nv;
      let y = -Math.cos(al[0]) * s0,
        z = Math.sin(al[0]) * s0;
      for (let j = 0; j < rows; j++) {
        if (j) {
          const a = (al[j - 1] + al[j]) / 2;
          y -= Math.cos(a) * ds;
          z += Math.sin(a) * ds;
        }
        const ny = Math.sin(al[j]),
          nz = Math.cos(al[j]),
          h = th / 2,
          yo = y + ny * off,
          zo = z + nz * off;
        C[j][0] = yo;
        C[j][1] = zo;
        for (let s = 0; s < 2; s++) {
          const x = (s - 0.5) * W;
          put(F + j * 2 + s, x, yo + ny * h, zo + nz * h, 0, ny, nz);
          put(B + j * 2 + s, x, yo - ny * h, zo - nz * h, 0, -ny, -nz);
          put(SL + j * 2 + s, -W / 2, yo + (s ? -1 : 1) * ny * h, zo + (s ? -1 : 1) * nz * h, -1, 0, 0);
          put(SR + j * 2 + s, W / 2, yo + (s ? -1 : 1) * ny * h, zo + (s ? -1 : 1) * nz * h, 1, 0, 0);
        }
      }
      const e = rows - 1,
        ae = al[e],
        dy = -Math.cos(ae),
        dz = Math.sin(ae),
        ny = Math.sin(ae),
        nz = Math.cos(ae),
        h = th / 2;
      for (let s = 0; s < 2; s++) {
        put(END + s, (s - 0.5) * W, C[e][0] + ny * h, C[e][1] + nz * h, 0, dy, dz);
        put(END + 2 + s, (s - 0.5) * W, C[e][0] - ny * h, C[e][1] - nz * h, 0, dy, dz);
      }
      const a0 = al[0],
        ty = Math.cos(a0),
        tz = -Math.sin(a0),
        n0y = Math.sin(a0),
        n0z = Math.cos(a0);
      for (let s = 0; s < 2; s++) {
        put(TOP + s, (s - 0.5) * W, C[0][0] + n0y * h, C[0][1] + n0z * h, 0, ty, tz);
        put(TOP + 2 + s, (s - 0.5) * W, C[0][0] - n0y * h, C[0][1] - n0z * h, 0, ty, tz);
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
      g.computeBoundingSphere();
    };
    return g;
  }

  function paper(w, h, seed, paint, o = {}) {
    const base = o.base || [234, 233, 226];
    const map = canvasTex(w, h, (x) => {
      fibre(x, w, h, base, seed, o.fibre ?? 1);
      paint(x, w, h, false);
    });
    const bump = canvasTex(
      w,
      h,
      (x) => {
        fibre(x, w, h, [128, 128, 128], seed, 2.2);
        paint(x, w, h, true);
      },
      { color: false },
    );
    late.push(map, bump);
    return new T.MeshPhysicalMaterial({
      map,
      bumpMap: bump,
      bumpScale: o.bump ?? 0.012,
      roughness: o.roughness ?? 0.82,
      metalness: 0,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new T.Color(0xdfe6ff),
      side: o.side ?? T.FrontSide,
    });
  }
  const paperEdge = () =>
    M.paperEdge || (M.paperEdge = new T.MeshStandardMaterial({ color: 0xd9d8cf, roughness: 0.9, metalness: 0 }));

  const KINDS = {
    calendar(root, o) {
      const HY = 0.36,
        LW = 1.22,
        LL = 0.92,
        S0 = 0.055,
        FRONT = 0.3,
        BACKA = TAU - 0.3;

      mesh(root, rbox(1.6, 0.1, 0.88, 0.12, 0.03), M.navy, 0, -0.69, 0);
      mesh(root, rbox(1.5, 0.018, 0.78, 0.09, 0.006), M.ivory, 0, -0.636, 0);
      mesh(root, rbox(1.44, 0.03, 0.72, 0.08, 0.01), M.gun, 0, -0.622, 0);
      for (const [x, z] of [
        [-0.68, -0.33],
        [0.68, -0.33],
        [-0.68, 0.33],
        [0.68, 0.33],
      ])
        mesh(
          root,
          turned(
            [
              [0, -0.775],
              [0.045, -0.775],
              [0.055, -0.762],
              [0.05, -0.74],
              [0.0, -0.74],
            ],
            32,
          ),
          M.brass,
          x,
          0,
          z,
        );

      const br = new T.Shape();
      br.moveTo(0.4, -0.61);
      br.lineTo(0.06, HY + 0.035);
      br.quadraticCurveTo(0, HY + 0.075, -0.06, HY + 0.035);
      br.lineTo(-0.42, -0.61);
      br.lineTo(0.4, -0.61);
      const hole = new T.Path();
      hole.moveTo(0.27, -0.56);
      hole.lineTo(0.02, HY - 0.1);
      hole.lineTo(-0.02, HY - 0.1);
      hole.lineTo(-0.29, -0.56);
      hole.lineTo(0.27, -0.56);
      br.holes.push(hole);
      const brG = extrude(br, 0.028, 0.009, 3);
      brG.rotateY(-Math.PI / 2);
      for (const x of [-0.74, 0.74]) mesh(root, brG, M.gun, x, 0, 0);

      for (const x of [-1, 1])
        for (const z of [-0.33, 0.31]) {
          const b = mesh(
            root,
            turned(
              [
                [0, 0],
                [0.034, 0],
                [0.036, 0.008],
                [0.026, 0.018],
                [0, 0.02],
              ],
              24,
            ),
            M.brass,
            x * 0.758,
            -0.565,
            z,
          );
          b.rotation.z = (-x * Math.PI) / 2;
        }

      const rod = mesh(root, new T.CylinderGeometry(0.026, 0.026, 1.5, 32), M.steel, 0, HY, 0);
      rod.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const cap = mesh(
          root,
          turned(
            [
              [0, 0],
              [0.05, 0],
              [0.058, 0.012],
              [0.058, 0.04],
              [0.046, 0.056],
              [0.02, 0.062],
              [0, 0.062],
            ],
            40,
          ),
          M.brass,
          s * 0.765,
          HY,
          0,
        );
        cap.rotation.z = (-s * Math.PI) / 2;
      }

      const bb = new T.Group();
      bb.position.set(0, HY, 0);
      bb.rotation.x = -(BACKA - TAU) - 0.012;
      root.add(bb);
      mesh(bb, rbox(1.44, 1.0, 0.03, 0.05, 0.01), M.navy, 0, -0.06 - 0.5, 0.022);

      const loop = new T.TorusGeometry(0.08, 0.015, 12, 40, TAU * 0.86);
      loop.rotateZ(-Math.PI / 2 - TAU * 0.07);
      loop.rotateY(Math.PI / 2);
      for (const g0 of [-0.42, 0.3]) for (let i = 0; i < 4; i++) mesh(root, loop, M.brass, g0 + i * 0.04, HY, 0);

      const pips = (x, w, h, n, bump) => {
        for (let i = 0; i < 4; i++) {
          const cx = w / 2 + (i - 1.5) * 46,
            cy = h * 0.885;
          x.beginPath();
          x.arc(cx, cy, 11, 0, TAU);
          if (bump) {
            x.fillStyle = i < n ? '#a8a8a8' : '#9a9a9a';
            x.fill();
          } else if (i < n) {
            x.fillStyle = '#6d82e0';
            x.fill();
          } else {
            x.lineWidth = 3;
            x.strokeStyle = '#9aa5c8';
            x.stroke();
          }
        }
      };
      const holes = (x, w, h) => {
        x.fillStyle = '#0d1220';
        for (const g0 of [-0.42, 0.3])
          for (let i = 0; i < 4; i++) {
            const cx = w / 2 + ((g0 + i * 0.04) / LW) * w;
            x.beginPath();
            x.arc(cx, 9, 5.5, 0, TAU);
            x.fill();
          }
      };
      const dayMat = (n, day) =>
        paper(
          512,
          362,
          40 + n,
          (x, w, h, bump) => {
            if (!bump) {
              x.fillStyle = '#1f2a55';
              x.fillRect(0, 0, w, 66);
              x.fillStyle = '#2c3a72';
              x.fillRect(0, 62, w, 4);
              x.fillStyle = '#eef1ff';
              x.font = '500 34px "Geist Mono", monospace';
              x.textAlign = 'center';
              x.textBaseline = 'middle';
              x.fillText('DAY', w / 2, 37);
              x.fillStyle = '#1b2346';
              x.font = '440 196px Geist, sans-serif';
              x.fillText(String(day), w / 2, 194);
              x.fillStyle = 'rgba(27,35,70,.42)';
              for (let i = 0; i <= 24; i++) x.fillRect(w / 2 - 168 + i * 14, i % 6 ? 296 : 290, 2, i % 6 ? 8 : 14);
              const lg = x.createLinearGradient(0, 0, w, h);
              lg.addColorStop(0, 'rgba(255,244,222,.12)');
              lg.addColorStop(1, 'rgba(50,56,90,.16)');
              x.fillStyle = lg;
              x.fillRect(0, 66, w, h - 66);
              holes(x, w, h);
              const gr = x.createLinearGradient(0, h - 24, 0, h);
              gr.addColorStop(0, 'rgba(60,64,90,0)');
              gr.addColorStop(1, 'rgba(60,64,90,.18)');
              x.fillStyle = gr;
              x.fillRect(0, h - 24, w, 24);
            } else {
              x.fillStyle = '#b4b4b4';
              x.font = '440 196px Geist, sans-serif';
              x.textAlign = 'center';
              x.textBaseline = 'middle';
              x.filter = 'blur(2.5px)';
              x.fillText(String(day), w / 2, 194);
              x.filter = 'none';
              x.fillStyle = '#7a7a7a';
              x.fillRect(0, 0, w, 64);
            }
            pips(x, w, h, n, bump);
          },
          { base: [239, 234, 220], bump: 0.016 },
        );
      const backMat = paper(256, 180, 77, () => {});
      const NL = 4,
        NV = 22,
        leaves = [];
      for (let i = 0; i < NL; i++) {
        const g = leafSlab(LW, NV, 0.012),
          m = new T.Mesh(g, [
            dayMat(i + 1, o.day ? o.day - NL + 1 + i : i + 1),
            backMat,
            M.leafEdge || (M.leafEdge = new T.MeshStandardMaterial({ color: 0xb3ad9e, roughness: 0.9 })),
          ]);
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        const piv = new T.Group();
        piv.position.set(0, HY, 0);
        piv.add(m);
        root.add(piv);
        leaves.push({ g, m });
      }
      const al = new Float32Array(NV + 1);

      const herm = (x, y0, y1, m0, m1, w) => {
        const x2 = x * x,
          x3 = x2 * x;
        return (2 * x3 - 3 * x2 + 1) * y0 + (x3 - 2 * x2 + x) * w * m0 + (-2 * x3 + 3 * x2) * y1 + (x3 - x2) * w * m1;
      };
      const flipEase = (p) =>
        p < 0.72 ? herm(p / 0.72, 0, 0.58, 0, 0.55, 0.72) : herm((p - 0.72) / 0.28, 0.58, 1, 0.55, 0, 0.28);
      return {
        frame: { span: 1.36, cy: 0.1, tilt: 0.24, yaw: -0.4, foot: -0.775, footW: 1.62, footD: 0.88 },
        update(t, st) {
          root.rotation.y = 0.075 * Math.sin(t * 1.05 + 1.1) + 0.03 * Math.sin(t * 0.43);
          root.position.y = 0.014 * Math.sin(t * 1.3);

          const fl = st.flips || [],
            fd = 0.38,
            gap = 0.47,
            last = Math.max(fl.length ? fl[fl.length - 1] : -Infinity, (st.a ?? -Infinity) + 1.62);
          let flipped = 0;
          for (let i = 0; i < NL; i++) {
            const land = i < NL - 1 ? last - (NL - 2 - i) * gap : Infinity,
              p = clamp((t - (land - fd)) / fd);

            const restF = FRONT - i * 0.004,
              restB = BACKA - 0.006 - flipped * 0.004,
              offF = 0.012 + (NL - 1 - i) * 0.014,
              offB = -(0.012 + flipped * 0.014);
            if (p >= 1) flipped++;

            const e = p <= 0 ? 0 : p >= 1 ? 1 : flipEase(p);
            const root0 = lerp(restF, restB, e),
              lag = 0.95 * Math.sin(Math.PI * clamp(p * 1.05)) ** 1.15 * (1 - clamp(p)) ** 0.35,
              fl2 = 0;

            for (let j = 0; j <= NV; j++) {
              const s = j / NV;
              al[j] = clamp(root0 - lag * s ** 1.5 + fl2 * s ** 2, restF, restB);
            }
            leaves[i].g.userData.bend(al, LL, S0, lerp(offF, offB, sm(0.38, 0.62, e)));
          }
        },
      };
    },

    thread(root) {
      const FT = 0.69,
        FB = -0.69;
      const spool = new T.Group();
      root.add(spool);
      const flange = (y, s) => {
        const g = new T.Group();
        g.position.y = y;
        g.scale.y = s;
        spool.add(g);
        mesh(
          g,
          turned(
            [
              [0.085, 0],
              [0.6, 0],
              [0.632, 0.008],
              [0.652, 0.026],
              [0.652, 0.06],
              [0.632, 0.078],
              [0.6, 0.086],
              [0.25, 0.086],
              [0.215, 0.1],
              [0.085, 0.1],
            ],
            120,
          ),
          M.navyMetal,
        );
        mesh(
          g,
          turned(
            [
              [0.652, 0.022],
              [0.662, 0.026],
              [0.662, 0.06],
              [0.652, 0.064],
            ],
            120,
          ),
          M.gun,
        );
        fittings(g, new T.BoxGeometry(0.012, 0.034, 0.012), M.gun, 132, (p, i) => {
          const a = (i / 132) * TAU;
          p.position.set(Math.cos(a) * 0.664, 0.043, Math.sin(a) * 0.664);
          p.rotation.y = -a;
        });
        mesh(
          g,
          turned(
            [
              [0.05, 0.1],
              [0.11, 0.1],
              [0.122, 0.112],
              [0.122, 0.13],
              [0.105, 0.142],
              [0.05, 0.142],
            ],
            48,
          ),
          M.brass,
        );
        mesh(g, new T.CylinderGeometry(0.05, 0.05, 0.03, 24), M.ink, 0, 0.13, 0);

        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4;
          mesh(g, new T.CylinderGeometry(0.062, 0.062, 0.09, 32), M.ink, Math.cos(a) * 0.4, 0.045, Math.sin(a) * 0.4);
          mesh(
            g,
            new T.TorusGeometry(0.066, 0.008, 8, 36).rotateX(Math.PI / 2),
            M.steel,
            Math.cos(a) * 0.4,
            0.088,
            Math.sin(a) * 0.4,
          );
        }
        return g;
      };
      flange(FT, 1);
      flange(FB, -1);
      mesh(spool, new T.CylinderGeometry(0.2, 0.2, 1.4, 48), M.brass);

      const prof = [],
        R0 = 0.53,
        H = FT - 0.005;
      for (let i = 0; i <= 576; i++) {
        const y = -H + (i / 576) * 2 * H,
          u = y / H,
          bar = 0.016 * (1 - u * u),
          ridge = 0.0034 * Math.abs(Math.sin((i * Math.PI) / 8));
        prof.push([R0 + bar + ridge, y]);
      }
      const strands = canvasTex(1024, 512, (x, w, h) => {
        const r = prng(91);
        x.fillStyle = '#323c70';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) {
          const y = r() * h,
            l = 200 + r() * 400,
            x0 = r() * w;
          x.strokeStyle = `hsla(229, 30%, ${58 + r() * 18}%, ${0.35 + r() * 0.3})`;
          x.lineWidth = 1.2;
          x.beginPath();
          x.moveTo(x0, y);
          x.lineTo(x0 + l, y + l * 0.16);
          x.stroke();
        }
        for (let i = 0; i < 420; i++) {
          const y = r() * h,
            l = 300 + r() * 700,
            x0 = r() * w;
          x.strokeStyle = `hsla(229, ${20 + r() * 16}%, ${32 + r() * 14}%, ${0.16 + r() * 0.18})`;
          x.lineWidth = 1.8 + r() * 1.6;
          x.beginPath();
          x.moveTo(x0, y);
          x.lineTo(x0 + l, y + l * 0.035);
          x.stroke();
        }
      });
      strands.wrapS = T.RepeatWrapping;
      late.push(strands);
      const threadMat = new T.MeshPhysicalMaterial({
        color: 0xd6d9ec,
        map: strands,
        roughness: 0.52,
        metalness: 0,
        sheen: 0.4,
        sheenColor: new T.Color(0xb4c2ff),
        sheenRoughness: 0.35,
        clearcoat: 0.12,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.55,
      });
      mesh(spool, turned(prof, 160), threadMat);

      const twist = canvasTex(256, 64, (x, w, h) => {
        x.fillStyle = '#343f74';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(132,148,214,.55)';
        x.lineWidth = 6;
        for (let i = -8; i < 24; i++) {
          x.beginPath();
          x.moveTo(i * 16, 0);
          x.lineTo(i * 16 + 34, h);
          x.stroke();
        }
      });
      twist.wrapS = twist.wrapT = T.RepeatWrapping;
      twist.repeat.set(70, 1);
      late.push(twist);
      const SEGS = 260,
        TR = 0.0088,
        loose = new T.Mesh(
          liveTube(SEGS, 10),
          new T.MeshStandardMaterial({ map: twist, color: 0xe6eaff, roughness: 0.48, metalness: 0, envMapIntensity: 0.32 }),
        );
      loose.castShadow = true;
      loose.frustumCulled = false;
      loose.material.userData.i3rim = true;
      root.add(loose);

      const shade = new T.Mesh(
        liveTube(SEGS, 6),
        new T.MeshBasicMaterial({ color: 0x02040c, transparent: true, opacity: 0.5, depthWrite: false }),
      );
      shade.frustumCulled = false;
      shade.castShadow = false;
      shade.material.userData.i3rim = true;
      root.add(shade);

      const FY = -0.79 + TR,
        onW = (a, y) => {
          const u = y / H,
            rr = R0 + 0.016 * (1 - u * u) + TR * 0.9;
          return new T.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
        };

      const key = [
        onW(2.45, 0.42),
        onW(2.1, 0.4),
        onW(1.75, 0.38),
        onW(1.4, 0.36),
        onW(1.15, 0.345),
        new T.Vector3(0.43, 0.32, 0.43),
        new T.Vector3(0.62, 0.27, 0.34),
        new T.Vector3(0.75, 0.13, 0.28),
        new T.Vector3(0.8, -0.12, 0.27),
        new T.Vector3(0.81, -0.4, 0.28),
        new T.Vector3(0.8, -0.62, 0.3),
        new T.Vector3(0.81, FY + 0.035, 0.35),
        new T.Vector3(0.84, FY, 0.44),
        new T.Vector3(0.9, FY, 0.58),
        new T.Vector3(0.84, FY, 0.76),
        new T.Vector3(0.66, FY, 0.84),
        new T.Vector3(0.5, FY, 0.77),
        new T.Vector3(0.37, FY, 0.8),
        new T.Vector3(0.28, FY, 0.9),
      ];
      const curve = new T.CatmullRomCurve3(key, false, 'centripetal', 0.5),
        base = curve.getSpacedPoints(SEGS),
        LEN = curve.getLength();
      const IP = base.findIndex((v) => Math.hypot(v.x, v.z) > R0 + 0.06);
      let IC = base.findIndex((v, i) => i > IP && v.y < FY + 0.004);
      if (IC < 0) IC = SEGS;
      const P = base.map((v) => v.clone()),
        SP = base.map((v) => v.clone());
      const pullDir = new T.Vector3(0.85, 0, 0.3).normalize();
      return {
        frame: { span: 1.14, cy: -0.06, tilt: 0.3, yaw: -0.34, foot: -0.79, footW: 1.5, footD: 1.3 },
        update(t, st) {
          const from = st.from ?? -Infinity,
            k = eoc(clamp((t - from) / 1.2)),
            l0 = 0.12,
            ell = l0 + (1 - l0) * k;
          root.rotation.y = 0.07 * Math.sin(t * 0.95 + 2) + 0.03 * Math.sin(t * 0.41);
          const n = Math.min(SEGS, Math.round(IC + (SEGS - IC) * ell));
          spool.rotation.y = -0.6 - ((((ell - l0) * (SEGS - IC)) / SEGS) * LEN * 1.4) / R0 + 0.05 * Math.sin(t * 0.6);
          const x1 = clamp((t - from) / 1.2),
            pull = t > from ? (1 - x1) ** 2 * sm(0, 0.12, t - from) : 0;
          const sw = 0.4 * Math.sin(t * 1.5) * (0.4 + 0.6 * (1 - k)) + 1.3 * settle(t - from - 0.75, 6.2, 2.6);
          for (let i = 0; i <= SEGS; i++) {
            const w = i > IP && i < IC ? Math.sin((Math.PI * (i - IP)) / (IC - IP)) ** 1.2 : 0,
              b = base[i];
            P[i].set(
              b.x + (sw * 0.04 + pull * 0.2 * pullDir.x) * w,
              b.y + pull * 0.02 * w,
              b.z + (sw * 0.03 + pull * 0.2 * pullDir.z) * w,
            );
          }
          loose.geometry.userData.write(P.slice(0, n + 1), (s) => TR * (s > 0.97 ? lerp(1, 0.45, (s - 0.97) / 0.03) : 1));
          const f0 = Math.max(0, IC - 6),
            m = n - f0;
          if (m >= 2) {
            for (let i = 0; i <= m; i++) {
              const q = P[f0 + i];
              SP[i].set(q.x + 0.014, -0.79 + 0.0015, q.z - 0.008);
            }
            shade.geometry.userData.write(
              SP.slice(0, m + 1),
              (s) => 0.017 * Math.min(1, s * 8) * (s > 0.97 ? lerp(1, 0.5, (s - 0.97) / 0.03) : 1),
            );
            shade.visible = true;
          } else shade.visible = false;
        },
      };
    },

    counter(root, o = {}) {
      const body = new T.Group();
      root.add(body);
      const cw = mesh(
        body,
        turned(
          [
            [0.02, -0.21],
            [0.66, -0.21],
            [0.77, -0.18],
            [0.835, -0.1],
            [0.85, 0.02],
            [0.836, 0.08],
            [0.8, 0.12],
            [0.745, 0.13],
            [0.722, 0.104],
            [0.718, 0.05],
            [0.7, 0.03],
            [0.7, -0.16],
            [0.02, -0.16],
          ],
          128,
        ),
        M.gun,
      );
      cw.rotation.x = Math.PI / 2;
      const r1 = mesh(body, new T.TorusGeometry(0.836, 0.022, 12, 128), M.silver, 0, 0, 0.05);

      const faceTex = canvasTex(1024, 1024, (x, w, h) => {
        const img = x.createImageData(w, h),
          d = img.data,
          r = prng(91);
        for (let y = 0; y < h; y++)
          for (let xx = 0; xx < w; xx++) {
            const dx = xx - 511.5,
              dy = y - 511.5,
              a = Math.atan2(dy, dx),
              rr = Math.hypot(dx, dy);
            const l =
              6 * (0.5 + 0.5 * Math.cos(2 * a - 0.66)) + 4 * (0.5 + 0.5 * Math.cos(rr * 0.55 + 0.7 * Math.sin(12 * a))) + 3 * r();
            const o = (y * w + xx) * 4;
            d[o] = 180 + l;
            d[o + 1] = 176 + l;
            d[o + 2] = 162 + l;
            d[o + 3] = 255;
          }
        x.putImageData(img, 0, 0);
        x.translate(w / 2, h / 2);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU,
            big = i % 5 === 0;
          x.save();
          x.rotate(a);
          x.fillStyle = big ? '#2b2f33' : 'rgba(60,64,66,.75)';
          x.fillRect(-(big ? 4 : 1.8), -490, big ? 8 : 3.6, big ? 40 : 22);
          x.restore();
        }
        x.fillStyle = '#33373a';
        x.font = '500 44px "Geist Mono", monospace';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText([...String(o.label || 'prompts').toUpperCase()].join(' '), 0, 262);
        x.fillStyle = '#4a5fd0';
        x.beginPath();
        x.arc(0, 322, 8, 0, TAU);
        x.fill();
      });
      late.push(faceTex);
      const faceShape = new T.Shape();
      faceShape.absarc(0, 0, 0.72, 0, TAU, false);
      faceShape.holes.push(rrect(0.96, 0.3, 0.05, 0, 0.1, T.Path));
      const faceG = new T.ShapeGeometry(faceShape, 64),
        fp = faceG.attributes.position,
        fuv = faceG.attributes.uv;
      for (let i = 0; i < fp.count; i++) fuv.setXY(i, fp.getX(i) / 1.44 + 0.5, fp.getY(i) / 1.44 + 0.5);
      mesh(body, faceG, new T.MeshStandardMaterial({ map: faceTex, metalness: 0.3, roughness: 0.48 }), 0, 0, 0.052);
      mesh(body, new T.TorusGeometry(0.706, 0.013, 10, 128), M.brass, 0, 0, 0.058);
      const plate = rrect(1.16, 0.5, 0.16);
      plate.holes.push(rrect(0.96, 0.3, 0.05, 0, 0, T.Path));
      mesh(body, extrude(plate, 0.018, 0.008, 3), M.navy, 0, 0.1, 0.064);
      mesh(body, new T.CircleGeometry(0.7, 64), M.ink, 0, 0, -0.03);

      const strip = canvasTex(2048, 220, (x, w, h) => {
        x.fillStyle = '#ecebe2';
        x.fillRect(0, 0, w, h);
        const r = prng(3);
        for (let i = 0; i < 6000; i++) {
          x.fillStyle = r() > 0.5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.45)';
          x.fillRect(r() * w, r() * h, 1.6, 1.6);
        }
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        for (let d = 0; d < 10; d++) {
          x.save();
          x.translate((1 - (d + 0.5) / 10) * w, h / 2);
          x.rotate(Math.PI / 2);
          x.fillStyle = '#0f1629';
          x.font = '600 176px Geist, sans-serif';
          x.fillText(String(d), 0, 12);
          x.restore();
        }
      });
      strip.wrapS = T.RepeatWrapping;
      late.push(strip);

      const smear = (len) => {
        const tx = canvasTex(2048, 220, (x, w, h) => {
          const src = strip.image,
            n = 24;
          x.globalAlpha = 1;
          x.drawImage(src, 0, 0);
          x.globalAlpha = (1 / n) * 1.6;
          for (let q = 0; q < n; q++) {
            const dx = (q / (n - 1) - 0.5) * len;
            x.drawImage(src, dx, 0);
            x.drawImage(src, dx + w, 0);
            x.drawImage(src, dx - w, 0);
          }
          x.globalAlpha = 1;
        });
        tx.wrapS = T.RepeatWrapping;
        late.push(tx);
        return tx;
      };
      const BL = [strip, smear(130), smear(420)];
      const drums = [],
        ARC = 0.9,
        VIS = 1.55;
      for (let i = 0; i < 3; i++) {
        const set = BL.map((src) => {
          const tx = src.clone();
          tx.wrapS = T.RepeatWrapping;
          tx.repeat.set(VIS / 10, 1);
          tx.needsUpdate = true;
          const rp = src.userData.repaint;
          src.userData.repaint = () => {
            rp();
            tx.needsUpdate = true;
          };
          return tx;
        });
        const m = new T.MeshPhysicalMaterial({
          map: set[0],
          roughness: 0.4,
          metalness: 0,
          clearcoat: 0.5,
          clearcoatRoughness: 0.25,
        });
        const g = new T.CylinderGeometry(0.5, 0.5, 0.296, 72, 1, true, -ARC / 2, ARC);
        g.rotateZ(Math.PI / 2);
        mesh(body, g, m, (i - 1) * 0.312, 0.1, 0.036 - 0.5);
        drums.push({ set, m });
      }
      for (const x of [-0.156, 0.156]) mesh(body, new T.BoxGeometry(0.018, 0.33, 0.06), M.gun, x, 0.1, 0.0);

      const bz = rrect(1.08, 0.42, 0.11);
      bz.holes.push(rrect(0.96, 0.3, 0.05, 0, 0, T.Path));
      mesh(body, extrude(bz, 0.04, 0.016, 4), M.gun, 0, 0.1, 0.09);
      const gl = mesh(body, rbox(0.98, 0.32, 0.03, 0.06, 0.01), glass({ thickness: 0.03, rim: 0.9 }), 0, 0.1, 0.08);
      gl.castShadow = false;

      for (const x of [-0.46, 0.46]) {
        const s = mesh(body, new T.SphereGeometry(1, 20, 10), M.steel, x, -0.3, 0.062);
        s.scale.set(0.034, 0.034, 0.014);
        const sl = mesh(body, new T.BoxGeometry(0.044, 0.006, 0.006), M.ink, x, -0.3, 0.075);
        sl.rotation.z = x > 0 ? 0.6 : -0.4;
      }

      const cry = mesh(body, new T.SphereGeometry(1, 96, 24, 0, TAU, 0, Math.PI / 2), crystal({ opacity: 0.22 }), 0, 0, 0.11);
      cry.scale.set(0.735, 0.07, 0.735);
      cry.rotation.x = Math.PI / 2;
      cry.castShadow = false;
      cry.renderOrder = 3;

      const streak = (r0, a0, a1, w, op) => {
        const g = new T.RingGeometry(r0 - w, r0, 64, 1, a0, a1 - a0);
        const m = new T.Mesh(
          g,
          new T.MeshBasicMaterial({ color: 0xeef3ff, transparent: true, opacity: op, depthWrite: false, toneMapped: false }),
        );
        m.position.z = 0.186;
        m.renderOrder = 4;
        m.castShadow = false;
        m.userData.noShadow = true;
        body.add(m);
        m.material.userData.i3rim = true;
        return m;
      };
      streak(0.62, 1.95, 2.75, 0.05, 0.16);
      streak(0.66, -0.85, -0.35, 0.014, 0.28);

      const crown = new T.Group();
      body.add(crown);
      mesh(
        body,
        turned(
          [
            [0.075, 0.835],
            [0.105, 0.835],
            [0.11, 0.85],
            [0.11, 0.9],
            [0.075, 0.9],
          ],
          48,
        ),
        M.silver,
      );
      mesh(
        crown,
        turned(
          [
            [0, 0.9],
            [0.052, 0.9],
            [0.052, 0.98],
            [0.0, 0.98],
          ],
          32,
        ),
        M.steel,
      );
      mesh(
        crown,
        turned(
          [
            [0.03, 0.97],
            [0.13, 0.975],
            [0.142, 0.99],
            [0.142, 1.05],
            [0.13, 1.066],
            [0.08, 1.07],
            [0.0, 1.07],
          ],
          64,
        ),
        M.silver,
      );
      fittings(crown, new T.CylinderGeometry(0.009, 0.009, 0.064, 6), M.steel, 28, (p, i) => {
        const a = (i / 28) * TAU;
        p.position.set(Math.cos(a) * 0.142, 1.02, Math.sin(a) * 0.142);
      });
      mesh(
        crown,
        turned(
          [
            [0, 1.068],
            [0.06, 1.068],
            [0.05, 1.086],
            [0, 1.09],
          ],
          32,
        ),
        M.brass,
      );

      const knob = new T.Group();
      knob.position.set(0.86, 0.32, -0.05);
      knob.rotation.z = -Math.PI / 2 + 0.38;
      body.add(knob);
      mesh(
        knob,
        turned(
          [
            [0, -0.12],
            [0.05, -0.12],
            [0.056, -0.1],
            [0.05, -0.075],
            [0.03, -0.065],
            [0.03, -0.03],
            [0.036, -0.03],
            [0.03, 0],
            [0, 0],
          ],
          32,
        ),
        M.steel,
      );
      mesh(
        knob,
        turned(
          [
            [0, 0],
            [0.07, 0],
            [0.078, 0.012],
            [0.078, 0.07],
            [0.066, 0.082],
            [0, 0.082],
          ],
          40,
        ),
        M.silver,
      );
      fittings(knob, new T.CylinderGeometry(0.006, 0.006, 0.05, 6), M.steel, 20, (p, i) => {
        const a = (i / 20) * TAU;
        p.position.set(Math.cos(a) * 0.078, 0.042, Math.sin(a) * 0.078);
      });
      mesh(
        knob,
        turned(
          [
            [0, 0.082],
            [0.05, 0.082],
            [0.04, 0.096],
            [0, 0.1],
          ],
          32,
        ),
        M.brass,
      );

      mesh(
        body,
        turned(
          [
            [0, -0.82],
            [0.07, -0.82],
            [0.082, -0.85],
            [0.06, -0.88],
            [0.045, -0.9],
            [0, -0.9],
          ],
          40,
        ),
        M.silver,
      );
      mesh(body, new T.TorusGeometry(0.06, 0.018, 12, 40), M.silver, 0, -0.935, 0);
      const ring = mesh(body, new T.TorusGeometry(0.22, 0.04, 24, 96), M.silver, 0, -1.17, 0);
      ring.rotation.y = Math.PI / 2;
      return {
        frame: { span: 1.32, cy: -0.1, tilt: 0.12, yaw: -0.36, foot: -1.41, footW: 0.7, footD: 0.1 },
        update(t, st) {
          root.rotation.y = 0.1 * Math.sin(t * 0.5 + 0.3);
          root.rotation.z = 0.035 * Math.sin(t * 0.41);

          const target = +(st.value || 0),
            at = Math.max(st.at ?? -Infinity, (st.a ?? -Infinity) + 1.3),
            dur = 1.05,
            u = clamp((t - (at - dur)) / dur);
          const val = (tt) => {
            const uu = clamp((tt - (at - dur)) / dur),
              c = target * (1 - (1 - mj(uu) ** 0.62) ** 1.3),
              ones = c % 10,
              tens = Math.floor(c / 10) + Math.max(0, ones - 9),
              hund = Math.floor(tens / 10) + Math.max(0, (tens % 10) - 9);
            return [hund, tens, c];
          };
          const det = 0.3 * settle(t - at, 22, 6.5),
            now = val(t),
            prev = val(t - 1 / 60);
          [now[0] % 10, now[1] % 10, (now[2] % 10) + det].forEach((v, i) => {
            const rate = Math.abs(now[i] - prev[i]),
              tx = drums[i].set[rate < 0.3 ? 0 : rate < 1.3 ? 1 : 2];
            if (drums[i].m.map !== tx) {
              drums[i].m.map = tx;
            }
            for (const x of drums[i].set) x.offset.x = 1 - (v + 0.5) / 10 - VIS / 20;
          });

          let press = 0;
          for (let q = 0; q < 6; q++) {
            const c0 = at - dur + q * 0.13,
              w = clamp((t - c0) / 0.1);
            press = Math.max(press, Math.sin(Math.PI * w));
          }
          crown.position.y = -0.045 * press;
        },
      };
    },

    html(root) {
      const W = 1.16,
        H = 1.48,
        D = 0.07,
        C = 0.32;
      const sheet = new T.Group();
      sheet.rotation.x = -0.04;
      root.add(sheet);
      const s = new T.Shape(),
        x0 = -W / 2,
        y0 = -H / 2,
        x1 = W / 2,
        y1 = H / 2,
        r = 0.06;
      s.moveTo(x0 + r, y0);
      s.lineTo(x1 - r, y0);
      s.quadraticCurveTo(x1, y0, x1, y0 + r);
      s.lineTo(x1, y1 - C);
      s.lineTo(x1 - C, y1);
      s.lineTo(x0 + r, y1);
      s.quadraticCurveTo(x0, y1, x0, y1 - r);
      s.lineTo(x0, y0 + r);
      s.quadraticCurveTo(x0, y0, x0 + r, y0);
      mesh(sheet, extrude(s, D - 0.03, 0.015, 4), M.coolPlate);

      const fg = new T.BufferGeometry(),
        NS = 14,
        fpos = [],
        fidx = [];
      for (let i = 0; i <= NS; i++) for (let j = 0; j <= NS - i; j++) fpos.push(i / NS, j / NS, 0);
      let q = 0;
      const rowStart = [];
      for (let i = 0; i <= NS; i++) {
        rowStart.push(q);
        q += NS - i + 1;
      }
      for (let i = 0; i < NS; i++)
        for (let j = 0; j < NS - i; j++) {
          const A = rowStart[i] + j,
            B = rowStart[i + 1] + j;
          fidx.push(A, B, A + 1);
          if (j < NS - i - 1) fidx.push(A + 1, B, B + 1);
        }
      const fp = new Float32Array(fpos.length);
      for (let k = 0; k < fpos.length; k += 3) {
        const u = fpos[k],
          v = fpos[k + 1];
        fp[k] = x1 - C + u * C;
        fp[k + 1] = y1 - u * C - v * C;
        fp[k + 2] = D / 2 + 0.006 + 0.11 * v * v + 0.03 * u * v;
      }
      fg.setAttribute('position', new T.BufferAttribute(fp, 3));
      fg.setIndex(fidx);
      fg.computeVertexNormals();
      const flapM = M.polish.clone();
      flapM.side = T.DoubleSide;
      flapM.onBeforeCompile = M.polish.onBeforeCompile;
      flapM.customProgramCacheKey = M.polish.customProgramCacheKey;
      mesh(sheet, fg, flapM);

      const plate = new T.Group();
      plate.position.set(-0.12, y1 - 0.14, D / 2 + 0.008);
      sheet.add(plate);
      mesh(plate, rbox(0.74, 0.12, 0.022, 0.04, 0.008), M.polish);
      for (let i = 0; i < 3; i++)
        mesh(plate, rbox(0.42 - i * 0.12, 0.012, 0.006, 0.006, 0.002), M.gun, -0.02 - i * 0.06, 0.03 - i * 0.03, 0.012);
      for (const x of [-0.31, 0.31]) {
        const sc = mesh(
          plate,
          turned(
            [
              [0, 0],
              [0.026, 0],
              [0.028, 0.006],
              [0.02, 0.012],
              [0, 0.014],
            ],
            24,
          ),
          M.brass,
          x,
          0,
          0.01,
        );
        sc.rotation.x = Math.PI / 2;
        const sl = mesh(plate, new T.BoxGeometry(0.034, 0.005, 0.005), M.ink, x, 0, 0.025);
        sl.rotation.z = x > 0 ? 0.5 : -0.4;
      }

      const panel = new T.Group();
      panel.position.set(0, -0.12, D / 2);
      sheet.add(panel);
      mesh(panel, rbox(0.96, 1.02, 0.02, 0.07, 0.006), M.polish, 0, 0, -0.004);
      mesh(panel, rbox(0.92, 0.98, 0.02, 0.06, 0.008), M.navy, 0, 0, 0.002);

      const glyph = new T.Group();
      glyph.position.set(0, 0.2, 0.016);
      panel.add(glyph);
      const iv = M.ivoryEnamel || (M.ivoryEnamel = enamel(0xcdc9bb, { metalness: 0.1, roughness: 0.3 }));
      const th = 0.07,
        ed = 0.016,
        L0 = new T.Group(),
        R0 = new T.Group(),
        SL = new T.Group();
      mesh(L0, capsule(-0.3, 0, -0.12, 0.19, th, ed, 0.005), iv);
      mesh(L0, capsule(-0.3, 0, -0.12, -0.19, th, ed, 0.005), iv);
      mesh(R0, capsule(0.3, 0, 0.12, 0.19, th, ed, 0.005), iv);
      mesh(R0, capsule(0.3, 0, 0.12, -0.19, th, ed, 0.005), iv);
      const SLin = new T.Group();
      SL.rotation.z = -Math.atan2(0.13, 0.5);
      SL.add(SLin);
      mesh(SLin, capsule(0, 0.258, 0, -0.258, th * 0.9, ed, 0.005), M.peri);
      glyph.add(L0, R0, SL);

      const lines = [
        [0, 0.58, iv],
        [0.09, 0.36, M.peri],
        [0.09, 0.48, M.silver],
        [0.18, 0.26, M.peri],
        [0, 0.4, iv],
      ];
      const codeBars = lines.map(([ind, len, mat], i) => {
        const g = new T.Group();
        g.position.set(-0.36 + ind, -0.13 - i * 0.075, 0.014);
        panel.add(g);
        mesh(g, capsule(0, 0, len, 0, 0.03, 0.008, 0.003), mat);
        return { g, len };
      });
      const caret = mesh(panel, rbox(0.022, 0.062, 0.014, 0.006, 0.004), M.periLit, 0, -0.13 - 4 * 0.075, 0.016);

      mesh(root, rbox(1.06, 0.15, 0.5, 0.075, 0.03), M.navy, 0, -0.86, 0);
      mesh(root, rbox(0.98, 0.022, 0.42, 0.06, 0.008), M.polish, 0, -0.776, 0);
      for (const z of [-1, 1]) mesh(root, rbox(0.64, 0.13, 0.05, 0.02, 0.012), M.gun, 0, -0.71, z * 0.06);
      for (const x of [-0.22, 0.22]) {
        const sc = mesh(
          root,
          turned(
            [
              [0, 0],
              [0.026, 0],
              [0.028, 0.006],
              [0.02, 0.012],
              [0, 0.014],
            ],
            24,
          ),
          M.brass,
          x,
          -0.7,
          0.086,
        );
        sc.rotation.x = Math.PI / 2;
      }
      for (const x of [-0.36, 0.36]) {
        const sc = mesh(
          root,
          turned(
            [
              [0, 0],
              [0.032, 0],
              [0.034, 0.006],
              [0.026, 0.014],
              [0, 0.016],
            ],
            24,
          ),
          M.brass,
          x,
          -0.86,
          0.25,
        );
        sc.rotation.x = Math.PI / 2;
        const sl = mesh(root, new T.BoxGeometry(0.04, 0.006, 0.006), M.ink, x, -0.86, 0.266);
        sl.rotation.z = x > 0 ? 0.5 : -0.3;
      }
      for (const [x, z] of [
        [-0.42, -0.17],
        [0.42, -0.17],
        [-0.42, 0.17],
        [0.42, 0.17],
      ])
        mesh(
          root,
          turned(
            [
              [0, -0.935],
              [0.04, -0.935],
              [0.046, -0.95],
              [0, -0.955],
            ],
            24,
          ),
          M.brass,
          x,
          0,
          z,
        );
      return {
        frame: { span: 0.98, cy: 0.0, tilt: 0.14, yaw: -0.42, foot: -0.955, footW: 1.1, footD: 0.5 },
        update(t, st) {
          root.rotation.y = 0.13 * Math.sin(t * 0.55 + 0.4);
          sheet.position.y = 0.004 * Math.sin(t * 0.9);
          const a = st.a ?? -Infinity;

          const g = eob(mj(clamp((t - a - 0.15) / 0.55)), 1.6),
            sl = mj(clamp((t - a - 0.4) / 0.42));
          const gc = Math.max(0.001, g);
          L0.position.x = -0.05 * (1 - Math.min(1, gc));
          R0.position.x = 0.05 * (1 - Math.min(1, gc));
          L0.scale.setScalar(gc);
          R0.scale.setScalar(gc);
          L0.visible = R0.visible = g > 0.002;
          SL.visible = sl > 0.002;
          SLin.scale.set(Math.min(1, 0.4 + sl), Math.max(0.001, sl), 1);
          let lastEnd = -1;
          codeBars.forEach((c, i) => {
            const p = mj(clamp((t - a - 0.6 - i * 0.12) / 0.4));
            c.g.scale.set(Math.max(0.001, p), Math.max(0.001, Math.min(1, p * 4)), 1);
            c.g.visible = p > 0.002;
            if (p > 0.002) lastEnd = i;
          });
          const cEnd = codeBars[codeBars.length - 1],
            done = t - a - 0.6 - 4 * 0.12 - 0.4;
          caret.position.x = cEnd.g.position.x + cEnd.len * cEnd.g.scale.x + 0.04;
          const blink = done < 0 ? (lastEnd === codeBars.length - 1 ? 1 : 0) : 0.5 + 0.5 * Math.cos(Math.PI * 2 * (done / 1.0));
          caret.scale.set(1, Math.max(0.001, sm(0.2, 0.8, blink)), 1);
          caret.visible = blink > 0.05;
        },
      };
    },

    hourglass(root) {
      const plate = (y, s) => {
        const g = new T.Group();
        g.position.y = y;
        g.scale.set(0.88, s, 0.88);
        root.add(g);
        mesh(
          g,
          turned(
            [
              [0, 0],
              [0.56, 0],
              [0.61, 0.008],
              [0.636, 0.03],
              [0.636, 0.062],
              [0.62, 0.075],
              [0.585, 0.078],
              [0.575, 0.092],
              [0.52, 0.1],
              [0.46, 0.1],
              [0.44, 0.112],
              [0, 0.112],
            ],
            128,
          ),
          M.navyDeep || (M.navyDeep = enamel(0x0a1024, { metalness: 0.55, roughness: 0.34, env: 0.2, clearcoat: 0.4, ccr: 0.2 })),
        );
        mesh(g, new T.TorusGeometry(0.58, 0.006, 8, 128).rotateX(Math.PI / 2), M.brass, 0, 0.082, 0);
        mesh(g, new T.TorusGeometry(0.637, 0.012, 10, 128).rotateX(Math.PI / 2), M.steel, 0, 0.046, 0);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU + 0.5 + Math.PI / 3;
          mesh(
            g,
            turned(
              [
                [0, 0.1],
                [0.05, 0.1],
                [0.052, 0.11],
                [0.04, 0.124],
                [0, 0.128],
              ],
              32,
            ),
            M.brass,
            (Math.cos(a) * 0.5) / 0.88,
            0,
            (Math.sin(a) * 0.5) / 0.88,
          );
        }
        return g;
      };
      plate(-0.9, 1);
      plate(0.9, -1);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.5;
        mesh(
          root,
          turned(
            [
              [0.0, -0.9],
              [0.06, -0.9],
              [0.064, -0.93],
              [0.05, -0.97],
              [0.0, -0.985],
            ],
            24,
          ),
          M.brass,
          Math.cos(a) * 0.46,
          0,
          Math.sin(a) * 0.46,
        );
      }
      const fin = mesh(
        root,
        turned(
          [
            [0, 1.0],
            [0.1, 1.0],
            [0.11, 1.03],
            [0.06, 1.07],
            [0.03, 1.12],
            [0.0, 1.13],
          ],
          48,
        ),
        M.brass,
      );
      fin.castShadow = false;
      const postP = [
        [0.0, -0.78],
        [0.034, -0.78],
        [0.046, -0.75],
        [0.03, -0.71],
        [0.024, -0.5],
        [0.04, -0.46],
        [0.024, -0.42],
        [0.021, 0],
        [0.024, 0.42],
        [0.04, 0.46],
        [0.024, 0.5],
        [0.03, 0.71],
        [0.046, 0.75],
        [0.034, 0.78],
        [0, 0.78],
      ];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.5 + Math.PI / 3;
        mesh(root, turned(postP, 32), M.brass, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      }
      const gp = [];
      for (let i = 0; i <= 80; i++) {
        const y = -0.78 + (i / 80) * 1.56,
          u = Math.abs(y) / 0.78;
        gp.push([0.048 + 0.33 * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.5) ** 1.5 * (1 - 0.3 * u ** 8), y]);
      }
      const gl = mesh(root, turned(gp, 96), glass({ thickness: 0.05, rim: 0.85, side: T.DoubleSide, att: 3 }));
      gl.castShadow = false;
      gl.renderOrder = 2;
      const sandTex = canvasTex(512, 512, (x, w, h) => {
        x.fillStyle = '#cfc6ad';
        x.fillRect(0, 0, w, h);
        const r = prng(17);
        for (let i = 0; i < 11000; i++) {
          const v = 130 + r() * 110;
          x.fillStyle = `rgba(${v + 14},${v + 4},${v - 22},.9)`;
          x.beginPath();
          x.arc(r() * w, r() * h, 0.7 + r() * 1.4, 0, TAU);
          x.fill();
        }
      });
      sandTex.wrapS = sandTex.wrapT = T.RepeatWrapping;
      sandTex.repeat.set(3, 1.5);
      const sandMat = new T.MeshStandardMaterial({
        map: sandTex,
        bumpMap: sandTex,
        bumpScale: 0.006,
        roughness: 0.92,
        metalness: 0,
        emissive: new T.Color(0x1a1a24),
        emissiveIntensity: 0.3,
      });
      const topPile = mesh(root, new T.BufferGeometry(), sandMat),
        botPile = mesh(root, new T.BufferGeometry(), sandMat);
      const rAt = (y) => {
        const u = Math.abs(y) / 0.78;
        return 0.048 + 0.33 * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.5) ** 1.5 * (1 - 0.3 * u ** 8) - 0.012;
      };
      const NG = 150,
        grains = new T.InstancedMesh(
          new T.IcosahedronGeometry(1, 1),
          new T.MeshStandardMaterial({
            color: 0xe0d4b4,
            emissive: new T.Color(0x2a2618),
            emissiveIntensity: 0.4,
            roughness: 0.6,
          }),
          NG,
        );
      grains.frustumCulled = false;
      root.add(grains);
      const gr = prng(31),
        gseed = Array.from({ length: NG }, () => [gr(), gr() * TAU, 0.75 + gr() * 0.5, gr()]),
        o3 = new T.Object3D();
      const core = mesh(
        root,
        new T.CylinderGeometry(0.009, 0.011, 1, 12, 1, true),
        new T.MeshStandardMaterial({
          color: 0xd9ccaa,
          emissive: new T.Color(0x2a2618),
          emissiveIntensity: 0.4,
          roughness: 0.7,
          transparent: true,
          opacity: 0.92,
        }),
      );
      core.castShadow = false;

      const NT = 20,
        RI = 0.4,
        RO = 0.497,
        CW = 1024,
        ringC = document.createElement('canvas');
      ringC.width = ringC.height = CW;
      const rctx = ringC.getContext('2d'),
        ringTx = new T.CanvasTexture(ringC);
      ringTx.encoding = T.sRGBEncoding;
      ringTx.anisotropy = 8;
      const cDark = new T.Color(0x2a3148),
        cLit = new T.Color(0x9fb0ff),
        cTmp = new T.Color();
      let ringKey = '';
      const paintRing = (fills) => {
        const key = fills.map((f) => Math.round(f * 40)).join(',');
        if (key === ringKey) return;
        ringKey = key;
        const sc = CW / (2 * RO),
          c0 = CW / 2;
        rctx.clearRect(0, 0, CW, CW);
        rctx.lineCap = 'butt';
        for (let i = 0; i < NT; i++) {
          const a = Math.PI / 2 + 0.3 + 0.98 - (i / (NT - 1)) * 1.96,
            big = i % 5 === 4,
            r0 = (big ? RI + 0.004 : RI + 0.03) * sc,
            r1 = (RO - 0.008) * sc;
          cTmp.copy(cDark).lerp(cLit, fills[i]);
          rctx.strokeStyle = '#' + cTmp.getHexString();
          rctx.lineWidth = big ? 9 : 6;
          rctx.beginPath();
          rctx.moveTo(c0 + Math.cos(a) * r0, c0 + Math.sin(a) * r0);
          rctx.lineTo(c0 + Math.cos(a) * r1, c0 + Math.sin(a) * r1);
          rctx.stroke();
        }
        ringTx.needsUpdate = true;
      };
      const ringM = new T.MeshStandardMaterial({
        map: ringTx,
        transparent: true,
        roughness: 0.3,
        metalness: 0.1,
        emissive: new T.Color(0xffffff),
        emissiveMap: ringTx,
        emissiveIntensity: 0.35,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      ringM.userData.i3rim = true;
      const ring = new T.Mesh(new T.RingGeometry(RI, RO, 160, 1).rotateX(-Math.PI / 2), ringM);
      ring.position.y = -0.7995;
      ring.renderOrder = 1;
      root.add(ring);
      paintRing(new Array(NT).fill(0));
      const lathe = (geo, prof) => {
        const g = turned(prof, 64);
        geo.copy(g);
        g.dispose();
      };
      return {
        frame: { span: 1.12, cy: 0.02, tilt: 0.34, yaw: 0.0, foot: -0.985, footW: 1.3, footD: 1.27 },
        update(t, st) {
          const a = st.a ?? -Infinity,
            land = st.at ?? a + 2.6,
            u = clamp((t - (a + 0.12)) / (land - a - 0.12));

          root.rotation.y = 0.12 + 0.36 * mj(u) + 0.06 * Math.sin(t * 0.7);
          root.rotation.z = 0.022 * settle(t - land, 8, 3.2);
          const hours = 20 * mj(u) ** 0.8;
          paintRing(Array.from({ length: NT }, (_, i) => sm(0, 1, (hours - i) / 1.2 + 0.25)));
          ringM.emissiveIntensity = 0.3 + 0.35 * Math.exp(-Math.max(0, t - land) * 4) * (t >= land ? 1 : 0);

          const trick = Math.max(0, t - land) * 0.004,
            run = clamp(0.9 * mj(u) ** 0.8 + trick, 0, 0.97),
            top = 1 - run,
            ht = 0.07 + 0.58 * top,
            hb = 0.1 + 0.4 * run;
          const tp = [];
          const yTop = 0.05 + ht;
          for (let i = 1; i <= 20; i++) {
            const y = lerp(0.05, yTop, i / 20);
            tp.push([rAt(y), y]);
          }
          tp.push([0.0, yTop - 0.12 * top]);
          lathe(topPile.geometry, [[0, 0.052], [0.05, 0.052], ...tp]);
          const bp = [];
          const yb0 = -0.77;
          for (let i = 0; i <= 18; i++) {
            const s = i / 18,
              r = rAt(yb0 + 0.005) * (1 - s) ** 0.9;
            bp.push([r, yb0 + hb * (1 - (1 - s) ** 2) * (1 - 0.1 * (1 - s))]);
          }
          bp.push([0, yb0 + hb]);
          lathe(botPile.geometry, [[0, yb0], ...bp]);

          const flow = sm(0, 0.05, u) * (1 - 0.6 * sm(0.85, 1, u)),
            y1 = yb0 + hb;
          grains.visible = false;
          core.scale.set(Math.max(0.001, flow), Math.max(0.001, -0.01 - y1), Math.max(0.001, flow));
          core.position.y = (-0.01 + y1) / 2;
          core.visible = flow > 0.01;
          for (let i = 0; i < NG; i++) {
            const [ph, az, sp, dens] = gseed[i],
              f = (ph + t * 1.5 * sp) % 1,
              y = lerp(-0.02, y1, f * f),
              rad = 0.004 + 0.012 * f * f,
              on = dens < flow ? 1 : 0;
            o3.position.set(Math.cos(az) * rad, y, Math.sin(az) * rad);
            o3.rotation.set(0, 0, 0);
            o3.scale.set(0.003 * on, 0.003 * on * (1 + 2.6 * f), 0.003 * on);
            o3.updateMatrix();
            grains.setMatrixAt(i, o3.matrix);
          }
          grains.instanceMatrix.needsUpdate = true;
        },
      };
    },

    contract(root) {
      const W = 1.24,
        H = 1.6,
        D = 0.026;
      const doc = new T.Group();
      doc.rotation.x = -0.18;
      root.add(doc);
      mesh(
        doc,
        rbox(W, H, D, 0.04, 0.008),
        M.leafEdge || (M.leafEdge = new T.MeshStandardMaterial({ color: 0xb3ad9e, roughness: 0.9 })),
      );

      const folder = new T.Group();
      folder.position.set(-0.05, -0.02, -D * 2.2);
      folder.rotation.z = 0.035;
      doc.add(folder);
      mesh(folder, rbox(W + 0.18, H + 0.12, 0.035, 0.07, 0.012), M.navy);
      mesh(folder, rbox(W + 0.1, H + 0.04, 0.004, 0.05, 0.001), M.ivory, 0, 0, 0.0175).scale.set(1, 1, 1);
      mesh(folder, rbox(W + 0.085, H + 0.025, 0.006, 0.045, 0.001), M.navy, 0, 0, 0.019);

      const under = mesh(
        doc,
        rbox(W, H, D * 0.8, 0.04, 0.006),
        paper(256, 330, 29, () => {}, { base: [226, 222, 210] }),
        0.035,
        -0.03,
        -D * 0.95,
      );
      under.rotation.z = -0.045;
      const pm = paper(
        620,
        800,
        23,
        (x, w, h, bump) => {
          if (bump) {
            x.fillStyle = '#9a9a9a';
            x.fillRect(52, 60, 300, 40);
            return;
          }
          x.fillStyle = '#1f2a55';
          x.fillRect(52, 60, 300, 40);
          x.fillStyle = '#6d82e0';
          x.fillRect(52, 112, 120, 6);
          x.fillStyle = 'rgba(40,48,80,.34)';
          [
            [0.82, 170],
            [0.9, 206],
            [0.7, 242],
            [0.86, 278],
            [0.6, 314],
            [0.84, 370],
            [0.76, 406],
            [0.5, 442],
          ].forEach(([l, y]) => x.fillRect(52, y, (w - 104) * l, 9));
          x.fillStyle = 'rgba(27,35,70,.62)';
          x.fillRect(52, 640, 300, 3);
          x.fillStyle = 'rgba(40,48,80,.5)';
          x.font = '600 26px "Geist Mono", monospace';
          x.fillText('SIGNED', 52, 676);
          const g = x.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, 'rgba(255,246,226,.10)');
          g.addColorStop(1, 'rgba(60,66,96,.10)');
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        },
        { base: [230, 226, 213], bump: 0.022, fibre: 1.6 },
      );
      mesh(doc, new T.PlaneGeometry(W - 0.02, H - 0.02), pm, 0, 0, D / 2 + 0.0006);

      const seal = new T.Group();
      seal.position.set(0.43, -0.57, D / 2 + 0.02);
      seal.scale.setScalar(1.2);
      doc.add(seal);
      const rib = new T.Shape();
      rib.moveTo(-0.045, 0);
      rib.lineTo(0.045, 0);
      rib.lineTo(0.045, -0.3);
      rib.lineTo(0, -0.26);
      rib.lineTo(-0.045, -0.3);
      rib.lineTo(-0.045, 0);
      for (const s of [-1, 1]) {
        const m = mesh(seal, extrude(rib, 0.008, 0.002, 2), M.navy, s * 0.05, -0.02, -0.012);
        m.rotation.z = s * 0.32;
      }
      const sd = mesh(
        seal,
        turned(
          [
            [0, -0.02],
            [0.17, -0.02],
            [0.182, -0.008],
            [0.182, 0.012],
            [0.168, 0.024],
            [0.11, 0.026],
            [0.1, 0.034],
            [0, 0.034],
          ],
          96,
        ),
        M.brass,
      );
      sd.rotation.x = Math.PI / 2;
      fittings(seal, new T.BoxGeometry(0.008, 0.016, 0.026), M.brass, 72, (p, i) => {
        const a = (i / 72) * TAU;
        p.position.set(Math.cos(a) * 0.183, Math.sin(a) * 0.183, 0.002);
        p.rotation.z = a;
      });
      const ctr = mesh(seal, new T.CylinderGeometry(0.085, 0.09, 0.03, 48), M.periDeep, 0, 0, 0.034);
      ctr.rotation.x = Math.PI / 2;
      mesh(seal, new T.TorusGeometry(0.128, 0.006, 8, 64), M.brass, 0, 0, 0.034);
      fittings(seal, new T.BoxGeometry(0.012, 0.05, 0.01), M.brass, 8, (p, i) => {
        const a = (i / 8) * TAU;
        p.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.052);
        p.rotation.z = a - Math.PI / 2;
      });
      mesh(seal, new T.SphereGeometry(0.018, 16, 8), M.brass, 0, 0, 0.052);

      const z0 = D / 2 + 0.006,
        sig = [
          [-0.5, -0.43],
          [-0.47, -0.3],
          [-0.44, -0.26],
          [-0.42, -0.36],
          [-0.43, -0.46],
          [-0.37, -0.42],
          [-0.33, -0.37],
          [-0.3, -0.44],
          [-0.25, -0.4],
          [-0.22, -0.31],
          [-0.2, -0.43],
          [-0.15, -0.38],
          [-0.12, -0.45],
          [-0.06, -0.41],
          [0.0, -0.44],
          [0.07, -0.4],
          [0.12, -0.42],
        ].map(([x, y]) => new T.Vector3(x, y, z0));
      const curve = new T.CatmullRomCurve3(sig, false, 'centripetal'),
        SEG = 160,
        sp = curve.getSpacedPoints(SEG);
      const ink = new T.Mesh(liveTube(SEG, 8), new T.MeshBasicMaterial({ color: 0x0d1442 }));
      doc.add(ink);
      ink.frustumCulled = false;
      ink.material.userData.i3rim = true;
      const pen = new T.Group(),
        tilt = new T.Group();
      pen.add(tilt);
      doc.add(pen);
      const nib = new T.Shape();
      nib.moveTo(0, 0);
      nib.quadraticCurveTo(0.05, 0.08, 0.05, 0.17);
      nib.lineTo(-0.05, 0.17);
      nib.quadraticCurveTo(-0.05, 0.08, 0, 0);
      mesh(tilt, extrude(nib, 0.012, 0.004, 2), M.steel, 0, 0, 0);
      mesh(tilt, new T.BoxGeometry(0.003, 0.08, 0.014), M.ink, 0, 0.06, 0.004);
      mesh(tilt, new T.CylinderGeometry(0.008, 0.008, 0.016, 16), M.ink, 0, 0.1, 0.006).rotation.x = Math.PI / 2;
      mesh(
        tilt,
        turned(
          [
            [0.048, 0.16],
            [0.062, 0.18],
            [0.068, 0.3],
            [0.072, 0.33],
            [0.0, 0.33],
          ],
          48,
        ),
        M.ink,
      );
      mesh(
        tilt,
        turned(
          [
            [0.074, 0.33],
            [0.08, 0.34],
            [0.08, 0.36],
            [0.074, 0.37],
          ],
          48,
        ),
        M.steel,
      );
      mesh(
        tilt,
        turned(
          [
            [0.074, 0.37],
            [0.082, 0.4],
            [0.084, 1.05],
            [0.078, 1.16],
            [0.05, 1.22],
            [0.0, 1.235],
          ],
          64,
        ),
        M.navy,
      );
      for (const y of [0.9, 0.95])
        mesh(
          tilt,
          turned(
            [
              [0.084, y],
              [0.088, y + 0.006],
              [0.088, y + 0.024],
              [0.084, y + 0.03],
            ],
            48,
          ),
          M.steel,
        );
      const clip = new T.Shape();
      clip.moveTo(-0.016, 0);
      clip.lineTo(0.016, 0);
      clip.lineTo(0.013, 0.34);
      clip.quadraticCurveTo(0, 0.39, -0.013, 0.34);
      clip.lineTo(-0.016, 0);
      mesh(tilt, extrude(clip, 0.012, 0.004, 2), M.steel, 0, 0.72, 0.1);
      mesh(tilt, new T.SphereGeometry(0.02, 16, 8), M.steel, 0, 0.73, 0.1);
      tilt.rotation.set(0.62, 0, -0.5);
      pen.traverse((ob) => {
        ob.castShadow = false;
      });

      const shTex = canvasTex(
        128,
        64,
        (x, w, h) => {
          const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
          g.addColorStop(0, 'rgba(10,14,30,.55)');
          g.addColorStop(1, 'rgba(10,14,30,0)');
          x.setTransform(1, 0, 0, 0.5, 0, h / 4);
          x.fillStyle = g;
          x.fillRect(0, 0, w, h * 2);
        },
        { color: false },
      );
      const penShade = new T.Mesh(
        new T.PlaneGeometry(0.5, 0.14),
        new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }),
      );
      penShade.rotation.z = 0.72;
      doc.add(penShade);
      const tip = new T.Vector3();
      return {
        frame: { span: 1.16, cy: 0.05, tilt: 0.36, yaw: -0.3, foot: -0.86, footW: 1.4, footD: 1.0 },
        update(t, st) {
          root.rotation.y = 0.1 * Math.sin(t * 0.5 + 0.7);
          root.position.y = 0.012 * Math.sin(t * 0.8);
          const a = st.from ?? -Infinity,
            k = clamp((t - a) / 1.1),
            e = k * k * (3 - 2 * k);
          const n = Math.max(2, Math.round(SEG * e));
          ink.visible = e > 0.004;
          if (ink.visible) ink.geometry.userData.write(sp.slice(0, n + 1), (s) => 0.0155 * (0.84 + 0.16 * Math.sin(s * 9 + 1)));
          curve.getPoint(Math.max(0.0001, e), tip);

          const down = 1 - sm(-0.45, 0, t - a),
            up = sm(1.1, 1.5, t - a),
            hov = down * (0.012 * Math.sin(t * 1.7));
          const lift =
            0.018 +
            0.12 * down +
            0.07 * up -
            0.006 * Math.sin(e * 40) * (k > 0 && k < 1 ? 1 : 0) -
            0.012 * settle(t - a - 1.5, 9, 4) +
            hov;
          const away = 1 - mj((t - a + 0.9) / 0.75),
            idle = 0.03 * Math.sin(t * 1.3 + 0.4);
          pen.position.set(
            tip.x + 0.05 * up + 0.5 * hov + away * (0.42 + idle),
            tip.y + 0.04 * up + 0.3 * hov + away * (0.36 + 0.6 * idle),
            tip.z + lift + away * 0.16,
          );
          tilt.rotation.x = 0.62 + 0.05 * down - 0.03 * up;
          tilt.rotation.z = -0.5 + 0.05 * Math.sin(e * Math.PI * 3) * (1 - up);
          penShade.position.set(pen.position.x + 0.13 + lift * 0.6, pen.position.y + 0.09 + lift * 0.3, D / 2 + 0.002);
          penShade.material.opacity = 1 - 0.5 * clamp(lift / 0.14);
        },
      };
    },

    appstack(root) {
      const S = 0.88,
        D = 0.15;
      const tile = (mat) => {
        const g = new T.Group();
        mesh(g, extrude(squircle(S - 0.06), D - 0.06, 0.03, 5, 96), mat);
        const ring = squircle(S + 0.02);
        ring.holes.push(
          (() => {
            const p = new T.Path();
            const inner = squircle(S - 0.04);
            p.curves = inner.curves;
            return p;
          })(),
        );
        mesh(g, extrude(ring, 0.05, 0.012, 3, 96), M.polish, 0, 0, 0.0);
        return g;
      };
      const fm = glass({ thickness: 0.15, rim: 0.8, tint: 0x6f86ff, att: 0.25, color: 0x8e9fff, env: 0.36, roughness: 0.55 });
      fm.transmission = 0.2;
      const front = tile(fm);
      front.children[0].castShadow = false;
      for (const dy of [0.075, -0.075]) {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const x = -0.24 + (i / 40) * 0.48;
          pts.push(new T.Vector3(x, dy + 0.045 * Math.sin((x / 0.24) * Math.PI), D / 2 + 0.03));
        }
        mesh(front, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 64, 0.032, 12, false), M.navy);
        for (const p of [pts[0], pts[40]]) mesh(front, new T.SphereGeometry(0.032, 16, 8), M.navy, p.x, p.y, p.z);
      }
      const mid = tile(M.ivoryEnamel || (M.ivoryEnamel = enamel(0xcdc9bb, { metalness: 0.1, roughness: 0.3 })));
      mesh(mid, rbox(0.6, 0.56, 0.02, 0.12, 0.008), M.navy, 0, 0, D / 2 - 0.004);
      [
        [-0.17, 0.16],
        [0, 0.32],
        [0.17, 0.24],
      ].forEach(([x, hh]) => mesh(mid, rbox(0.11, hh, 0.05, 0.045, 0.014), M.ivory, x, -0.19 + hh / 2, D / 2 + 0.012));
      const back = tile(M.fineSilver);
      mesh(back, rbox(0.6, 0.6, 0.03, 0.14, 0.01), M.navy, 0, 0, D / 2 + 0.002);
      fittings(back, new T.SphereGeometry(0.056, 20, 10), M.ivory, 9, (p, i) =>
        p.position.set(((i % 3) - 1) * 0.18, (Math.floor(i / 3) - 1) * 0.18, D / 2 + 0.018),
      );
      const layers = [front, mid, back];
      layers.forEach((g) => root.add(g));
      return {
        frame: { span: 1.14, cy: 0.0, tilt: 0.22, yaw: -0.5, foot: -0.92, footW: 1.5, footD: 0.9 },
        update(t, st) {
          root.rotation.y = 0.12 * Math.sin(t * 0.47 + 0.9);
          root.position.y = 0.014 * Math.sin(t * 0.8);

          const a = Math.min(st.at ?? Infinity, (st.a ?? -Infinity) + 0.7);
          layers.forEach((g, i) => {
            const t0 = a - 0.12 + (2 - i) * 0.06,
              p = clamp((t - t0) / 0.75),
              pre = 0.05 * Math.sin(Math.PI * clamp(p / 0.3)) ** 2;
            const k = eob(mj(clamp((p - 0.12) / 0.88)), 1.5) - pre,
              sp = lerp(0.16, 0.42, k);
            const o = (1 - i) * sp;
            g.position.set(-o * 0.78, -o * 0.5, o * 1.1);
          });
        },
      };
    },
  };

  const BOX = { calendar: 0.98, thread: 0.9, counter: 0.9, html: 0.88, hourglass: 0.9, contract: 0.92, appstack: 0.9 };
  function icon3d(kind, o = {}) {
    const el = o.el,
      cv = el && el.querySelector('canvas.i3-cv');
    const r = renderer();
    if (!r || !KINDS[kind] || !cv)
      return {
        kind,
        draw: (t, s = {}) => {
          if (el) pose(el, t, s.a ?? -Infinity, s.b);
          return null;
        },
      };
    const scene = new T.Scene();
    scene.environment = ENV;

    scene.add(new T.HemisphereLight(0xdfe6ff, 0x3a3634, 0.16));
    const key = new T.DirectionalLight(0xffc68e, 1.45);
    key.position.set(-4.8, 3.7, 3.1);
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 2, far: 12 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    key.shadow.radius = 4;
    const near = new T.PointLight(0xffbf86, 3.4, 9, 2);
    near.position.set(-1.35, 1.65, 1.85);
    const rimR = new T.DirectionalLight(0x9fb4ff, 1.9);
    rimR.position.set(3.6, 1.6, -3.4);
    const rimL = new T.DirectionalLight(0xa0b6ff, 1.2);
    rimL.position.set(-3.8, 1.0, -3.4);
    const low = new T.DirectionalLight(0x818ec9, 0.16);
    low.position.set(3, -1, 2);
    scene.add(key, near, rimR, rimL, low);
    const holder = new T.Group(),
      tilt = new T.Group(),
      root = new T.Group();
    holder.add(tilt);
    tilt.add(root);
    scene.add(holder);
    const built = KINDS[kind](root, o),
      F = built.frame;
    const lab = el.querySelector('.i3-l');
    if (lab && o.cy == null) o = { ...o, cy: 0.44, box: Math.min(o.box || BOX[kind] || 0.9, 0.8) };
    tilt.rotation.x = F.tilt;
    tilt.rotation.y = F.yaw;
    scene.traverse((ob) => {
      if (ob.material) [].concat(ob.material).forEach((m) => rimify(m));
    });
    const cam = new T.OrthographicCamera(-F.span, F.span, F.span + F.cy, -F.span + F.cy, 0.1, 40);
    cam.position.set(0, F.cy, 9);
    cam.lookAt(0, F.cy, 0);
    const ctx = cv.getContext('2d');
    const ready = fonts();
    let fontsIn = false;
    ready.then(() => {
      fontsIn = true;
    });
    const foot = new T.Vector3();
    return {
      kind,
      el,
      draw(t, s = {}) {
        const P = pose(el, t, s.a ?? -Infinity, s.b);
        if (!P.on) return null;
        const dpr = window.devicePixelRatio || 1,
          S = el.offsetWidth || 204,
          W = Math.round(S * dpr);
        if (cv.width !== W) {
          cv.width = W;
          cv.height = W;
        }
        const box = S * (o.box || BOX[kind] || 0.9),
          rw = Math.min(2048, Math.round(box * dpr * (o.ss || 2)));
        if (r.domElement.width !== rw || r.domElement.height !== rw) r.setSize(rw, rw, false);
        const k = P.k;
        built.update(t, s, k);

        holder.scale.setScalar(0.88 + 0.12 * eob(k, 1.4));
        holder.rotation.y = (1 - k) * 0.55;
        holder.position.y = -(1 - k) * 0.12;
        r.setViewport(0, 0, rw, rw);
        r.setScissorTest(false);
        r.clear(true, true, true);
        r.render(scene, cam);

        const c = ctx,
          px = W / S;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, W, W);
        c.setTransform(px, 0, 0, px, 0, 0);
        const cx = S / 2,
          cy = S * (o.cy || 0.5),
          hr = S * 0.5;

        const g1 = c.createRadialGradient(cx, cy + S * 0.06, 0, cx, cy + S * 0.06, hr * 0.98);
        g1.addColorStop(0, 'rgba(40,52,104,0.78)');
        g1.addColorStop(0.32, 'rgba(29,37,76,0.62)');
        g1.addColorStop(0.6, 'rgba(18,23,42,0.36)');
        g1.addColorStop(0.84, 'rgba(15,19,33,0)');
        c.fillStyle = g1;
        c.fillRect(0, 0, S, S);
        const pitch = S / 23,
          dr = 0.66;
        for (let y = cy - hr + pitch / 2; y < cy + hr; y += pitch)
          for (let x = cx - hr + pitch / 2; x < cx + hr; x += pitch) {
            const d = Math.hypot((x - cx) / 1.0, (y - cy) / 0.92) / hr;
            if (d > 0.8) continue;
            const m = d < 0.16 ? 1 : d < 0.52 ? 1 - (0.44 * (d - 0.16)) / 0.36 : 0.56 * (1 - (d - 0.52) / 0.28);
            c.fillStyle = `rgba(150,172,206,${f2(0.42 * m, 3)})`;
            c.beginPath();
            c.arc(x, y, dr, 0, TAU);
            c.fill();
          }

        foot.set(0, F.foot, 0);
        foot.applyMatrix4(tilt.matrixWorld).applyMatrix4(holder.matrixWorld);
        foot.project(cam);
        const u2px = box / (2 * F.span),
          fx = (S - box) / 2 + (foot.x * 0.5 + 0.5) * box,
          fy = cy - box / 2 + (0.5 - foot.y * 0.5) * box,
          fw = (F.footW || 1.3) * 0.5 * u2px * holder.scale.x;

        const dn = (F.footD || 0.5) * Math.sin(F.tilt) * u2px * holder.scale.x;
        c.save();
        c.translate(fx, fy + dn * 0.7);
        c.scale(1, 0.32);
        const gp = c.createRadialGradient(0, 0, 0, 0, 0, fw * 2.0);
        gp.addColorStop(0, `rgba(150,170,236,${f2(0.48 * k, 3)})`);
        gp.addColorStop(0.55, `rgba(110,130,210,${f2(0.14 * k, 3)})`);
        gp.addColorStop(1, 'rgba(90,110,190,0)');
        c.fillStyle = gp;
        c.beginPath();
        c.arc(0, 0, fw * 2.0, 0, TAU);
        c.fill();
        const g2 = c.createRadialGradient(fw * 0.1, 0, 0, fw * 0.1, 0, fw * 1.55);
        g2.addColorStop(0, `rgba(0,2,10,${f2(0.92 * k, 3)})`);
        g2.addColorStop(0.55, `rgba(0,2,10,${f2(0.62 * k, 3)})`);
        g2.addColorStop(0.8, `rgba(0,2,10,${f2(0.22 * k, 3)})`);
        g2.addColorStop(1, 'rgba(0,2,10,0)');
        c.fillStyle = g2;
        c.beginPath();
        c.arc(fw * 0.1, 0, fw * 1.55, 0, TAU);
        c.fill();
        c.restore();
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        c.drawImage(r.domElement, 0, 0, rw, rw, (S - box) / 2, cy - box / 2, box, box);

        c.save();
        c.beginPath();
        c.arc(S / 2, S / 2, S / 2 - 0.5, 0, TAU);
        c.clip();
        const sh = c.createRadialGradient(S * 0.3, S * 0.2, 0, S * 0.3, S * 0.2, S * 0.46);
        sh.addColorStop(0, 'rgba(214,226,255,0.13)');
        sh.addColorStop(0.55, 'rgba(190,206,255,0.04)');
        sh.addColorStop(1, 'rgba(190,206,255,0)');
        c.fillStyle = sh;
        c.fillRect(0, 0, S, S);
        c.lineWidth = 1.6;
        c.strokeStyle = 'rgba(176,194,255,0.34)';
        c.beginPath();
        c.arc(S / 2, S / 2, S / 2 - 2.2, 0.2, 1.25);
        c.stroke();
        c.lineWidth = 1.1;
        c.strokeStyle = 'rgba(236,240,255,0.32)';
        c.beginPath();
        c.arc(S / 2, S / 2, S / 2 - 2, Math.PI + 0.5, Math.PI + 1.25);
        c.stroke();
        c.restore();
        return fontsIn
          ? null
          : ready.then(() => {
              fontsIn = true;
              return this.draw(t, s);
            });
      },
    };
  }

  icon3d.chipHTML = chipHTML;
  icon3d.chip = chip;
  icon3d.html = html;
  icon3d.pose = pose;
  icon3d.scrimHTML = scrimHTML;
  icon3d.scrim = scrim;
  icon3d.layout = layout;
  icon3d.KINDS = Object.keys(KINDS);
  icon3d.EDITION = 2;
  L.icon3d = icon3d;
})();
