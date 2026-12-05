# lipsync.py DIR : how far each twin clip's mouth sits from the cut's voice, in ms (want under about 40 ms).
# The twin's own audio track is HeyGen's copy of its slot, so cross-correlating it (moved by twin_start) with the
# cut's voice over that section gives the picture-to-sound offset as it will play.
import json, os, sys, subprocess as sp, numpy as np
os.chdir(sys.argv[1]); C = json.load(open('short.json')); FPS = C.get('fps', 60); R = 16000
SL = json.load(open('twin/slots.json')) if os.path.exists('twin/slots.json') else {}
def load(p): return np.frombuffer(sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, '<f4')
def env(x): e = np.abs(x); return np.convolve(e, np.ones(80) / 80, 'same')
worst = 0
for name, sc in C['scenes'].items():
    if sc.get('kind') != 'pane': continue
    cut = name[4:] if name.startswith('end-') else list(C['ends'])[0]; sec = 'end' if name.startswith('end-') else name
    S = {s['name']: s for s in json.load(open(f'timeline-{cut}.json'))['sections']}; s = S[sec]
    tw = sc.get('twin', name); ts = sc.get('twin_start', SL.get(tw, {}).get('lead', 0))
    v = load(f'voice-{cut}.wav')[int(s['start'] / FPS * R):int((s['start'] + s['frames']) / FPS * R)]
    t = load(f'twin/out/{tw}.mp4'); a = int(ts * R); t = t[a:a + len(v)] if a >= 0 else np.concatenate([np.zeros(-a, 'f4'), t])[:len(v)]
    n = min(len(v), len(t)); ev, et = env(v[:n]), env(t[:n]); ev -= ev.mean(); et -= et.mean()
    c = np.correlate(et, ev, 'full')[n - 1 - 800:n - 1 + 801]; lag = (np.argmax(c) - 800) / R * 1000
    worst = max(worst, abs(lag)); print(f'{name:10s} twin {tw:10s} mouth {"late" if lag > 0 else "early"} by {abs(lag):.0f} ms')
print('PASS' if worst <= 40 else 'FAIL', f'(worst {worst:.0f} ms)')
