# compose.py DIR NAME... | DIR all | DIR stills NAME:FRAME,... OUT.jpg
# Draws each section (picture + twin + text layer) to DIR/sec/NAME.mp4, 1080 x 1920 at 60 fps, crf 10, bt709.
# NAME is a section from short.json "main", or end-CUT for a cut's ending. Scenes come from short.json "scenes":
#   pane   : a page take on top (1080 x 960) and the twin below (the middle 1214 x 1080 of the 1080p take, at twin_x)
#   full   : a take fills the frame; the camera pushes in and out of the whole full-width page
#   custom : a function in DIR/scenes.py, fn(kit, scene) -> f(n) returning an RGB frame (see example/scenes.py)
# Camera keys are [seconds, centre x, centre y, width] in the take's CSS px (pixels / its dpr), or [seconds, "FULL"].
# Between keys the width eases on a log scale (minimum-jerk), so a push-in reads as one steady move.
# Run 2 to 4 of these at once at most (py.sh is nice 12); each uses 3 threads.
import sys, os, json, math, glob, importlib.util, subprocess as sp, numpy as np, cv2
cv2.setNumThreads(3)
W, H = 1080, 1920
D = os.path.abspath(sys.argv[1]); os.chdir(D)
C = json.load(open('short.json')); FPS = C.get('fps', 60); DPR = C.get('rec', {}).get('dpr', 2); CUTS = list(C['ends'])
TL = {c: {s['name']: s for s in json.load(open(f'timeline-{c}.json'))['sections']} for c in CUTS}
SLOTS = json.load(open('twin/slots.json')) if os.path.exists('twin/slots.json') else {}
def io(k): k = min(1, max(0, k)); return k * k * k * (k * (6 * k - 15) + 10)
def out(k): k = min(1, max(0, k)); return 1 - (1 - k) ** 4
def probe(p):
    r = sp.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split(',')
    a, b = r[2].split('/'); return int(r[0]), int(r[1]), float(a) / float(b)
class Clip:                                     # frames in order from one video, as RGB; frame(i) only goes forward and holds the last frame
    def __init__(s, path, w=None, h=None, start=0, vf='', fps=None):
        if not os.path.exists(path): raise SystemExit(f'missing {path}')
        pw, ph, pf = probe(path); s.w, s.h = w or pw, h or ph; s.fps = fps or pf; s.path, s.start, s.vf = path, start, vf; s.p = None; s.f = None; s.i = -1
    def open(s, i):                             # a still deep in a section seeks near it; a render reads from the start
        k = i - 3 if i > 180 else 0; s.i = k - 1
        s.p = sp.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-threads', '3', '-ss', f'{s.start + k / s.fps:.5f}', '-i', s.path, '-vf', (s.vf + ',' if s.vf else '') + 'scale=in_color_matrix=bt709:out_range=full,format=rgb24', '-f', 'rawvideo', '-'], stdout=sp.PIPE, stderr=sp.DEVNULL, bufsize=s.w * s.h * 3)   # stderr off: a reader left open at the end only reports a broken pipe
    def frame(s, i):
        if s.p is None: s.open(i)
        while s.i < i:
            b = s.p.stdout.read(s.w * s.h * 3)
            if len(b) < s.w * s.h * 3: break    # past the end: hold the last frame
            s.f = np.frombuffer(b, 'u1').reshape(s.h, s.w, 3); s.i += 1
        if s.f is None: raise SystemExit(f'no frame {i} in {s.path}')
        return s.f
def take(name, dpr=None):                       # a recorded take (rec/out/NAME.mp4) or any video path; css size = pixels / dpr
    p = name if ('/' in name or name.endswith('.mp4')) else f'rec/out/{name}.mp4'; c = Clip(p); d = dpr or DPR; c.css = (c.w / d, c.h / d); c.dpr = d; return c
