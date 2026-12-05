# scenes.py : a project's own scenes, for short.json scenes of kind "custom" ({"kind": "custom", "fn": "pictures", ...}).
# compose.py calls fn(kit, scene) once per section render; it returns f(n) -> an RGB uint8 frame, 1080 x 1920.
# kit is compose.py itself: kit.Clip, kit.take, kit.view, kit.page, kit.cam, kit.melt, kit.io, kit.out, kit.W, kit.H, kit.np, kit.cv2.
#
# The Saltmere example, technique 1 "pictures first": three pairs of the concept pictures made before the page
# (rounded cards with soft shadows over a blurred wash of the picture), one is picked (a ring), and the live page rises
# under it in a band, so "Picture" and "Live page" read side by side.
def pictures(k, sc):
    np, cv2, W, H, io, out, view = k.np, k.cv2, k.W, k.H, k.io, k.out, k.view
    CON = sc['concepts']
    def rmask(w, h, r):
        m = np.zeros((h * 2, w * 2), 'u1'); r2 = 2 * r; cv2.rectangle(m, (r2, 0), (2 * w - r2 - 1, 2 * h - 1), 255, -1); cv2.rectangle(m, (0, r2), (2 * w - 1, 2 * h - r2 - 1), 255, -1)
        for a in ((r2, r2), (2 * w - r2 - 1, r2), (r2, 2 * h - r2 - 1), (2 * w - r2 - 1, 2 * h - r2 - 1)): cv2.circle(m, a, r2, 255, -1)
        return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype('f4') / 255
    I = {key: cv2.cvtColor(cv2.imread(CON + f), cv2.COLOR_BGR2RGB) for key, f in dict(letter='testimonial-field-letter.jpg', shore='testimonial-shore-dispatches.jpg', passes='pricing-station-passes.jpg', access='pricing-tide-table.jpg', timeline='timeline-tide-register.jpg', footer='footer-coastal-relief.jpg').items()}
    I['timeline'] = I['timeline'][:int(I['timeline'].shape[0] * .955)].copy()   # the picture's last rows hold a stray stripe
    Cd = {}; G = {}
    for key, v in I.items():
        h, w = v.shape[:2]; m = rmask(w, h, 66); m = np.dstack([v.astype('f4') * m[..., None], m * 255]); m = cv2.copyMakeBorder(m, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=0); Cd[key] = m
        g = cv2.resize(v[:, w // 4:3 * w // 4], (54, 96), interpolation=cv2.INTER_AREA); g = cv2.GaussianBlur(g, (0, 0), 9); G[key] = cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC).astype('f4') * .62 + np.array([8, 10, 18], 'f4')
    P = k.take(sc['page']); SH = cv2.GaussianBlur(np.pad(np.ones((281, 500), 'f4'), 80), (0, 0), 34)
    def card(c, key, x, y, w, a, ring=0):
        if a <= 0: return
        src = Cd[key]; sh, sw = src.shape[:2]; s = w / (sw - 8); h = w * (sh - 8) / (sw - 8); x0, y0, x1, y1 = max(0, int(x) - 90), max(0, int(y) - 90), min(W, int(x + w) + 91), min(H, int(y + h) + 91)
        q = w / 500; M = np.array([[q, 0, x - 80 * q - x0], [0, q, y - 80 * q + 26 - y0]], 'f4'); sm = cv2.warpAffine(SH, M, (x1 - x0, y1 - y0)) * .6 * a; c[y0:y1, x0:x1] *= 1 - sm[..., None]
        K = 2 * s; M = np.array([[K, 0, 2 * (x - x0) - 4 * K], [0, K, 2 * (y - y0) - 4 * K]], 'f4'); d = cv2.resize(cv2.warpAffine(src, M, (2 * (x1 - x0), 2 * (y1 - y0)), flags=cv2.INTER_LINEAR), (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
        r = c[y0:y1, x0:x1]; r *= 1 - d[..., 3:] / 255 * a; r += d[..., :3] * a
        if ring > 0:
            b = np.zeros((2 * (y1 - y0), 2 * (x1 - x0)), 'u1'); rr = int(2 * 66 * s); X, Y, X2, Y2 = [int(round(2 * v)) for v in (x - x0, y - y0, x + w - x0, y + h - y0)]
            for p0, p1 in (((X + rr, Y), (X2 - rr, Y)), ((X + rr, Y2), (X2 - rr, Y2)), ((X, Y + rr), (X, Y2 - rr)), ((X2, Y + rr), (X2, Y2 - rr))): cv2.line(b, p0, p1, 255, 7)
            for ct, an in (((X + rr, Y + rr), 180), ((X2 - rr, Y + rr), 270), ((X2 - rr, Y2 - rr), 0), ((X + rr, Y2 - rr), 90)): cv2.ellipse(b, ct, (rr, rr), an, 0, 90, 255, 7)
            b = cv2.resize(b, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype('f4')[..., None] / 255 * ring; r *= 1 - b; r += b * np.array([226, 233, 255], 'f4')
    L = lambda a, b, q: tuple(u + (v - u) * q for u, v in zip(a, b))
    PAIRS = [(0, 'letter', 'shore'), (2.1, 'timeline', 'footer'), (3.62, 'passes', 'access')]; PICK = (64, 246, 880)
    def f(n):
        t = n / 60; c = G['letter'].copy()
        for t0, a, b in PAIRS[1:]: g = io((t - t0) / .6); c = c * (1 - g) + G[b] * g
        up = io((t - 7.5) / .75)
        if up > 0:                                # the live page rises in a band under the picked picture
            src = P.frame(max(0, int((t - 7.5) * 60))); sh = (1 - up) * 760; pg = view(src, 0, -sh, 1440, W, H).astype('f4')
            yy = (np.arange(H, dtype='f4') / .75) - sh; band = np.clip((yy - 1030) / 22, 0, 1) * np.clip((1905 - yy) / 60, 0, 1); pg *= (band * min(1, up * 1.6))[:, None, None]; c = c * (1 - up * .85) * (1 - band * min(1, up * 1.6))[:, None, None] + pg
        for j, (t0, a, b) in enumerate(PAIRS):
            t1 = PAIRS[j + 1][0] if j < 2 else 99
            if t < t0 - .05 or t > t1 + .5: continue
            o = io((t - t1) / .4); pk = io((t - 6.7) / .6) if j == 2 else 0
            q = out((t - t0 + .16) / .55) if j == 0 else out((t - t0 - .1) / .5); al = 1 if j == 0 else min(1, max(0, (t - t0 - .1) / .18))
            card(c, a, 64 - o * 90 + (1 - q) * (0 if j == 0 else 120), 252 + (1 - q) * (90 if j == 0 else 0), 900, al * (1 - o) * (1 - min(1, pk * 1.8)))
            q = out((t - t0 - .12) / .55) if j == 0 else out((t - t0 - .24) / .5); al = min(1, max(0, (t - t0 - .12) / .18)) if j == 0 else min(1, max(0, (t - t0 - .24) / .18))
            x0, y0, w0 = 64 - o * 90 + (1 - q) * (0 if j == 0 else 120), 790 + (1 - q) * (120 if j == 0 else 0), 900
            x, y, w = L((x0, y0, w0), PICK, pk); card(c, b, x, y, w, al * (1 - o), io((t - 6.75) / .3) * (1 - io((t - 7.7) / .4)) if j == 2 else 0)
        return c.clip(0, 255).astype('u1')
    return f
