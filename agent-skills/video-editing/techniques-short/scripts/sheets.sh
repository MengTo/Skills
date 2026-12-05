#!/bin/zsh
# sheets.sh DIR CUT : what the judges look at, in DIR/judge/CUT: overview.jpg (a frame every 1.5 s, 8 across),
# one strip per section (6 frames across its length, at 360 px wide: motion and timing) and full frames at each
# section's middle (type, glare, crops). Give judges these plus BRIEF.md (references/judging.md), never your opinion.
D=${1:A}; c=$2; f=$D/out/$c.mp4; o=$D/judge/$c; rm -rf $o; mkdir -p $o
ffmpeg -nostdin -v error -i $f -vf "fps=1/1.5,scale=270:480,tile=8x5:padding=6:color=black" -q:v 3 -frames:v 1 $o/overview.jpg
python3 - $D $c $f $o <<'PY'
import json, sys, subprocess as sp
D, c, f, o = sys.argv[1:]; C = json.load(open(f'{D}/short.json')); FPS = C.get('fps', 60)
for s in json.load(open(f'{D}/timeline-{c}.json'))['sections']:
    a, d = s['start'] / FPS, s['frames'] / FPS; name = s['name']
    sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{a + .05:.3f}', '-t', f'{d - .1:.3f}', '-i', f, '-vf', f'fps={6 / d:.4f},scale=360:640,tile=6x1:padding=6:color=black', '-frames:v', '1', '-q:v', '3', f'{o}/strip-{name}.jpg'])
    sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{a + d / 2:.3f}', '-i', f, '-frames:v', '1', '-q:v', '2', f'{o}/mid-{name}.jpg'])
PY
ls $o
