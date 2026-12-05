# timeline.py DIR : the short's voice track and section times for every cut, from short.json and the voice paragraphs.
# Reads DIR/voice/P.mp3 and DIR/voice/P-aligned.json ([[word, t0, t1], ...]) for every paragraph P named in short.json,
# levels each paragraph to the first one, cuts the sections ("main" in order, then the cut's own "ends" entry),
# and writes DIR/voice-CUT.wav (48 kHz mono) and DIR/timeline-CUT.json ({frames, sections: [{name, start, frames,
# words: [[word, t0, t1] in section seconds]}]}). Prints every section's words with their index and time:
# the indices are what the text layer's pages and prompts point at.
import json, sys, os, wave, numpy as np, subprocess as sp
os.chdir(sys.argv[1] if len(sys.argv) > 1 else '.'); C = json.load(open('short.json'))
R = 48000; FPS = C.get('fps', 60); SPF = R // FPS
def load(p): return np.frombuffer(sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, '<f4').copy()
used = sorted({e[1] for e in C['main']} | {e[1] for e in C['ends'].values()})
paras = C.get('voice', {}).get('paras') or used
P = {k: load(f'voice/{k}.mp3') for k in paras}; Wd = {k: json.load(open(f'voice/{k}-aligned.json')) for k in paras}
def rms(x): e = np.sqrt(np.convolve(x * x, np.ones(960) / 960, 'same')); return float(np.sqrt((x[e > .02] ** 2).mean()))
ref = rms(P[C.get('voice', {}).get('ref', paras[0])])
for k in P: P[k] *= ref / rms(P[k]); print(k, round(len(P[k]) / R, 2), 's')
for cut, end in C['ends'].items():
    out = []; tl = []; N = 0
    for name, k, a, b, lead, tail in C['main'] + [end]:          # (name, paragraph, in, out or null, lead silence, tail silence)
        x = P[k]; b = b or len(x) / R; y = x[int(a * R):int(b * R)].copy(); f = int(.008 * R); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
        y = np.concatenate([np.zeros(int(lead * R), 'f'), y, np.zeros(int(tail * R), 'f')]); fr = int(np.ceil(len(y) / SPF)); y = np.concatenate([y, np.zeros(fr * SPF - len(y), 'f')])
        ws = [[w, round(t0 - a + lead, 3), round(t1 - a + lead, 3)] for w, t0, t1 in Wd[k] if a - .02 <= t0 < b - .02]
        tl.append(dict(name=name, start=N, frames=fr, words=ws)); out.append(y); N += fr
    y = np.concatenate(out); w = wave.open(f'voice-{cut}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    json.dump(dict(frames=N, sections=tl), open(f'timeline-{cut}.json', 'w'))
    print(f'\n{cut}: {N} frames, {N / FPS:.2f} s')
    for s in (tl if cut == list(C['ends'])[0] else tl[-1:]):
        print(f"  {s['name']} start {s['start']} frames {s['frames']} ({s['frames'] / FPS:.2f} s)")
        print('   ', ' '.join(f"{i}:{w}@{t0:.2f}" for i, (w, t0, t1) in enumerate(s['words'])))
