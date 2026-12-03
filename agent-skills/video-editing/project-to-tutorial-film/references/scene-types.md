# Scene types: Saltmere's scenes, as builders

Every scene of Saltmere that another film can use is a builder here, rebuilt from the film's own code and checked beside it frame by frame. Look one up when you build it; [scenes.md](scenes.md) says which one a line of the script needs, and has the options all of them share.

- Every px is a stage px (1920 × 1080, drawn at 2×). "Saltmere 0:29" is a place to look in the film.
- Every time is a phrase the voice says: `'so this is'`, `['the hero', 2]` for its second saying, `['the hero', 1, 1]` for its second word, or a sum: `F.A('so this is') + 0.4`.
- Numbers in braces roll in on their word where a text allows it: `{30} seconds`.
- The person's box (320 × 320 at 1456, 652) stays free by itself while they are on camera.

**Contents**

- The result and the story: [`K.hook`](#khook-the-page-a-window-its-best-moment), [`K.objects`](#kobjects-live-3d-objects-that-act-out-a-number), [`K.lines`](#klines-short-prompts-typed-over-close-ups), [`K.desk`](#kdesk-the-page-on-a-screen-in-a-room), [`K.stack`](#kstack-the-pages-parts-and-a-new-one-grows-in), [`K.who`](#kwho-a-wall-of-real-work-one-camera), [`K.plate`](#kplate-a-name-over-a-picture), [`K.steps`](#ksteps-the-steps-each-with-its-own-moving-example), [`K.recap`](#krecap-one-line-and-the-steps-under-it), [`K.chapter`](#kchapter-a-chapter-starts), [`K.demo`](#kdemo-the-result-itself), [`K.numbers`](#knumbers-what-it-took), [`K.end`](#kend-the-last-lines), [`K.say`](#ksay-words-on-their-own-rarely)
- Prompts and the agent: [`K.prompt`](#kprompt-a-real-prompt-typed-over-the-thing-it-changes), [`K.agent`](#kagent-the-coding-agent-at-work), [`K.dialog`](#kdialog-settings-and-dialogs-one-click-a-word), [`K.code`](#kcode-a-real-file-and-what-it-makes), [`K.files`](#kfiles-files-landing-then-opening)
- Choices, comparisons and teaching: [`K.grid`](#kgrid-many-pictures-one-chosen), [`K.pair`](#kpair-the-picture-and-what-it-became), [`K.compare`](#kcompare-before-and-after-in-one-place), [`K.dodont`](#kdodont-do-and-dont), [`K.site`](#ksite-real-pages-in-one-window), [`K.wall`](#kwall-a-wall-of-examples), [`K.marks`](#kmarks-pins-gaps-and-angles-on-the-page), [`K.values`](#kvalues-an-inspector-moving-real-values), [`K.timing`](#ktiming-the-timing-instrument), [`K.settings`](#ksettings-the-same-thing-at-three-settings), [`K.sharp`](#ksharp-zoom-until-one-breaks), [`K.live`](#klive-a-live-answer-to-a-spoken-question)
- [Anything else](#anything-else)

---

## The result and the story

Saltmere's first minute is `K.hook`, `K.objects`, `K.objects`, `K.lines`, `K.desk`, `K.stack`, in that order. Start there.

### K.hook: the page, a window, its best moment

**When:** the first 15 seconds. The thing itself, moving, before anything is said about it. Saltmere 0:00.

**On the stage:** the page edge to edge. Then the same picture becomes a window: 1651 × 974 at (134, 53), a name on its tab, the address in the middle of the bar, corners 23 px. Then it fills the frame again as the camera goes in on the best moment, and becomes the window once more.

**Times:** out 0.95 s, in 1.1 s, back 0.9 s. Nothing else moves, so the page does.

```js
K.hook('opening', {
  from: 'so this is', media: 'hero-take', url: 'my-page.com', tab: 'My page',
  out: 'live in the browser', into: 'when I move over it', rect: [0, 8, 70, 70], back: 'and it comes back',
});
```

**Options:** `rect` is the close view in % of the page (x, y, width, height). `rect: false` when the take itself moves in, which is the sharpest way. Leave out `into` and `back` for a plain opening, leave out `out` too for a game or an app.

### K.objects: live 3D objects that act out a number

**When:** a fact worth a second look: one file, four days, 250 prompts. Saltmere 0:15, 0:20 and 28:24.

**On the stage, over a page:** glass discs of 196 px, the first at (214, 608), 242 px apart, over the quiet lower left of the page. Under each, a 52 px pill with the number in the accent colour. The page behind is 30 % darker. One object can have a name beside it in mono.
**On its own picture:** discs of 204 px at (168, 430), 280 px apart.

**Times:** an object arrives just before its word (0.6 s) and does what it is: the calendar's last leaf falls on "days", the counter runs up to its number, the spool turns. They all leave as fine dots in 0.5 s.

```js
K.objects('one-file', {
  from: "it's one HTML file", page: 'opening', leave: 'and I built it',
  items: [{ kind: 'html', name: 'my-page.html', value: '7', label: 'MB · one file', at: 'one HTML file', num: "I didn't write" }],
});
K.objects('what-it-took', {
  from: 'and I built it', page: 'opening',
  items: [
    { value: '4', label: 'days', at: 'four days' },
    { value: '1', label: 'thread', at: 'one thread' },
    { value: '250', label: 'prompts', about: true, at: 'about two hundred', num: 'two hundred and fifty' },
  ],
});
```

**Options:** `page` is a `K.hook`'s id: its page goes on behind, on the same clock, so no cut is seen. Or `media`, a full-frame picture. `kind`: `calendar` `thread` `counter` `html` `hourglass` `contract` `appstack`. It is guessed from the label (days, threads, prompts, files, hours, deals, apps). `media` in an item puts a clip of your own object in the disc. `at` is when the object comes, `num` when its number lands, `leave` when they all go.

### K.lines: short prompts, typed over close-ups

**When:** "most of them are one line, some are three words". Saltmere 0:25.

**On the stage:** a close-up full frame, dark at its foot. Numbered lines at the lower left, 50 px type, 80 px apart, the last one at y 886.

**Times:** 17 letters a second, each letter gathering out of fine points. A line's number ticks in when the line is whole. A line has until the next one starts: when there is no room, its first letters are already there.

```js
K.lines('short-prompts', {
  from: 'most of them are', lines: ['Make the smallest text 11 px.', 'use border gradients.'],
  media: [['most of them are', 'type-close'], ['some are three words', 'border-close', 0, 1, { cut: true }]],
  at: { lines: [['most of them are', 1], ['one line', 1]] },
});
```

**Options:** `first` is the first line's number. Two or three lines, never more.

### K.desk: the page on a screen in a room

**When:** the promise ("in this video I'll show you"), a general sentence with nothing to show, or a chapter's first picture. Saltmere 0:29.

**On the stage:** a 3D or filmed shot of a desk, full frame. The real page plays on its screen, put there corner by corner on every frame.

**Times:** the camera move is in the shot. `land` lines the shot's last frame up with the end of a phrase: the move arrives square on the screen, and the page has the frame. A shot longer than its sentence loses its start, never its speed.

```js
K.desk('in-this-video', { from: 'and in this video', plate: 'pull-back', media: 'page-scroll', land: 'like this yourself' });
K.desk('i-start-with', { from: 'I never start', plate: 'over-the-shoulder' }); // a shot with its own screen, no page to put in
```

In `media.json`: `"pull-back": { "src": "blender/pull-back.mp4", "quads": "blender/pull-back.json" }`. The file is a list of four corners a frame (top left, top right, bottom right, bottom left), or Blender's own `{ width, height, frames: [{ TL, TR, BR, BL }] }`. A still takes `"quad"`.

**Options:** `into` (the camera goes through the glass on a phrase, 1.3 s), `start` (seconds into the shot), `matte` (a clip, white where the screen is seen, for things standing in front of it).

### K.stack: the page's parts, and a new one grows in

**When:** "then I asked for a whole new section". Also, without `add`, "it has nine sections". Saltmere 0:37, the best shot of its opening.

**On the stage:** the real sections in a column, 1920 px wide each, 299 px apart, their names in mono at the left. The camera opens on the part the viewer just saw, half size, and glides out along the column.

**Times**

| Beat | What happens |
|---|---|
| `seam` | a line of light between two parts: here |
| `open` | the column parts in 0.85 s and the new part grows from its top edge, always smaller than the gap |
| `name` | an outline draws itself round it in 0.6 s, its label lands beside it |
| `close` to `there` | the camera goes in until the part is 1440 px wide |
| each picture's `at` | it sharpens into its card in 0.5 s, its caption 0.12 s later |

```js
K.stack('new-section', {
  from: 'then near the end', start: 2,
  parts: ['hero', 'features', 'history', 'pricing', 'footer'].map((k) => ({ name: '#' + k, media: 'sec-' + k })),
  add: {
    before: 3, name: '#field-day', media: 'sec-new-empty', label: [':: new section ::', 'A day on the water'],
    film: { media: 'loop', rect: [196, 0, 1528, 842], at: 'the video for it' },
    pictures: [0, 1, 2].map((i) => ({ media: 'still-' + i, rect: [225 + i * 496, 843, 477, 321], cap: ['First light', '05:42'], at: ['the pictures', 1, i] })),
  },
  at: { seam: 'something new', open: 'add a whole', name: 'new section', close: 'to this page', there: 'and it made' },
});
```

**Options:** each part is a capture of that section, 3840 px wide. `media` in `add` is the new section with its pictures still missing. `rect` is in px of the section at 1920 wide. `cam: false` centres the close view when nobody is in the corner.

### K.who: a wall of real work, one camera

**When:** once, after the opening: who is talking. About 30 s, no cuts. Saltmere 1:22.

**On the stage:** a dark glass wall turned 10° in perspective. Two large windows (1760 px wide), smaller ones under them (1155 px), tall cards in four columns at the right. What the camera looks at is sharp, the rest falls out of focus.

**Times:** the camera takes 1.1 to 1.6 s from one thing to the next and keeps drifting 0.6 % a second. Cards arrive by a scan of dots, 85 ms apart. Numbers stand on glass cards in front (600 × 440), the wall dark and soft behind. At the end a few tiles come out of it, and the first grows to the full frame, whole 0.25 s before the cut: open the next scene on that very picture.

```js
K.who('who-i-am', {
  from: 'my name is',
  big: [{ media: 'my-site', url: 'my-site.com' }, { media: 'my-app', url: 'my-app.com' }],
  small: ['one', 'two', 'three', 'four', 'five', 'six'].map((k) => ({ media: 'work-' + k, url: 'my-site.com/' + k })),
  posts: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((k) => ({ media: 'post-' + k })),
  plate: { name: 'Your Name', line: ':: what you do ::', avatar: 'face', at: 'your name', until: 'and I teach' },
  stops: [['my name is', 'small', { fill: 0.75, x: 200, y: -450 }], ['my first site', 'big:0', { arrive: true }], ['I also run', 'big:1'], ['where I share', 'small'], ['and I post', 'posts'], ["I've made a lot", null]],
  scan: 'a lot of experiments', pick: ['like this one', 'small:1', 'and I post'], wave: 'of these pages',
  tiles: [['Concepts', 'board', 'and the good ones'], ['The hero', 'hero', 'all come'], ['Layers', 'layers', 'out of'], ['The media', 'media', 'the same']], grow: 'four steps',
});
```

**Options:** a stop is `[phrase, what, { dur, fill, arrive, x, y, dx }]`. `what`: `null` (all of it), `'big'` `'small'` `'posts'` `'pills'`, `'small:1'`, or an index. The camera leaves on the phrase; with `arrive: true` it is there on it. `pick` lights one window's rim and dims its neighbours until the third phrase. `pills: [['X', phrase]]` puts names under the posts. `numbers: [{ kind, eyebrow, value, unit, about, at, act }]` are the glass cards, `numbersOff` when they go. Leave out any part you don't need.

**K.board** is the same wall with places of your own: `items: [{ media, x, y, w, h, title }]`. Use it for levels, versions or characters. `tilt: false` keeps it flat.

### K.plate: a name over a picture

**When:** a name is said and there is no wall.

**On the stage:** the picture goes soft and darker, and a glass pill lands at (144, 824): a 96 px face, the name at 52 px, one mono line.

```js
K.plate('hello', { from: "I'm", media: 'studio', name: 'Your Name', line: ':: what you do ::', avatar: 'face', until: 'and today' });
```

### K.steps: the steps, each with its own moving example

**When:** "there are four steps". Saltmere 1:54. And again at the end, as a recap.

**On the stage:** a real example of each step, full frame. One glass rail at (144, 860): every number, and the name of the one being said.

**Times:** the name opens on its word in 0.28 s as the last one closes. The picture changes between two words, 0.22 s. A still comes closer 0.8 % a second.

```js
K.steps('the-map', {
  from: 'step one', steps: ['Concepts', 'The hero', 'Layers', 'The media'],
  at: { steps: ['step one', 'step two', 'step three', 'step four'], rail: 'as pictures' },
  media: [['step one', 'board'], ['step two', 'hero-close'], ['step three', 'scroll'], ['step four', 'footer']],
});
K.steps('try-it', { from: 'if you want to try', says: true, steps: ['Ask for the page as pictures.', 'One section at a time.'], at: { steps: ['ask for', 'one section'] }, media: [['ask for', 'board'], ['one section', 'features']] });
```

**Options:** `at.rail` and `at.off` are when the rail comes and goes. `says: true` drops the rail: each step is a whole line on its own chip. `head: ['start', 'small.']` is the label before the first one.

### K.recap: one line, and the steps under it

**When:** "everything I use is linked below". Saltmere 2:17.

**On the stage:** the work or the room, full frame, dark at its foot. One 40 px line at (144, 792), the steps as chips in a row at y 894, 330 px apart.

```js
K.recap('linked', { from: 'everything I use', media: 'desk', line: ['everything I use is', 'linked below.'], steps: ['Concepts', 'The hero', 'Layers'], at: { steps: "so don't" } });
```

### K.chapter: a chapter starts

**When:** every step. The viewer knows where they are in 2 s.

**On the stage:** never a title card. The chapter's own subject, close, full frame and moving, or a shot of the room. One glass label: a 28 px mono line over a 58 px bold one. Without `eyebrow`: a light 36 px line over a heavy 64 px one.

**Times:** a straight cut in. The label rises 16 px in 0.5 s, its words one by one. It leaves before the picture changes.

```js
K.chapter('step-two', { from: 'step two is', title: ['step two,', '<em>the hero.</em>'], eyebrow: 'step 2 of 4', pos: 'top', media: [['step two is', 'hero-close'], ['so I spent', 'desk-top']], until: 'on one object' });
K.chapter('step-four', { from: 'now step four', title: ['step four,', 'I asked <em>my agent.</em>'], media: 'room-orbit' });
```

**Options:** `pos`: `'low'` (lower left), `'top'` (upper left), `'cam'` (right-aligned over the person's box). Put it where the picture is quiet.

### K.demo: the result itself

**When:** between prompts, all the time. Full frame for a thing you look at, in its window for a thing you use.

**On the stage, full frame:** one clip edge to edge. One mono label at the lower left (32 px) that grows as each part is said: "530 flowers · real bark texture · falling leaves".
**In its window:** 1536 × 916 at (192, 82), the picture exactly 16:9. With `cam: 'beside'`: 1280 × 772 at (96, 200).

```js
K.demo('the-tree', {
  from: 'at one point', media: 'tree-take',
  line: [['five hundred', '<b>530</b> flowers'], ['real bark', 'real bark texture'], ['falling leaves', 'falling leaves']],
});
K.demo('one-card', { from: 'then fix one', media: 'stats', part: { x: 520, y: 300, w: 940, h: 560 }, chips: [['then fix one', 'One thing at a time,', 'in one line.']] });
```

**Options:** `line` is the growing label and `lineOff` when it goes; `<b>` is the mono accent. `chips` are the short sans ones. `part` shows one part of the picture alone, as a card over a soft, dark copy of it. `zoom`, `marks`, `ptr`, `keys` as before. A `zoom` rect in a window is in px of 1536 × 864.

### K.numbers: what it took

**When:** two to four facts in one sentence. Saltmere 28:24.

**On the stage:** a number that an object can act out (days, threads, prompts, hours, files) gets its object: see `K.objects`. The others stand on glass cards, 600 px wide, a mono label over a light 92 px number. The first makes room as the next arrives.

```js
K.numbers('the-cost', { from: 'now what did', media: 'forest', items: [['4', 'days', 'four days'], ['1', 'thread', 'one thread'], { value: '250', label: 'prompts', about: true, at: 'about two hundred' }] });
```

**Options:** `objects: false` always uses cards. `veil` is how dark the picture behind goes (0 to 1). `leave` is when they all go.

### K.end: the last lines

**When:** the sign-off. The room, or the result, full frame.

**On the stage:** first the label "linked **below.**" at (144, 704) with chips under it at y 884. Then a title that stands in the room: turned 16°, a light line over heavy ones, 1105 px wide from (144, 90).

**Times:** each title word gathers out of fine grains in 0.3 s and is whole on its own sound. A title the voice does not say comes word by word, 0.2 s apart. A shot that ends goes on as a slow push, so the film never stops on a still.

```js
K.end('links', { from: 'the page and the skills', media: 'room', below: ['linked', 'below.'], lines: ['the page', 'the skills'], credit: ['sponsored by', 'Name'], off: 'and if you want' });
K.end('the-end', { from: 'and if you want', media: { key: 'room', from: 4 }, title: ['Build your own', 'worlds, games', 'and <em>pages.</em>'], url: 'my-site.com', at: { title: 'and if you want', url: "it's on" } });
```

**Options:** `at.title` can be one phrase a line. `url` is a mono line under the title.

### K.say: words on their own, rarely

Unchanged: `title: ['one thing', 'at a <em>time.</em>']`, `media` behind, dark and soft. Saltmere does this less than once a chapter.

---

## Prompts and the agent

### K.prompt: a real prompt, typed over the thing it changes

**When.** The film's backbone. Every time you say what you asked for: the page on the stage, the prompt typed as you read it, the page changing. Two or three short prompts can share one scene. Use the words exactly as they were written, with "…" where you cut them.

**On the stage.**
- The page's window: 1536 × 864 at (192, 134) under a 52 px glass bar. With the person on camera: 1280 wide at (96, 200). The picture pushes in 0.6 % a second.
- The prompt bar, glass, docked in the window's foot: 1380 × 132 at (270, 844); with the person 1150 × 132 at (161, 818). It comes up 0.4 s before the first word (18 px, 0.35 s). The page darkens softly behind it.
- Its tag on the top edge: `prompt 25`, and the date rolls in once the line is typed.
- The words: 40 px, or smaller so they fit on two lines. Each letter gathers out of fine points, at most 18 a second. A line stays whole for at least 1.25 s.
- Sent: the button swells, a ring leaves it (0.8 s), points fly from it to the part of the page it changes (0.62 s), a ring opens there and the page cuts to `result`.
- It leaves in points (0.42 s). The strip then takes the same place: what the code did, in mono, the key part in the second accent.
- A bar that ends one scene and opens the next stays where it is: no exit, no entrance.
- Without `url` the picture fills the frame and only the bar is over it. With the person on camera the whole picture stands clear of both, 1306 wide at (56, 40), over its own blur (`fit: false` keeps it edge to edge).

```js
K.prompt('c-hero', {
  from: 'the first version had',
  chapter: 'c',
  url: 'my-page.html',
  media: 'heroBefore',
  prompts: [
    { n: 'prompt 25', date: '23 Nov', text: 'The title should be larger, … and the picture behind it.', at: 'the title should be larger', send: 'behind it', result: 'heroAfter', to: [520, 400] },
  ],
  says: [['it moved the picture', 'one line in the stylesheet:', 'z-index'], ['and the page was', 'the same page,', '{7} MB']],
});
```

**Options.** `media`: a key, or cuts on words `[[phrase, key, from, rate, { z: [1.7, 0.8, 0.3] }], …]`; `z` frames a part of it (scale, then x and y from 0 to 1). `prompts`: `text`, `at` (typed from), `send` (read to its end), `n`, `date`, `result`, `resultAt`, `resultFrom`, `loop`, `to` (the part of the page it changes, in the page's own 1920 × 1080; `false` for no points), `keep` (leaves so many seconds after it is sent). `says` (or `chips`): `[phrase, 'words', 'key words', until?]`; a list of those in one entry builds one strip part by part. `zoom: [[phrase, [x, y, scale] | null, { dur }], …]` on the page. `tags: [[phrase, 'words'], …]` on the window's bar. `off: phrase` (the bar leaves). `fit: false` (see above). `push` (% a second, 0 to hold). `marks`, `ptr`, as everywhere.

### K.agent: the coding agent at work

**When.** The run itself: the prompt sent, the tools it used, the pictures and files that came back, the page in its own browser. Everything on it comes from the record of the real run. `app: 'claude'` (the desktop app, the default) or `app: 'codex'`.

**On the stage.**
- The app's window, whole: 1804 × 994 at (58, 43), set in the app's own type. The person's box may sit over its empty corner.
- The camera, if you give no `zoom`: in on the composer while the prompt is typed (0.9 s), out to the whole window as it is sent (0.8 s), in on the thread (1.1 s), where it follows what is new, and out again before the preview opens. A long prompt is pasted in, then read whole.
- Beats that name one thing tilt the window 7° and soften what is further away; the focus racks from part to part.
- Rows come in 0.5 s each, their four dots turning while they run. Pictures wait as points from the moment they are asked for, and arrive by a slanted scan (0.15 s apart).
- The preview pane slides in from the right in 0.8 s; the thread fades and comes back in its narrower column.

```js
K.agent('g-run', {
  from: 'this is the run',
  chapter: 'g',
  session: 'A new section',
  prompt: 'Add one new section right before pricing. Make three pictures for it in the colours of the page.',
  rows: ['Read · my-page.html', { text: 'Three pictures, then the section.' }, 'Make 3 pictures, 16:9', 'Edit · my-page.html'],
  images: ['pic1', 'pic2', 'pic3'],
  files: ['pic-1.png', 'pic-2.png', 'pic-3.png'],
  preview: 'newSection',
  previewTitle: 'my-page.html',
  at: { prompt: 'i asked for', send: 'in the colours', rows: ['first it read', 'three pictures', 'it made them', 'and then it wrote'], images: ['they came back'], preview: 'here it is' },
});
```

A long prompt taken apart, phrase by phrase, then the pictures it made:

```js
K.agent('b-shape', {
  from: 'here is the shape',
  chapter: 'b',
  rows: [{ tool: 'Make 3 pictures', detail: 'Design a finished website section, 16:9. Use the picture only for its style. The heading exactly: Field access.', until: 'the picture comes back',
    marks: [['Design a finished website section', 'design a finished'], ['only for its style', 'use the picture'], ['exactly: Field access', 'the exact words']] }],
  images: ['pic1', 'pic2', 'pic3'],
  at: { rows: ['design a finished'], images: ['the picture comes back'] },
  zoom: [['design a finished', 'row:0'], ['the picture comes back', 'images']],
});
```

A few words and a screenshot, three times, in Codex:

```js
K.agent('e-shots', {
  from: 'i also send screenshots',
  chapter: 'e',
  app: 'codex',
  session: 'My page',
  preview: 'hero',
  previewPage: 'wholePage',
  prompts: [
    { text: 'bento layout', attach: ['shot1'], at: 'bento layout' },
    { text: 'like the hero', attach: ['shot2'], at: 'like the hero' },
  ],
});
```

**Options.** `rows`: `'Edit · game.js'`, or `{ text }`, `{ media: [keys], cols, ratio }`, `{ files: [names] }`, `{ tool, detail, open, until, marks }`, in any order. `at`: `prompt`, `send`, `rows`, `images`, `files`, `reply`, `preview`, `tasks`. `zoom: [[phrase, part, { fill, fx, fy, dur, lens }], …]` with part `'prompt'`, `'sent'`, `'row:2'`, `'images'`, `'files'`, `'reply'`, `'preview'`, `'thread'`, any part of the app by its own name (`'menu+composer'`), or `null` for the whole window; `lens: false` keeps it flat; `zoom: []` shows the whole window all along. `attach` (pictures sent with the prompt). `previewPage`: a still of the whole page, under the live clip of its first screen; `previewY`, `previewScroll: [[phrase, y, seconds], …]` in page px; `previewTab`. `model: 'Opus 5.5'` or `{ name, level }`. `menu: { at, until, pick: [[phrase, 'High'], …] }` opens the model menu. `next: { text, at, send }`: a note queued while it works. `talk: { text, at, until }`: said into the microphone. `right`, `tasks`, `side` (the chats in its sidebar). `strip` (see K.dialog). `state: (t, st) => st`: anything else the app can show.

### K.dialog: settings and dialogs, one click a word

**When.** Connecting a tool, changing a setting: the two or three clicks someone has to copy. Never for a click that does not matter.

**On the stage.** The settings window, 1016 × 700, fills the frame (1.42 times, 1.48 from the second click) and leans towards what is clicked. The pointer arrives on each word and presses. The dialog opens in 0.3 s, the window behind it dims to 85 % and blurs 1.8 px; the name is typed in 0.4 s with its field lit, the button is pressed, the dialog goes and the new line is in the list. The glass strip is 40 px high type at y 896.

```js
K.dialog('a-connect', {
  from: 'setting it up',
  chapter: 'a',
  title: 'Settings',
  nav: ['General', 'Account', 'Connectors'],
  page: 'Connectors',
  sub: 'Let the agent use your other apps.',
  button: 'Browse connectors',
  dialog: { type: 'Drive', hint: 'Search connectors', result: { name: 'Drive', text: 'Your files, in the chat.', icon: 'driveIcon' }, ok: 'Connect', done: 'Connected' },
  at: { title: 'open settings', page: 'then connectors', button: 'search for', ok: 'click connect', done: 'and that is it' },
  strip: ['setting it up', 'it takes about {30} seconds', 'open settings'],
});
```

**Options.** A form instead of a search: `dialog: { title, fields: [['Name', 'ocean'], ['URL', 'https://…']], ok: 'Add' }` with `at.fields`. `strip: [phrase, words, until?, [x, y]?]`, or a list of them; also on K.agent, K.code and K.files.

### K.code: a real file, and what it makes

**When.** The file is the subject: a design file, a skill, a level, forty lines of code. Show the lines the words are about.

**On the stage.** Three layouts, chosen by what you give it:
- With `side`: the file 740 × 819 at (120, 130), 26 px mono; what it makes 892 × 502 at (884, 130), a ring on the part the lines draw, its label under it.
- With `side` and `note`: the file 1080 × 864 at (144, 108), the picture small (520 × 293), and two lines on glass.
- Alone: 1536 × 848 at (192, 116), or as tall as a short file needs.
The file scrolls to its lines in 0.55 s on their word, and they light up. Without `lines` it scrolls slowly by itself.

```js
K.code('d-file', {
  from: 'i write it down',
  chapter: 'd',
  file: 'DESIGN.md',
  text: '# My page\n\n## Fonts\n- Sans: Geist\n\n## Spacing\n- Sections 200 to 300px apart\n',
  side: [['i write it down', 'hero'], ['the spacing', 'sections']],
  label: 'the page',
  lines: [['the fonts', 3, 4, { label: 'the fonts' }], ['the spacing', 6, 7, { label: 'the spacing', ring: [5, 55, 90, 34] }]],
});
```

**Options.** `text`, or `media` (a text entry). `lines: [[phrase, first, last, { ring: [x, y, w, h] in % of the picture, label }], …]`. `label` (before the first). `note: ['a skill is', 'a small <em>file.</em>']` with `at.note`.

### K.files: files landing, then opening

**When.** Real files the work left behind, in the project's own folder.

**On the stage.** A folder window in the middle (1728 × 544 for three pictures). Each picture lands by the scan, 0.3 s apart, with its name and size under it. On its word one grows out of its place to 1484 × 830 at (218, 72) in 0.6 s, with a line about it at (144, 936); from one open file to the next it is a cut; then it goes back to the folder.

```js
K.files('g-media', {
  from: 'and they landed in',
  chapter: 'g',
  path: 'my-project › media',
  items: [{ name: 'pic-1.png', size: '1.9 MB', thumb: 'pic1' }, { name: 'pic-2.png', size: '1.8 MB', thumb: 'pic2' }, { name: 'pic-3.png', size: '1.9 MB', thumb: 'pic3' }],
  open: [['the first', 0], ['the second', 1], ['it looked at them', null], ['and it picked', 0, ':: picked :: media/<b>pic-1.png</b>']],
  pick: ['and it picked', 0],
});
```

**Options.** `at.items` (when each lands). `items[].about` (its line when it is open). `open: [[phrase, index | null, 'a line'?], …]`. `pick: [phrase, index]`: a scan passes over the one that is kept and its rim stays lit.

---

## Choices, comparisons and teaching

All of these use the film's one glass and one window. What they share:

- **Labels** (`chips`): `[phrase, words, key words, until?]`, lower left, 144 px in, 97 px up, 40 px type on glass. They rise 16 px in 0.5 s. Numbers roll in. `':: words ::'` is a small mono label. The key words take the accent colour. `' · '` is a wide dot between two facts.
- **A prompt bar** (`prompts`): `{ at, text, n, date, end, to }`. It is 132 px high, 40 px type; letters gather out of fine points, the button lights, and if `to: [x, y]` is given, points fly to that place on the page and a ring opens there.
- **Places on a page** are px of its own 1920 × 1080 frame, whatever size the window is.
- **The person's box** (320 px at 1456, 652) stays free when `cam` is set: windows become 1280 px wide at 96, 200.
- A media entry is a key, `{ key, from, rate }`, or cuts on words: `[[phrase, key, from s], …]`.

### K.grid: many pictures, one chosen

**When:** "I made six and kept one." Concepts, level art, characters, icons, shots.

**On the stage:** six tiles of 568 × 319.5 px, 8 px apart, from 100, 100 (four: 706 px wide; ten: 336 px; eleven or twelve: 419.5 px; a short last row sits in the middle). Beside the person: 520 px. They are there at the cut, or arrive by a scan of dots (0.7 s each, a row every 0.16 s). On the pick a thin scan crosses the chosen one in 0.42 s, its rim lights, the others go to 35 % in 0.4 s. 0.9 s later it grows to the whole frame in 0.9 s. The block grows as one, 0.6 % a second.

```js
K.grid('six-heroes', {
  from: 'I made six', items: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  pick: { i: 3, at: 'I kept this one' },
  chips: [['I made six', ':: first drafts :: 6 versions of the hero']],
});
```

**Options:** `cols`, `ratio`, `place: [tile width, gap, left, top]`, `push` · `at: { items }`: one phrase (row by row) or a phrase each · `pick.stay`: it stays in its place with its rim lit (the way to use it beside the person) · `pick.hold`: seconds before it grows · several picks in a list: each lights 0.08 s after the last · `focus: [[phrase, [0, 1]], [phrase, [2, 3]]]`: those two tiles move out to a pair, then the next two take their places · `then: [{ at, items, cols, pick }]`: a second set takes over in the same scene.

### K.pair: the picture and what it became

**When:** "this is the picture, and this is the page." Two tools, two versions, a reference and the result.

**On the stage:** two panels of 834 × 469 px at 120 and 966, y 305, with `:: the picture ::` and `:: the page ::` 66 px above, in mono. Beside the person they sit at y 150. The left one is there at the cut; the right one rises 18 px in 0.55 s on its word, its label 0.15 s later.

```js
K.pair('picture-and-page', {
  from: 'this was the picture', left: 'concept', right: { key: 'page-live', from: 1.2 },
  labels: ['the picture', 'the page'], at: { right: 'and this is the page' },
  chips: [['built from it', 'built', 'from it.']],
});
```

### K.compare: before and after in one place

**When:** the same framing twice: dark and light, before and after a note, a picture and the page built from it.

**On the stage:** with `url`, the page window (1536 px wide at 192, 82) with both names in the glass at its foot and a caption between them. A 3 px line of light crosses and the after is there behind it: 1.1 s. With `half: true` it comes in from the right in 1.2 s, stops in the middle and keeps swaying 14 %, so both halves stay readable. With `card: true`, a 1392 × 783 px picture at 264, 52 and a label below; the wipe takes 0.5 s. With neither, the whole frame.

```js
K.compare('dark-and-light', {
  from: 'this is dark mode', url: 'my-page.com', half: true, before: 'hero-dark', after: 'hero-light',
  labels: ['dark', 'light'], caption: 'one colour changed', at: { after: 'and this is light', caption: 'one colour' },
});
```

**Options:** `soft: true`: no line, a 180 px soft edge in 0.8 s · `sync: true`: both clips run from the scene's start · `dur` · `zoom: [[phrase, [x, y, w, h]], …]`.

### K.dodont: do and don't

**When:** you teach a habit: what most people type, and what works.

**On the stage:** two whole demos 840 px wide at 100 and 980, a hairline between them, `:: don't ::` in red and `:: do ::` in cyan above, thin rims in the same colours, the prompt typed on a glass strip under the picture (30 px), one line of words under that (32 px). Each half arrives in 0.5 s, 20 px up. With `wipe: true` both take one place, 1160 px wide at 380, 152, and the second wipes over the first with a soft 180 px edge in 0.8 s.

```js
K.dodont('ask-for-pictures', {
  from: 'most people type', wipe: true, at: { dont: 'most people type', do: 'I ask for pictures' },
  dont: { agent: { media: 'page-before', under: 'page-tall', title: 'My page', url: 'index.html' }, prompt: 'add a pricing section.', label: 'what most people type' },
  do: { agent: { media: 'page-after', under: 'page-tall', title: 'My page', url: 'index.html' }, prompt: 'Give me some concepts for a pricing section.', label: 'I ask for pictures first.' },
});
```

**A half takes** `media` (a picture or a clip) · `agent: { media, under, title, tab, url }` (the agent's window with the prompt as a bubble and the page in its pane; `under` is a tall capture that fills the pane below the clip) · `prompt` or `code` alone (typed in a window; `title` names it) · `html` (792 px wide) with `draw(t, el)` · `prompts: [{ at, text, end }, …]` for several short ones in a row · `label`, where `{100}` rolls in as a number · `at`, `end`: when the prompt is typed · `strip: false`. Also `top`, `labels: { dont, do }`.

### K.site: real pages in one window

**When:** "I look in three places." Galleries, docs, libraries, a post about them.

**On the stage:** the window, 1676 × 994 px at 122, 43, its page exactly 16:9. Each page comes up over the last in 0.3 s and its address types itself in 0.35 s. A tall capture rests 0.8 s, then scrolls 60 px a second. A post stands beside the site it names: the window moves to 1113 px wide in 1.2 s, the post (544 px, on glass) slides in from the right a second after. A label moves the window up to 1360 px wide first, so it is never over the page; beside the person the window stays and the label sits on it.

```js
K.site('where-i-look', {
  from: 'I look in three',
  sites: [
    { at: 'I look in three', media: 'site-gallery', url: 'a-gallery.com', ptr: [['I look in three', 1500, 820], ['then the fonts', 960, 430]] },
    { at: 'then the fonts', media: 'site-fonts', url: 'a-font-library.com' },
    { at: 'and the docs', media: 'site-docs', url: 'docs.example.com' },
  ],
  post: { at: 'I keep a short list', until: 'then the fonts', media: 'my-post' },
  chips: [['ask for ten', 'ask for 10 pricing sections', ':: from real products ::']],
});
```

### K.wall: a wall of examples

**When:** "I've made a lot of these." Your work, your posts, everything the film will use, in one shot.

**On the stage:** every example is a window on one slab, turned 10° in perspective with a shallow focus; two big ones (`big: true`) on top, three to a row below, posts in four columns at the right. The camera opens on the windows, then flies to each stop in 0.6 to 1.3 s, dipping back on the way, and keeps drifting. `soft` puts the wall out of focus behind a name or a card.

```js
K.wall('my-work', {
  from: 'my name is',
  tiles: [{ media: 'site-a', url: 'a.com', big: true }, { media: 'site-b', url: 'b.com', big: true }, { media: 'page-1' }, { media: 'page-2' }, { media: 'page-3' }],
  posts: ['post-1', 'post-2', 'post-3', 'post-4'], at: { posts: 'and I post' },
  stops: [['I teach at', 0], ['I also run', 1], ['where I share', 'tiles'], ['and I post', 'posts'], ["I've made a lot", 'all']],
  pick: [['like this one', 3]], soft: [['my name is', 'I teach at']],
});
```

### K.marks: pins, gaps and angles on the page

**When:** you name a part of the page, or say a distance or an angle.

**On the stage:** a pin is a 14 px dot on the thing, a 2 px line and a glass chip; the dot lands first, the chip 0.2 s later. A gap is a bracket that draws itself in 0.6 s with its name beside it. An angle draws its line and arc. A ring closes round a part from 44 px to 14 px away in 0.45 s. In the page window with `url`, else on the whole frame.

```js
K.marks('two-fonts', {
  from: 'the page uses one', media: 'hero',
  pins: [['one family', [300, 214], [88, 112], 'Geist', 'one family'], ['with its mono', [1730, 747], [1220, 650], 'GEIST MONO', 'small labels', undefined, 'mono']],
});
K.marks('more-space', {
  from: 'we need more space', url: 'index.html', media: 'features',
  gaps: [['between sections', [150, 540, 300], 'spacing between sections']],
  prompts: [{ at: 'we need more space', text: 'We need more spacing between sections.', n: '35', date: '21 Nov' }],
});
```

**Options:** `pins`: `[phrase, [x, y] of the thing, [x, y] of the chip, big words, small words, until, 'mono']`; with no big words, `'accent · details'` sets the first part in the accent colour · `gaps`: `[phrase, [x, y, length], words, until, 'across']` · `angles: [[phrase, [x, y], 45, until]]` · `rings: [[phrase, [x, y, w, h], until]]` · `zoom: [[phrase, [x, y, w, h] or null, { fill, dur }]]`: the marks stay on their places.

### K.values: an inspector moving real values

**When:** you explain a number: weight, spacing, radius, speed. The thing itself has to change as you say it.

**On the stage:** the page, 1172 px wide at 144, 96; beside it glass cards of 436 px at 1340, stacked from y 150, a hairline from each to the thing it measures. A value moves over 0.9 s from its word, its knob with it. A live page (`page`, real HTML at 1920 × 1080) changes with it through `set`.

```js
K.values('heading-and-label', {
  from: 'the headline is thin', url: 'index.html',
  css: '.h{position:absolute;left:0;right:0;top:300px;text-align:center;font:640 92px/1.1 var(--sans)}',
  page: '<p class="h">Reading the Coast</p>',
  cards: [{
    title: 'heading', name: 'Geist', to: [1290, 340],
    rows: [
      { k: 'weight', min: 100, max: 900, from: 640, to: [['is thin', 400]], set: ['.h', 'fontWeight'] },
      { k: 'letter-spacing', min: -0.1, max: 0.1, zero: 0, from: 0, dp: 3, unit: 'em', to: [['pulled tight', -0.025]], set: ['.h', 'letterSpacing'] },
    ],
  }],
});
```

**Options:** a captured clip with `media` instead of `page` · a card's `at`, `then: [[phrase, new title]]`, `names: [[phrase, name, font]]`, `y` · a row of words: `{ k: 'case', from: 'as typed', to: [[phrase, 'uppercase']], set: ['.l', 'textTransform', { uppercase: 'uppercase' }] }` · `zoom`, `prompts`.

### K.timing: the timing instrument

**When:** you teach motion: how long, how far apart, which curve.

**On the stage:** a real heading in a window (1480 × 515 px at 220, 60) that plays live; under it the same clock on glass (1480 × 379 px): one bar a word, the playhead, the milliseconds, the ease curve with a dot riding it, and five values that light on their words.

```js
K.timing('words-arrive', {
  from: 'now look at the headings', url: 'index.html', words: ['Reading the Coast', 'in Real Time'], over: 'features',
  motion: { dur: 520, gap: 44, rise: 0.36, blur: 5, ease: [0.2, 0.72, 0.22, 1], easeName: 'ease out' },
  plays: [['now look at the headings', 0.2], ['one after the other', 1]],
  lit: [['each word fades in', 'opacity', 'rises a little'], ['rises a little', 'rise', 'comes out of a blur'], ['one after the other', 'gap']],
  tags: [['now look at the headings', '0.2× speed', 'one after the other'], ['one after the other', 'real speed']],
});
```

**Options:** `media`: the page behind the heading · `under`: a line below it · `plays: [[phrase, speed]]` · `gaps: [[phrase, ms]]`: the delay changes and the bars slide · `prompt: { at, text, n, until }`: the panel makes room for the prompt, and the heading plays again where it lands · `full: [[phrase, until, 'page clock 0.25×']]`: the heading fills the frame · `tilt: { from, until, focus: [[phrase, 'heading' or 'bars']] }`: one lens beat · `three: { at, items, pick, pickAt, note }`: the window shrinks into the middle one of three settings.

### K.settings: the same thing at three settings

**When:** "too little, right, too much."

**On the stage:** three windows 580 px wide at 58, 670 and 1282, y 190, only one setting different; under each its bars, its value in 54 px and a short line. On its word the right one gets a 2 px glow and the others go to 45 %. A note with the curve can come in below.

```js
K.settings('the-delay', {
  from: 'I keep the delay', words: ['Reading the Coast', 'in Real Time'], plays: [['I keep the delay', 1]], at: { pick: 'keep it short' },
  items: [{ gap: 0, big: '0 ms', small: 'all at once' }, { gap: 44, big: '44 ms', small: 'keep it 40–90 ms' }, { gap: 180, big: 'too slow', small: 'over 90 ms' }],
  note: { at: 'never use bounce', text: 'ease out,', key: 'never bounce', small: 'cubic-bezier(.2, .72, .22, 1)' },
});
```

**Options:** `media` in an item instead of `gap`: three pictures or clips · `pick`: which one is right (1).

### K.sharp: zoom until one breaks

**When:** you teach a format: why a shape stays sharp and a picture does not.

**On the stage:** the shape draws itself as a line in 1.3 s and fills, on an 834 × 660 px panel in the middle. On `points` its anchor points show for 1.3 s. On `beside` it moves right, the picture joins it at the left, and both zoom into the same tip, 1 to 14 times in 2.5 s.

```js
K.sharp('png-and-svg', {
  from: 'then it was traced', pixels: 'logo-png', shape: 'M50 5L95 95L5 95Z', viewBox: [0, 0, 100, 100], tip: [50, 8],
  names: ['logo.png', 'logo.svg'], at: { points: 'shapes, not pixels', beside: 'sharp at any size' },
  chips: [['shapes, not pixels', ':: an SVG :: shapes, not pixels', '', 'sharp at any size'], ['the file is tiny', 'logo.png 1.3 MB · logo.svg 3 KB']],
});
```

`pixels` is a PNG with a transparent ground: the kit finds where its ink is, so both zoom into the same place.

### K.live: a live answer to a spoken question

**When:** a real answer from a talk or a webinar, kept as it was said.

**On the stage:** the question on glass at the lower left for 2.7 s (56 px, 144 px in). The person in a larger box, 400 px at 1376, 572, with where it was recorded in its foot. What they talk about plays at 68 % at the top left, over its own blurred light. What they would type lands in a prompt bar 1206 px wide; numbers they say line up at the top.

```js
K.live('how-long', {
  from: 'the minimum would be', key: 'W1', question: 'How long do I usually take?', tag: 'Weekly webinar · example.com',
  media: [['the minimum would be', 'page-live'], ['an entire app', 'app-live']],
  stats: [['three hours', '3 hours'], ['a full day', '24 hours']],
});
```

**Options:** `key`: the paragraph said on camera (found by time if left out) · `full: true`: the demo fills the frame · `frame: { s, x, y }` · `prompts` · `hold`: how long the question stays · `eyebrow`.

---

## Anything else

Build it with `K.custom` from the same parts, never with a new style: `tglass` for anything that holds words, `K.win` for a window, `L.typeFx` for typing, `L.tick` for numbers, `L.scanReveal` for pictures arriving, `F.pair` for footage.

```js
K.custom('two-names', {
  from: 'it has two names', media: 'hero',
  html: '<div class="fullp">' + K.pic('m full') + '</div><div class="tglass pill nm" style="left:144px;bottom:108px;padding:14px 26px"><span class="t"></span></div>',
  draw: (t, $, s) => {
    F.pop($('.nm'), t, s.from + 0.2);
    L.typeFx($('.t'), t, { text: 'two names, one page', at: L.typeFx.lin(19, s.from + 0.4, 1.2) });
    return F.pair($('.m'), t, [[s.from, 'hero']]);
  },
});
```