def view(src, x, y, w, ow, oh, ppc=2):          # the region from css (x, y), w css px wide, drawn ow x oh; 2x supersampled so slow moves stay smooth
    k = 2 * ow / (w * ppc); M = np.array([[k, 0, -x * ppc * k + (k - 1) / 2], [0, k, -y * ppc * k + (k - 1) / 2]], 'f8')
    return cv2.resize(cv2.warpAffine(src, M, (2 * ow, 2 * oh), flags=cv2.INTER_LINEAR if k < 1.02 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), (ow, oh), interpolation=cv2.INTER_AREA)
def keys(ks, pw, ph): return [(k[0], pw / 2, ph / 2, pw) if k[1] == 'FULL' else tuple(k) for k in ks]
def cam(ks, t):
    if t <= ks[0][0]: return ks[0][1:]
    for a, b in zip(ks, ks[1:]):
        if t < b[0]:
            q = io((t - a[0]) / (b[0] - a[0])); lw = math.exp(math.log(a[3]) + (math.log(b[3]) - math.log(a[3])) * q)
            r = q if abs(a[3] - b[3]) < 1 else (a[3] - lw) / (a[3] - b[3])   # the centre follows the width, so the push goes straight at its target
            return a[1] + (b[1] - a[1]) * r, a[2] + (b[2] - a[2]) * r, lw
    return ks[-1][1:]
def page(src, c, pw, ph, ow, oh, dpr=None):     # clamp the view inside the page
    cx, cy, w = c; h = w * oh / ow; x = min(max(cx - w / 2, 0), pw - w); y = min(max(cy - h / 2, 0), max(0, ph - h)); return view(src, x, y, w, ow, oh, dpr or DPR)
def melt(img, y, h):                            # darken smoothly over h px above output row y, black below it (a page's lower sections out of the way)
    k = np.clip((y - np.arange(img.shape[0], dtype='f4')) / h, 0, 1); k = k * k * (3 - 2 * k); return (img * (.04 + .96 * k)[:, None, None]).astype('u1') if y < img.shape[0] + h else img
TONE = np.array([x if x <= 128 else 128 + (x - 128) * .8 for x in range(256)], 'f4').round().astype('u1')   # close views: bright glows stay soft on a phone
def twin(sc, name):
    tw = sc.get('twin', name); tx = sc.get('twin_x', 266); p = f'twin/out/{tw}.mp4'
    T = Clip(p, 1080, 960, 0, f'crop=1214:1080:{tx}:0,scale=1080:960:flags=lanczos'); ts = sc.get('twin_start', SLOTS.get(tw, {}).get('lead', 0))
    return T, ts
def pane(sc, name):
    P = take(sc['take'], sc.get('dpr')); pw, ph = P.css; ks = keys(sc['keys'], pw, ph); first = sc.get('first', 0)
    Q = take(sc['cutto'][0], sc.get('dpr')) if sc.get('cutto') else None
    T, ts = twin(sc, name); ml = sc.get('melt'); pan = sc.get('pan')
    if pan: T = Clip(f"twin/out/{sc.get('twin', name)}.mp4")
    def f(n):
        t = n / FPS; m = T.frame(max(0, int((t + ts) * T.fps + 1e-6)))
        if pan:                                 # the crop follows a hand: [[seconds, left edge in the 1920 px take], ...]
            x = pan[-1][1]
            for a, b in zip(pan, pan[1:]):
                if t < b[0]: x = a[1] + (b[1] - a[1]) * io((t - a[0]) / (b[0] - a[0])); break
            k = 2 * 1080 / 1214; m = cv2.resize(cv2.warpAffine(m, np.array([[k, 0, -x * k + (k - 1) / 2], [0, k, (k - 1) / 2]]), (2160, 1920), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), (1080, 960), interpolation=cv2.INTER_AREA)
        if Q and n >= sc['cutto'][1]: top = page(Q.frame(n - sc['cutto'][1]), cam(ks, t), *Q.css, 1080, 960, Q.dpr)
        else: top = page(P.frame(first + n), cam(ks, t), pw, ph, 1080, 960, P.dpr)
        if ml:                                  # [y, h] or [y, h, at seconds, new y]: the line moves with a push-in
            y, h = ml[0], ml[1]
            if len(ml) > 2: y += (ml[3] - y) * io((t - ml[2]) / 1.3)
            top = melt(top, y, h)
        return np.vstack([top, m])
    return f
