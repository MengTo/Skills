#!/usr/bin/env node
// The film's look, read from the project itself: its colours, its faces, its corners. Writes theme.css (a first version to
// refine) and facts/look.json.
//   node tools/look.mjs ../index.html        a page, an app or a game that runs in a browser (a file or an address)
//   node tools/look.mjs captures/*.png       pictures or video: a game, a film, an app with no page
import { args, launch, FILM, p, sh, write, fs, path } from './lib.mjs';
import { pathToFileURL } from 'node:url';
const o = args(['dry']),
  src = o._;
if (!src.length) {
  console.log('look.mjs <page or address>  |  <pictures or videos …>');
  process.exit(1);
}
for (const f of src)
  if (!/^https?:/.test(f) && !fs.existsSync(f)) {
    console.error('no file ' + f);
    process.exit(1);
  }
const pics = src.filter((f) => /\.(png|jpe?g|webp|mp4|mov|webm)$/i.test(f)),
  pages = src.filter((f) => !pics.includes(f)),
  L = { sources: src, fonts: [], vars: {}, radius: null };
const tmp = [];
if (pages.length) {
  const b = await launch();
  for (const u of pages) {
    const g = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    await g
      .goto(/^https?:/.test(u) ? u : pathToFileURL(path.resolve(u)).href, { waitUntil: 'load', timeout: 60000 })
      .catch((e) => console.log(e.message.split('\n')[0]));
    await g.waitForTimeout(3500);
    const r = await g.evaluate(() => {
      const cs = (e) => getComputedStyle(e),
        vis = [...document.querySelectorAll('h1,h2,h3,p,a,button,span,div')].filter(
          (e) => e.childElementCount === 0 && e.textContent.trim() && e.getClientRects().length,
        ),
        big = vis.sort((a, b) => parseFloat(cs(b).fontSize) - parseFloat(cs(a).fontSize)).slice(0, 3),
        v = {};
      for (const s of document.styleSheets)
        try {
          for (const q of s.cssRules)
            if (q.style && /:root|html|body/.test(q.selectorText || ''))
              for (const k of q.style)
                if (k.startsWith('--') && /#|rgb|hsl|oklch/.test(q.style.getPropertyValue(k)))
                  v[k] = q.style.getPropertyValue(k).trim();
        } catch {}
      const rad = {};
      for (const e of document.querySelectorAll('div,section,article,li,button')) {
        const x = parseFloat(cs(e).borderRadius),
          w = e.offsetWidth;
        if (x > 2 && x < 60 && w > 160 && w < 1200) rad[x] = (rad[x] || 0) + 1;
      }
      const body = vis.find((e) => parseFloat(cs(e).fontSize) < 22 && e.textContent.length > 40) || document.body;
      return {
        display: big.map((e) => ({
          family: cs(e).fontFamily,
          weight: cs(e).fontWeight,
          track: cs(e).letterSpacing,
          size: cs(e).fontSize,
          text: e.textContent.trim().slice(0, 40),
        })),
        body: cs(body).fontFamily,
        faces: [...document.fonts].map((f) => f.family + ' ' + f.weight).filter((x, i, a) => a.indexOf(x) === i),
        vars: Object.fromEntries(Object.entries(v).slice(0, 60)),
        radius: +Object.entries(rad).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
      };
    });
    Object.assign(L.vars, r.vars);
    L.fonts.push({ page: u, ...r });
    L.radius ||= r.radius;
    for (const y of [0, 900, 2200]) {
      await g.evaluate((q) => scrollTo(0, q), y);
      await g.waitForTimeout(500);
      const f = p(`facts/.look-${tmp.length}.png`);
      fs.mkdirSync(p('facts'), { recursive: true });
      await g.screenshot({ path: f });
      tmp.push(f);
    }
    await g.close();
  }
  await b.close();
}
// colours by area: every source as 48 × 27 samples, grouped, then named by what they can do in a film
const G = new Map();
for (const f of [...pics, ...tmp]) {
  const b = Buffer.from(
    sh(
      'ffmpeg',
      [
        '-v',
        'error',
        '-nostdin',
        '-i',
        f,
        '-vf',
        /\.(mp4|mov|webm)$/i.test(f) ? 'fps=1/2,scale=48:27:flags=area' : 'scale=48:27:flags=area',
        '-frames:v',
        '12',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      ],
      { encoding: 'latin1' },
    ),
    'latin1',
  );
  for (let i = 0; i + 2 < b.length; i += 3) {
    const k = (b[i] >> 4) + ',' + (b[i + 1] >> 4) + ',' + (b[i + 2] >> 4),
      g = G.get(k) || [0, 0, 0, 0];
    g[0] += b[i];
    g[1] += b[i + 1];
    g[2] += b[i + 2];
    g[3]++;
    G.set(k, g);
  }
}
tmp.forEach((f) => fs.rmSync(f));
const hsl = ([r, g, b]) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const M = Math.max(r, g, b),
      m = Math.min(r, g, b),
      l = (M + m) / 2,
      d = M - m,
      s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    let h = 0;
    if (d) h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  },
  css = (h, s, l) => {
    const a = s * Math.min(l, 1 - l),
      f = (n) => {
        const k = (n + h / 30) % 12;
        return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
          .toString(16)
          .padStart(2, '0');
      };
    return '#' + f(0) + f(8) + f(4);
  };
