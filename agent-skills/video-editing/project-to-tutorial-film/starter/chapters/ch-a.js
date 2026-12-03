/* Chapter a. One file per chapter, one owner per file. Every time is a phrase the voice says; run
   `node tools/anchors.mjs` after every change. The scene types are in engine/kit.js; delete these and write your own. */
K.say('a-open', {
  from: 'this is the page',
  chapter: 'a',
  title: ['delete this and', 'show the <em>result.</em>'],
  chips: [['write your own opening', 'the first second:', 'the real thing, moving']],
});

K.numbers('a-numbers', {
  from: 'one afternoon',
  chapter: 'a',
  items: [
    ['1', 'afternoon'],
    ['40', 'prompts, about'],
  ],
  at: { items: ['one afternoon', 'forty prompts'] },
});

K.code('a-code', {
  from: 'every scene starts',
  chapter: 'a',
  file: 'chapters/ch-a.js',
  text: "K.demo('a-hero', {\n  from: 'this is the page',   // a phrase, never a number\n  media: 'hero',\n  url: 'my-page.html',\n  chips: [['forty prompts', 'every prompt', 'below']],\n});",
  lines: [
    ['on a phrase', 2, 2],
    ['the picture moves', 3, 5],
  ],
});
