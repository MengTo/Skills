#!/bin/zsh
# new.sh DIR : a new techniques-short project folder: short.json (a starting plan to edit), script.md, rec/takes.mjs,
# scenes.py, ledger.md and the folders the kit writes to. Nothing is spent; nothing outside DIR is touched.
K=${0:A:h}; E=$K/../example; D=${1:A}; [ -e $D/short.json ] && { echo "$D/short.json already there"; exit 1; }
mkdir -p $D/{voice/raw,rec/out,twin/slots,twin/out,overlay/out,sec,out,judge}
python3 - $E/short.json $D/short.json <<'PY'
import json, sys
C = json.load(open(sys.argv[1]))
C['name'] = 'NEW techniques short'
C['main'] = [['hook', 'H', 0, None, .2, 0], ['s1', 'A', 0, None, 0, .22], ['s2', 'B', 0, None, 0, 0], ['mid', 'M', 0, None, 0, .2], ['s3', 'C', 0, None, 0, 0], ['s4', 'D', 0, None, 0, .35]]
C['ends'] = {'ig': ['end', 'EI', 0, None, 0, .45], 'yt': ['end', 'EY', 0, None, .1, .45]}
C['voice'] = {'paras': ['H', 'A', 'B', 'M', 'C', 'D', 'EI', 'EY'], 'ref': 'A'}
C['scenes'] = {'hook': {'kind': 'pane', 'take': 'hook', 'keys': [[0, 'FULL']], 'melt': [690, 90]},
  's1': {'kind': 'full', 'take': 's1', 'keys': [[0, 'FULL'], [2.0, 'FULL'], [3.6, 720, 700, 800]], 'tone': True},
  's2': {'kind': 'full', 'take': 's2', 'keys': [[0, 'FULL']]}, 'mid': {'kind': 'pane', 'take': 'mid', 'keys': [[0, 'FULL']], 'melt': [735, 90]},
  's3': {'kind': 'full', 'take': 's3', 'keys': [[0, 'FULL']]}, 's4': {'kind': 'full', 'take': 's4', 'keys': [[0, 'FULL']]},
  'end-ig': {'kind': 'pane', 'take': 'end', 'keys': [[0, 'FULL']], 'melt': [590, 130]}, 'end-yt': {'kind': 'pane', 'take': 'end', 'keys': [[0, 'FULL']], 'melt': [590, 130]}}
C['text'] = {'show': {'One,': '1.', 'Two,': '2.', 'Three,': '3.', 'Four,': '4.'}, 'fix': {}, 'pages': [], 'chips': [], 'notes': [],
  'cover': {'until': 131, 'logo': '', 'title': 'TITLE', 'sub': 'How I made this'},
  'ask': {'cut': 'ig', 'top': 584, 'lead': 'Comment', 'word': 'KEYWORD', 'idx': [0, 1], 'subs': []}}
C['sound'] = {'kit': '', 'music': None, 'typing': True, 'cues': []}
C['check'] = {'banned': []}
json.dump(C, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
PY
cat > $D/rec/takes.mjs <<'JS'
// One take per scene: node rec.mjs (through take.sh DIR NAME). See the kit's example/takes.mjs for a full set.
export const page = 'page.html';            // a copy of the page beside this file, or an http URL
// export const patch = (html) => html.replaceAll('RealBrand', 'MadeUpName');   // served copy only
export default {
  hook: (rec) => rec.session({ W: 1440, H: 1280 }, async (s) => {
    await s.ready('document.readyState === "complete"'); await s.place(1200, 900); await s.settle(1500);
    await s.clip(async (c) => { await c.wait(0.2); await c.move(900, 500, 1.2); await c.path([[820, 420], [960, 380]], 2); await c.wait(3); });
  }),
};
JS
cp $E/scenes.py $D/scenes.py
printf '# Script\n\nAbout 55 s. [CAM] = the twin, half layout. Digits on screen.\n\n- H [CAM] I made this ... Here’s how I did it.\n- 1 One, ...\n- 2 Two, ...\n- M [CAM] ...\n- 3 Three, ...\n- 4 And four, ...\n- E-ig [CAM] Comment KEYWORD, and I’ll send you ..., plus the full video.\n- E-yt [CAM] The full video is N minutes, and it’s in the description.\n\nFacts and where each comes from:\n' > $D/script.md
printf '# Ledger\n\nEvery quote, spend and public action, one line each.\n\n' > $D/ledger.md
echo "made $D"; ls $D
