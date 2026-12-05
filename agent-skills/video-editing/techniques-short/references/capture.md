# Capturing the page

`scripts/rec.mjs` records a page on a virtual clock: rAF, timers, `performance.now`, CSS and WAAPI animations and
`<video>` all advance one 60th of a second per captured frame, so WebGL pages record perfectly smooth whatever the
load. Frames go as JPEG into ffmpeg (H.264, bt709). `scripts/take.sh DIR NAME...` runs takes one at a time at nice 10,
each up to 6 tries, 15 minutes each (logs in `DIR/rec/logs`).

## takes.mjs

```js
export const page = 'page.html';                       // beside takes.mjs (its folder is served), or an http URL
export const patch = (html) => html.replaceAll('RealBrand', 'MadeUpName');   // optional: the served copy only
export default {
  tree: (rec) => rec.session({ W: 1440, H: 2560 }, async (s) => {   // DPR 2 by default; cursor: false hides the pointer
    await s.ready('window.app && app.loaded');           // follow real time until this JS expression holds
    await s.place(1240, 960); await s.settle(1500);      // park the pointer, let the page settle (real time)
    await s.clip(async (c) => {                          // everything in here is captured
      await c.wait(2.25);                                // still frames, page time running
      await c.fade('.nav, .badge, #features', 0, 0.6);   // WAAPI on the page clock (does not block)
      await c.move(960, 520, 1.5);                       // eased pointer move with a slight arc
      await c.path([[880, 400], [980, 290], [1080, 390]], 3.1, { e: 'linear' });  // Catmull-Rom hover path
      await c.click(0.2); await c.scroll(1700, 1.2);     // press, then a scroll on the page clock
    });
  }),
};
```

Session API: `ready(expr, ms)`, `settle(ms)`, `advance(sec)` (run page time without capturing), `evaluate(fn, arg)`,
`rect(sel)`, `scrollNow(y)`, `place(x, y)`, `showPointer(bool)`, `fade(sel, to, sec, from)`, and inside a clip
`wait`, `hold` (repeat the last frame), `go(sec, {to, scroll, e})`, `move`, `scroll`, `path`, `down`, `up`, `click`,
`type(sel, text, cps)`. A take writes `rec/out/NAME.mp4` and `NAME.json` (frames, page errors).

## What makes a good take

- **The whole full-width page first**, then push in on the object (the compositor's camera does the push). Full
  scenes use a 1440 × 2560 window, so the page's desktop layout fills 9:16 with no bands; camera panes use 1440 × 1280.
- **Time it to the voice**: `timeline.py` prints each word's time in its section. The effect lands on its word (the
  umbrella bursts on "particle effects"); frame 0 already moves (a first ripple at 0.12 s), since it is the cover.
- **Clear the stage before a push-in**: fade the small floating labels, nav and the sections under the object, with
  `c.fade` or WAAPI `fill: 'forwards'`. Fade DOM overlays only: a page's WebGL cards don't fade by class and break.
- **One continuous hover path** for a 3D effect. Stopping and starting lets the object re-form mid-scene.
- **Keep the pointer off things that turn toward it** (a gauge showed its back when the pointer sat on it).
- **Recreate a "before" honestly**: a demo of a prompt that fixed something puts the old state back by hand
  (heading letter spacing -0.1em, body 9 px; particles 2.7 × bigger) and eases to the page's own values on the word.
  Name it in the README.
- **Reach page internals with `patch`**: expose what a take must drive (`window.__su = surveyUniforms`) in the served
  copy, never by editing the original page.
- **Check layout before recording**: a page can jam at random under load (a card title's words out of order). Measure
  the text rects and throw; `take.sh` runs it again.
- **Under heavy load** a WebGL page can miss `ready`: the retry loop covers it. Record one take at a time.
- Real effects that read faintly on a phone (a soft press wave) get swapped for a stronger demo of the same idea.

## Footage instead of a page

A scene's `take` may be any video (`"take": "/path/to/clip.mp4", "dpr": 1`): renders of a 3D scene, the long video's
own 4K footage, a screen recording. Keys are then in its pixels / dpr. For a full scene it should be 9:16 or tall
enough; a 16:9 source goes in a pane, or is cropped by keys. Record a real app window with a screen recorder (one window, not the whole screen).