const all = [...G.values()]
    .map((g) => ({ c: [g[0] / g[3], g[1] / g[3], g[2] / g[3]], n: g[3] }))
    .map((x) => ({ ...x, hsl: hsl(x.c) })),
  tot = all.reduce((n, x) => n + x.n, 0);
L.palette = all
  .sort((a, b) => b.n - a.n)
  .slice(0, 14)
  .map((x) => ({ hex: css(...x.hsl), share: +(x.n / tot).toFixed(3) }));
const varC = Object.values(L.vars)
    .map((v) => /^#([0-9a-f]{6})\b/i.exec(v))
    .filter(Boolean)
    .map((m) => hsl([0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16)))),
  score = (h, n) => h[1] * (1 - Math.abs(h[2] - 0.6)) * (0.4 + Math.min(1, n * 40)),
  cand = [...all.map((x) => [x.hsl, x.n / tot]), ...varC.map((h) => [h, 0.02])]
    .filter(([h]) => h[1] > 0.22 && h[2] > 0.18 && h[2] < 0.92)
    .sort((a, b) => score(...b) - score(...a)),
  a1 = cand.length ? cand[0][0] : [225, 0.5, 0.8],
  far = cand.find(([h]) => {
    const d = Math.abs(h[0] - a1[0]);
    return Math.min(d, 360 - d) > 35;
  }),
  a2 = far ? far[0] : [(a1[0] + 40) % 360, a1[1], a1[2]],
  dk = all.filter((x) => x.hsl[2] < 0.24).sort((a, b) => b.n - a.n)[0],
  g0 = dk ? dk.hsl : [a1[0], 0.2, 0.06];
// the stage: the project's darkest large colour, taken down to near black and never violet; accents lifted until they read on it
const st = css(g0[0], Math.min(g0[1], 0.3), 0.045),
  st2 = css(g0[0], Math.min(g0[1], 0.32), 0.105),
  A = css(a1[0], Math.min(0.95, Math.max(a1[1], 0.5)), Math.max(0.72, Math.min(0.84, a1[2]))),
  B = css(a2[0], Math.min(0.9, Math.max(a2[1], 0.45)), Math.max(0.66, Math.min(0.8, a2[2]))),
  gl = [1, 3, 5]
    .map((i) => Math.min(60, Math.round(parseInt(css(g0[0], Math.min(g0[1], 0.35), 0.13).substr(i, 2), 16))))
    .join(' ');
L.theme = {
  '--stage': st,
  '--stage-2': st2,
  '--accent': A,
  '--accent-2': B,
  '--glass': gl,
  ...(L.radius ? { '--radius': Math.min(30, Math.max(14, L.radius)) + 'px' } : {}),
};
write(p('facts/look.json'), JSON.stringify(L, null, 1));
let t = fs.readFileSync(p('theme.css'), 'utf8');
for (const [k, v] of Object.entries(L.theme)) t = t.replace(new RegExp(`(${k}:\\s*)[^;]+;`), `$1${v};`);
if (!o.dry) fs.writeFileSync(p('theme.css'), t);
console.log(
  `theme.css${o.dry ? ' (dry run)' : ''}: ${Object.entries(L.theme)
    .map(([k, v]) => k + ' ' + v)
    .join('  ')}\npalette: ${L.palette
    .slice(0, 8)
    .map((c) => `${c.hex} ${(c.share * 100).toFixed(0)}%`)
    .join('  ')}`,
);
for (const f of L.fonts)
  console.log(
    `headline ${f.display[0]?.family} ${f.display[0]?.weight}, tracking ${f.display[0]?.track}; body ${f.body}. Bundle a face only if its licence allows it (engine/fonts/, @font-face in theme.css).`,
  );