def full(sc, name):
    P = take(sc['take'], sc.get('dpr')); pw, ph = P.css; ks = keys(sc['keys'], pw, ph); first = sc.get('first', 0)
    Q = take(sc['cutto'][0], sc.get('dpr')) if sc.get('cutto') else None
    edge = sc.get('edge'); soft = sc.get('soft', 0); tone = sc.get('tone', False)
    def f(n):
        if Q and n >= sc['cutto'][1]: qw, qh = Q.css; return page(Q.frame(n - sc['cutto'][1]), (qw / 2, qh / 2, qw), qw, qh, W, H, Q.dpr)
        c = cam(ks, n / FPS); im = page(P.frame(first + n), c, pw, ph, W, H, P.dpr)
        if tone and c[2] < pw - 1: q = min(1, (pw - c[2]) / 500); im = cv2.addWeighted(im, 1 - q, cv2.LUT(im, TONE), q, 0)
        if edge is not None and n / FPS > soft:  # the hero's lower edge (css y) melts away before the camera moves in
            h = c[2] * H / W; y0 = min(max(c[1] - h / 2, 0), ph - h); q = io((n / FPS - soft) / .6); k = melt(im, (edge - y0) * W / c[2], 330); im = k if q >= 1 else cv2.addWeighted(im, 1 - q, k, q, 0)
        return im
    return f
def custom(sc, name):
    spec = importlib.util.spec_from_file_location('scenes', os.path.join(D, 'scenes.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return getattr(m, sc['fn'])(sys.modules[__name__], sc)
KINDS = dict(pane=pane, full=full, custom=custom)
def scene(name): sc = C['scenes'][name]; return KINDS[sc['kind']](sc, name)
MAP = {}
def text(cut, n):                               # the text layer's frame n as (premultiplied colour, 1 - alpha)
    if cut not in MAP:
        m = {}
        for f in sorted(glob.glob(f'overlay/out/{cut}/map-*.json'), key=os.path.getmtime): m.update(json.load(open(f)))
        MAP[cut] = (m, [None, None])
    m, last = MAP[cut]; f = m.get(str(n))
    if f is None: raise SystemExit(f'text layer has no frame {n} for {cut}: run render.mjs DIR {cut}')
    if last[0] != f:
        i = cv2.imread(f'overlay/out/{cut}/{f}', -1); i = cv2.cvtColor(i, cv2.COLOR_BGRA2RGBA).astype('f4'); a = i[..., 3:] / 255; last[0] = f; last[1] = (i[..., :3] * a, 1 - a)
    return last[1]
def meta(name):
    if name.startswith('end-'): cut = name[4:]; return cut, TL[cut]['end']
    return CUTS[0], TL[CUTS[0]][name]
def finish(img, cut, n): p, q = text(cut, n); return (img * q + p + .5).astype('u1')
def names(): return [m[0] for m in C['main']] + [f'end-{c}' for c in CUTS]
if __name__ == '__main__' and sys.argv[2] == 'stills':
    o = []
    for j in sys.argv[3].split(','):
        name, n = j.split(':'); n = int(n); cut, s = meta(name); f = scene(name); im = finish(f(n), cut, s['start'] + n); o.append(cv2.resize(im, (540, 960), interpolation=cv2.INTER_AREA))
    cv2.imwrite(sys.argv[4], cv2.cvtColor(np.hstack(o), cv2.COLOR_RGB2BGR), [1, 90]); print(sys.argv[4])
elif __name__ == '__main__':
    os.makedirs('sec', exist_ok=True)
    for name in (names() if sys.argv[2] == 'all' else sys.argv[2:]):
        cut, s = meta(name); f = scene(name)
        e = sp.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-g', str(FPS), '-threads', '3', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'sec/{name}.part.mp4'], stdin=sp.PIPE)
        for n in range(s['frames']): e.stdin.write(finish(f(n), cut, s['start'] + n).tobytes())
        e.stdin.close(); assert e.wait() == 0; os.replace(f'sec/{name}.part.mp4', f'sec/{name}.mp4'); print(name, s['frames'], 'frames', flush=True)
