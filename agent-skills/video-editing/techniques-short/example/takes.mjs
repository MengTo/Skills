// The example short's takes (Saltmere, Dec 2026), on the kit's recorder: scripts/take.sh DIR hooka hookb notes tree ...
// Full-width page at 1440 CSS px, DPR 2: W 1440 x H 2560 for a full 9:16 scene, H 1280 for the top half of a
// camera scene. Each take is timed to its voice section (timeline.py prints the word times).
// The page is a copy with a made-up partner name renamed (it matched a real company) and the particle uniforms
// exposed as window.__su. The same can be done on the original with `patch`:
//   export const patch = (h) => h.replaceAll('RealName', 'MadeUpName').replace('surveyUniforms.surveyPixel.value=ratio;', 'window.__su=surveyUniforms;$&');
export const page = 'saltmere.html';

const introDone = '!document.documentElement.classList.contains("intro") && openingSurvey && openingSurvey.radius.value < 0';
async function heroReady(s, park) {
  await s.ready(introDone); await s.settle(1200);
  await s.evaluate(() => { const t = document.querySelector('.specimen-nav [data-cycle]'); if (t.getAttribute('aria-label').startsWith('Pause')) t.click(); }); // stop the hero slideshow
  await s.place(...park); await s.settle(1200);
}
async function next(s, n, ms = 6000) { for (let i = 0; i < n; i++) { await s.evaluate(() => document.querySelector('.specimen-nav [data-next]').click()); await s.settle(ms); } }
// as the camera moves in, the page's small floating labels fade so the object stands alone
const labels = (c, show, sec = 0.7) => c.fade('.masthead, #about .partners, #about .bloom-pin, #about .specimen-nav, #about .orbit-hint', show ? 1 : 0, sec);
// the sections under the hero fade before the camera moves in, so no page text runs behind the captions
const lower = (c, sec = 0.6) => c.evaluate((t) => { const rate = [...document.querySelectorAll('#about *')].filter((e) => /Rated by coastal/.test(e.textContent) && e.getBoundingClientRect().width < 420)[0]; const all = [...document.querySelectorAll('#overview, #features, #about h1, #about p, #about .hero-actions'), ...(rate ? [rate] : [])]; for (const e of new Set(all)) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t * 1000, easing: 'ease-in-out', fill: 'forwards' }); }, sec);
// the particles' size, eased to k times the page's own value over `sec` (recreating the "before" of a prompt)
const grains = (c, k, sec) => c.evaluate(([k, sec]) => { const u = __su.surveyPixel, base = window.__base ??= u.value, a = u.value, b = base * k, t0 = performance.now(); (function f() { const q = sec ? Math.min(1, (performance.now() - t0) / (sec * 1000)) : 1, e = q * q * (3 - 2 * q); u.value = a + (b - a) * e; if (q < 1) requestAnimationFrame(f); })(); }, [k, sec]);

