# mix.py DIR CUT : voice + music (under it, ducked under speech) + sound effects on what is seen -> DIR/mix-CUT.wav
# (48 kHz stereo, -14 LUFS integrated, peaks under about -1.5 dBTP). short.json "sound":
#   kit   : a folder of effect takes named ROLE_1.wav, ROLE_2.wav ... (key, key-space, key-return, send, click, hl, scan,
#           open, whoosh-in, whoosh-out, gen-arrive ...); takes rotate so no sound repeats twice in a row
#   music : {file, start (s into the file), under (LU under the voice, default 15.5), duck (dB under speech, 4.5)}
#   cues  : [[role, section, seconds into the section, dB], ...]; a section "end" means the cut's own ending
#   typing: true (default): every prompt chip in short.json "text" gets a key per letter as its text appears,
#           then a return and a send, on the same times the text layer types it
import json, sys, os, glob, subprocess as sp, numpy as np
from scipy.signal import fftconvolve
os.chdir(sys.argv[1]); cut = sys.argv[2]; R = 48000
C = json.load(open('short.json')); FPS = C.get('fps', 60); SND = C.get('sound', {})
def load(p, ss=0, d=None, ch=1):
    a = ['ffmpeg', '-nostdin', '-v', 'error', '-ss', str(ss)] + (['-t', str(d)] if d else []) + ['-i', p, '-ac', str(ch), '-ar', str(R), '-f', 'f32le', '-']
    x = np.frombuffer(sp.run(a, capture_output=True).stdout, '<f4').copy(); return x.reshape(-1, ch) if ch > 1 else x
tl = json.load(open(f'timeline-{cut}.json')); S = {s['name']: s for s in tl['sections']}; N = tl['frames'] * (R // FPS)
v = load(f'voice-{cut}.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]
K = SND.get('kit'); fx = np.zeros(N + R, 'f4'); rng = np.random.default_rng(7); used = {}; missing = set()
def put(role, t, db):
    takes = sorted(glob.glob(f'{K}/{role}_*.wav')) if K else []
    if not takes: missing.add(role); return
    n = len(takes); i = int(rng.integers(1, n + 1)); i = i % n + 1 if used.get(role) == i else i; used[role] = i
    x = load(f'{K}/{role}_{i}.wav') * 10 ** (db / 20); e = np.abs(x); on = int(np.argmax(e > e.max() * .2)); a = int(t * R) - on   # its onset lands on t
    if a < 0: x = x[-a:]; a = 0
    fx[a:a + len(x)] += x[:len(fx) - a]
at = lambda s, t: S[s]['start'] / FPS + t
def idx(v):
    if not isinstance(v, str): return v
    a, b = map(int, v.split('-')); return list(range(a, b + 1))
def typed(c):                                    # the same letter times as the text layer's chip
    sec = c['sec']; s = S[sec]; words = c['words'].split(' '); ix = idx(c['idx']); last = -1; span = c.get('at'); last_at = c.get('last')
    n = sum(len(x) for x in words) + len(words) - 1
    for j, w in enumerate(words):
        wi = s['words'][ix[min(j, len(ix) - 1)]]; a, b = wi[1] - 2 / FPS, wi[2] - 2 / FPS; txt = (' ' if j else '') + w; L = len(txt)
        if last_at and j == len(words) - 1: b = last_at
        if span: u = sum(len(x) + 1 for x in words[:j]); a, b = span[0] + (span[1] - span[0]) * u / n, span[0] + (span[1] - span[0]) * (u + L) / n
        d = max(4 / FPS, b - a)
        for k in range(L):
            t = a + d * k / L
            if t - last < .075: continue
            last = t; put('key-space' if txt[k] == ' ' else 'key', at(sec, t), -9.5 + rng.uniform(-1.5, 1.5))
    end = span[1] if span else last_at or s['words'][ix[min(len(words), len(ix)) - 1]][2]
    t = at(sec, end + 6 / FPS); put('key-return', t, -9); put('send', t + .03, -15)
if SND.get('typing', True):
    for c in C.get('text', {}).get('chips', []):
        if c['sec'] in S and (not c.get('cut') or c['cut'] == cut): typed(c)
for role, sec, t, db in SND.get('cues', []):
    if sec in S: put(role, at(sec, t), db)
if missing: print('no takes in the kit for:', ', '.join(sorted(missing)))
fx = fx[:N]
e = np.sqrt(fftconvolve(v * v, np.ones(2400) / 2400, 'same').clip(0)); g = (e > .012).astype('f4'); k = np.exp(-np.arange(int(.9 * R)) / (.22 * R)); g = np.clip(fftconvolve(g, k / k.sum(), 'full')[:N] * 1.15, 0, 1)
def lufs(x):
    p = sp.run(['ffmpeg', '-nostdin', '-hide_banner', '-f', 'f32le', '-ar', str(R), '-ac', str(1 if x.ndim == 1 else 2), '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(p.split('I:')[-1].split('LUFS')[0])
lv = lufs(v); v *= 10 ** ((-16 - lv) / 20)
M = SND.get('music'); m = np.zeros((N, 2), 'f4')
if M:
    m = load(M['file'], M.get('start', 0), N / R + .1, 2)[:N]; m = np.pad(m, ((0, N - len(m)), (0, 0)))
    m *= 10 ** ((-16 - M.get('under', 15.5) - lufs(m)) / 20); m *= (10 ** (-M.get('duck', 4.5) * g / 20))[:, None]
    f = np.ones(N); f[:int(.25 * R)] = np.linspace(.2, 1, int(.25 * R)); q = int(1.1 * R); f[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)); m *= f[:, None]
fxg = 10 ** (-3.5 * g / 20); x = np.stack([v, v], 1) + m + (fx * fxg)[:, None] * 10 ** (-3 / 20)
for i in range(3):                               # one gain for the whole file, then a limiter that only catches peaks
    g0 = -14 - lufs(x) if i == 0 else g0 + (-14 - lufs(load(f'mix-{cut}.wav', ch=2)))
    sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f'volume={g0:.3f}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=disabled,aresample=48000', f'mix-{cut}.wav'], input=x.astype('<f4').tobytes(), check=True)
print(cut, 'voice in', round(lv, 1), 'mix', lufs(load(f'mix-{cut}.wav', ch=2)), 'LUFS')
