#!/usr/bin/env node
// The layout rules, measured on the page every quarter second of every scene; exit 1 if one is broken. Run it before a render.
//   node tools/probe.mjs [--chapter b | --scene id,id] [--step 0.5]
//   SAFE     text outside the safe area (144 px sides, 108 px top and bottom)       SMALL    text under 24 px as drawn (app copies: 13 px)
//   MARGIN   a window or card that is neither whole with about 5 % clear nor edge to edge    OVERLAP  text on text, or text across a picture
//   SOFT     a picture drawn past its own pixels at 4K (over 1.05 ×)                FACE     anything on top of the person on camera
//   EMPTY    a moment with nothing to look at                                        STILL    nothing moving for over a second
import { args, open, pick } from './lib.mjs';
import { build } from './build.mjs';
build(true);
const o = args(),
  step = +(o.step || 0.5),
  P = await open({ dpr: 1, log: false }),
  S = await pick(P, o),
  found = new Map();
const add = (id, rule, what, t) => {
  const k = id + rule + what;
  const f = found.get(k) || { id, rule, what, a: t, n: 0 };
  f.b = t;
  f.n++;
  found.set(k, f);
};
function measure() {
  const st = document.getElementById('stage').getBoundingClientRect(),
    K = st.width / 1920,
    R = (r) => ({ x: (r.left - st.left) / K, y: (r.top - st.top) / K, w: r.width / K, h: r.height / K }),
    out = [],
    sc = [...document.querySelectorAll('.scene')].find((s) => s.style.display === 'block');
  if (!sc) return out;
  const op = (e) => {
      let v = 1;
      for (; e && e.id !== 'stage'; e = e.parentElement) {
        const c = getComputedStyle(e);
        if (c.visibility === 'hidden' || c.display === 'none') return 0;
        v *= +c.opacity;
      }
      return v;
    },
    hit = (a, b, m = 0) => a.x < b.x + b.w - m && a.x + a.w > b.x + m && a.y < b.y + b.h - m && a.y + a.h > b.y + m,
    name = (e) =>
      `${(e.className || e.tagName).toString().split(' ').slice(0, 2).join('.')} "${(e.textContent || '').trim().slice(0, 26)}"`;
  const T = [],
    W = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT),
    seen = new Set();
  for (let n = W.nextNode(); n; n = W.nextNode()) {
    const e = n.parentElement.closest('p,h1,pre,b,span.b,span.a,.rep,.ub') || n.parentElement;
    if (!n.textContent.trim() || seen.has(e) || e.closest('[data-skip],.v,.bd') || n.parentElement.closest('.tk-r')) continue;
    seen.add(e);
    if (op(n.parentElement) < 0.9) continue;
    const r = document.createRange(),
      q = [],
      tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let m = tw.nextNode(); m; m = tw.nextNode())
      if (m.textContent.trim() && !m.parentElement.closest('.tk-r')) {
        r.selectNodeContents(m);
        q.push(...r.getClientRects());
      }
    if (!q.length) continue;
    const b = R({
      left: Math.min(...q.map((x) => x.left)),
      top: Math.min(...q.map((x) => x.top)),
      width: Math.max(...q.map((x) => x.right)) - Math.min(...q.map((x) => x.left)),
      height: Math.max(...q.map((x) => x.bottom)) - Math.min(...q.map((x) => x.top)),
    });
    if (b.w < 2 || b.x > 1920 || b.y > 1080 || b.x + b.w < 0 || b.y + b.h < 0) continue;
    const z = e.offsetHeight ? R(e.getBoundingClientRect()).h / e.offsetHeight : 1;
    T.push({
      e,
      b,
      px: parseFloat(getComputedStyle(e).fontSize) * z,
      ui: !!e.closest('[data-ui],.cca,.cx,.i3'),
      in: e.closest('[data-window],.card,.pbar,.tglass'),
    });
  }
  const pics = [...sc.querySelectorAll('[data-pic]')]
      .filter((e) => op(e) > 0.6)
      .map((e) => ({ e, b: R(e.getBoundingClientRect()) })),
    cam = document.querySelector('[data-cam]'),
    cb = cam && op(cam) > 0.6 ? R(cam.getBoundingClientRect()) : null;
  for (const t of T) {
    const b = t.b;
    if (!t.ui && !t.in && (b.x < 138 || b.y < 102 || b.x + b.w > 1782 || b.y + b.h > 978)) out.push(['SAFE', name(t.e)]);
    if (t.px < (t.ui ? 13 : 23.5)) out.push(['SMALL', `${name(t.e)} ${t.px.toFixed(0)} px`]);
    if (cb && hit(b, cb, 4) && !cam.contains(t.e) && !t.ui) out.push(['FACE', name(t.e) + ' under the camera box']);
    if (!t.ui && !t.in && !t.e.closest('.chip,.pbar,.trk,.mark,.tglass'))
      for (const q of pics)
        if (!q.e.contains(t.e) && hit(b, q.b, 6) && !q.e.closest('.dk')) out.push(['OVERLAP', name(t.e) + ' across a picture']);
  }
  for (let i = 0; i < T.length; i++)
    for (let j = i + 1; j < T.length; j++) {
      const a = T[i],
        c = T[j];
      if (
        a.e.contains(c.e) ||
        c.e.contains(a.e) ||
        a.ui ||
        c.ui ||
        (a.e.parentElement === c.e.parentElement && a.e.closest('.ttl'))
      )
        continue;
      if (hit(a.b, c.b, 5) && (a.in === c.in || (!a.in && !c.in))) out.push(['OVERLAP', name(a.e) + ' × ' + name(c.e)]);
    }
  for (const e of sc.querySelectorAll('[data-window],.card')) {
    if (op(e) < 0.9 || e.closest('[data-lens],.bd,.dpt,.hook') || e.parentElement.closest('[data-window],.card')) continue;
    const b = R(e.getBoundingClientRect()),
      full = b.x <= 1 && b.y <= 1 && b.x + b.w >= 1919 && b.y + b.h >= 1079;
    if (!full && (b.x < 52 || b.y < 38 || b.x + b.w > 1868 || b.y + b.h > 1042))
      out.push(['MARGIN', name(e).split('"')[0] + `${b.x.toFixed(0)},${b.y.toFixed(0)} ${b.w.toFixed(0)}×${b.h.toFixed(0)}`]);
  }
  for (const i of sc.querySelectorAll('img')) {
    if (!i.naturalWidth || op(i) < 0.5 || i.closest('.dk')) continue;
    const b = R(i.getBoundingClientRect()),
      full = getComputedStyle(i).objectFit,
      s =
        (full === 'cover'
          ? Math.max(b.w / i.naturalWidth, b.h / i.naturalHeight)
          : Math.min(b.w / i.naturalWidth, b.h / i.naturalHeight)) * 2;
    if (s > 1.05 && b.w * b.h > 90000)
      out.push([
        'SOFT',
        `${(i._src || i.src).split('/').slice(-2)[0] === 's' ? (i._src || i.src).split('/').pop() : (i._src || i.src).split('/').slice(-2)[0]} drawn at ${s.toFixed(2)}× its pixels`,
      ]);
  }
  if (!T.length && !pics.length && !sc.querySelector('img,canvas')) out.push(['EMPTY', 'nothing on screen']);
  return out;
}
try {
  for (const s of S) {
    let prev = null,
      same = 0;
    for (let t = s.from + 0.1; t < s.to - 0.05; t += step) {
      await P.frame(t);
      await P.paint(1);
      for (const [r, w] of await P.page.evaluate(measure)) add(s.id, r, w, t);
      const b = await P.shot('jpeg', 40);
      if (prev && Buffer.compare(prev, b) === 0) {
        same += step;
        if (same >= 1) add(s.id, 'STILL', 'the picture does not move', t);
      } else same = 0;
      prev = b;
    }
  }
} finally {
  await P.close();
}
const L = [...found.values()].filter((f) => f.n > 1 || f.rule === 'EMPTY' || f.rule === 'STILL' || step > 0.5);
for (const f of L) console.log(`${f.rule.padEnd(8)} ${f.id.padEnd(14)} ${f.a.toFixed(1)}–${f.b.toFixed(1)} s  ${f.what}`);
console.log(`${S.length} scenes, ${L.length} issue(s)`);
process.exitCode = L.length ? 1 : 0;