export default {
  // hook top pane: the umbrella bursts on "particle effects" (3.3 s); a first ripple at 0.12 s so the cover moves at once
  hooka: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await heroReady(s, [1180, 620]); await s.place(1120, 560); await s.settle(1500);
    await s.clip(async (c) => {
      await c.wait(0.12); await c.path([[940, 430], [760, 420], [560, 640]], 1.15, { e: 'linear' }); await c.wait(1.55);
      await c.path([[700, 480], [880, 380]], 0.75, { e: 'linear' }); await c.path([[960, 330], [780, 400], [900, 480], [980, 380]], 1.6, { e: 'linear' });
    });
  }),
  // hook, second half (short.json cutto at frame 261): god rays through the tree, close, then the page's words come back
  hookb: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await heroReady(s, [1240, 1180]); await next(s, 4, 5500); await s.place(1380, 1200); await s.settle(1500);
    const txt = '#about h1, #about p, #about .hero-actions, #about .bloom-pin, #about .specimen-nav, #about .orbit-hint, .masthead';
    await s.evaluate((q) => { for (const e of document.querySelectorAll(q)) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 10, fill: 'forwards' }); }, txt); await s.settle(400);
    await s.clip(async (c) => { await c.wait(1.85); await c.fade(txt, 1, 0.7, 0); await c.wait(2.6); });
  }),
  // middle: two of the type notes, each changing the page as it is said (the "before" is put back by hand)
  notes: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await heroReady(s, [1390, 1230]);
    await s.evaluate(() => { const h = document.querySelector('#about h1'), p = document.querySelector('#about p'); h.style.setProperty('letter-spacing', '-0.1em', 'important'); p.style.setProperty('font-size', '9px', 'important'); p.style.setProperty('line-height', '14px', 'important'); });
    await s.settle(800);
    await s.clip(async (c) => {
      await c.evaluate(() => { const h = document.querySelector('#about h1'), p = document.querySelector('#about p');
        const ease = (t0, sec, f) => setTimeout(() => { const a = performance.now(); (function g() { const q = Math.min(1, (performance.now() - a) / (sec * 1000)), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; f(e); if (q < 1) requestAnimationFrame(g); })(); }, t0 * 1000);
        ease(4.2, 0.6, (e) => h.style.setProperty('letter-spacing', (-0.1 + 0.043 * e).toFixed(5) + 'em', 'important'));
        ease(5.45, 0.45, (e) => { p.style.setProperty('font-size', (9 + 7 * e).toFixed(3) + 'px', 'important'); p.style.setProperty('line-height', (14 + 10 * e).toFixed(3) + 'px', 'important'); }); });
      await c.wait(6.4);
    });
  }),
  // technique 2: the whole page, then close on the tree; the hover turns it into particles, sized as the notes say
  tree: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
    await heroReady(s, [1240, 960]); await next(s, 4, 5500); await s.place(1240, 960); await s.settle(1500);
    await s.clip(async (c) => {
      await c.wait(2.25); await lower(c); await labels(c, false); await c.wait(2.75); await grains(c, 2.7, 0); await c.wait(0.7);
      await c.evaluate(() => { const u = __su.surveyPixel, go = (k, sec) => { const a = u.value, b = __base * k, t0 = performance.now(); (function f() { const q = Math.min(1, (performance.now() - t0) / (sec * 1000)), e = q * q * (3 - 2 * q); u.value = a + (b - a) * e; if (q < 1) requestAnimationFrame(f); })(); }; setTimeout(() => go(1.35, 0.5), 3050); setTimeout(() => go(1.6, 0.4), 3750); });
      await c.move(960, 520, 1.5);
      await c.path([[880, 400], [980, 290], [1080, 390], [960, 480], [860, 380], [980, 300], [1080, 420]], 3.1, { e: 'linear' });  // one continuous path: the tree never re-forms mid-scene
    });
  }),
  // technique 3: the whole page, then the 3D instruments (card titles checked first: a jammed layout throws and take.sh runs it again)
  bento: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
    await heroReady(s, [1390, 700]); await s.scrollNow(1700); await s.settle(3000); await s.advance(9);
    await s.evaluate(() => { document.querySelector('#overview').style.visibility = 'hidden'; });
    const bad = await s.evaluate(() => [...document.querySelectorAll('#features .feature-cards h3')].map((h) => { const c = h.closest('#features .feature-cards > *').getBoundingClientRect(), w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), xs = []; while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); xs.push(Math.round(g.getBoundingClientRect().left - c.left)); } return [h.textContent.trim(), xs]; }));
    if (bad.some((b) => b[1][0] > 60 || b[1].some((x, k) => k && x < b[1][k - 1]))) throw new Error('title jammed, run again');
    await s.clip(async (c) => {
      await c.wait(1.1);
      await c.evaluate(() => { const k = [...document.querySelectorAll('#features .feature-cards > *')].filter((e) => e.getBoundingClientRect().top > 1540); for (const e of [...k, document.querySelector('.feature-intro')]) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: 'ease-in-out', fill: 'forwards' }); });
      await c.wait(3.4); await c.move(1180, 1060, 1.1); await c.path([[1230, 1010], [1250, 1060]], 0.9); await c.move(1235, 1400, 0.7); await c.path([[1260, 1420]], 0.6); await c.wait(0.6);
    });
  }),
  // technique 4: the same hover on another object (the skill, used again)
  globe: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
    await heroReady(s, [1240, 960]); await next(s, 3, 5500); await s.place(1240, 960); await s.settle(1500);
    await s.clip(async (c) => {
      await c.wait(0.8); await lower(c, 0.5); await labels(c, false, 0.5); await c.wait(0.35); await c.move(960, 470, 1.1);
      await c.path([[860, 340], [980, 300], [1040, 430]], 1.1, { e: 'linear' }); await c.move(1220, 900, 0.6); await c.wait(1.4);
    });
  }),
  craneful: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
    await heroReady(s, [1240, 960]); await next(s, 1, 5500); await s.place(1240, 960); await s.settle(1500);
    await s.clip(async (c) => { await c.wait(0.6); await c.move(900, 560, 1.0); await c.path([[820, 450], [940, 400]], 1.3); });
  }),
  // technique 1's ending: the live pricing section rises under the picked picture (example/scenes.py)
  pricing: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {
    await heroReady(s, [1380, 1240]); await s.scrollNow(6657); await s.settle(4500); await s.place(560, 1560); await s.settle(800);
    await s.clip(async (c) => { await c.move(600, 1430, 0.35); await c.click(0.1); await c.wait(1.2); await c.move(760, 1330, 0.8); await c.wait(1.2); });
  }),
  // the endings' top panes: wave (Instagram), crane (Shorts and TikTok)
  wave: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await heroReady(s, [1240, 960]); await next(s, 2, 5500); await s.place(1240, 960); await s.settle(1500);
    await s.clip(async (c) => { await c.wait(0.2); await c.move(900, 560, 1.0); await c.path([[820, 430], [960, 380], [1020, 520]], 2.2); await c.move(1180, 840, 0.9); await c.wait(2.2); });
  }),
  crane: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await heroReady(s, [1240, 960]); await next(s, 1, 5500); await s.place(1240, 960); await s.settle(1500);
    await s.clip(async (c) => { await c.wait(0.2); await c.move(900, 600, 1.0); await c.path([[820, 480], [960, 420], [1020, 560]], 2.0); await c.move(1180, 840, 0.9); await c.wait(1.6); });
  }),
};
