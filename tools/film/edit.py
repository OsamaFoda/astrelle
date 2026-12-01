#!/usr/bin/env python3
# Makes the README film from the recording: the window on a dark stage, a camera that moves from
# shot to shot and drifts with what glides, the pointer drawn where the recording moved it, captions
# on glass, and a title card that a pane of glass slides off at the start and back over at the end
# (so the loop is seamless). tools/film/film.py runs it on a take's folder.
#   python3 tools/film/edit.py DIR            the whole film, to DIR/master.mkv
#   python3 tools/film/edit.py DIR 3.2 7.5    just those moments (seconds), to DIR/chk/s<t>.png
import bisect, json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = sys.argv[1]
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
d = json.load(open(f"{R}/log.json"))
SYNC_F = json.load(open(f"{R}/sync.json"))["sync_frame"]
DPR = d["dpr"]                                            # film px per CSS px
O = (d["outer"][0] - d["inner"][0]) / 2 * DPR             # where CSS (0, 0) is, past the window's edge
CROP = (math.ceil(O), math.ceil(O), math.floor(O + d["inner"][0] * DPR), math.floor(O + d["inner"][1] * DPR))  # its inside
CW, CH = CROP[2] - CROP[0], CROP[3] - CROP[1]
W, H, FPS = 1280, 800, 30
K = CW / 1104                                             # film px per stage unit (the window is 1104 wide)
SW, SH = math.ceil(W * K), math.ceil(H * K)
PX, PY = round((W - 1104) / 2 * K), round(41 * K)         # where the window sits on the stage, film px
CSS = DPR / K                                             # stage units per CSS px
LEAD = 0.15
sync = d["marks"]["sync"]
T = lambda ms: (ms - sync) / 1000 - LEAD                  # log time -> film time
def film_xy(x, y): return (x * DPR + O - CROP[0], y * DPR + O - CROP[1])
def scene(x, y): a, b = film_xy(x, y); return ((PX + a) / K, (PY + b) / K)
def clamp(v, a, b): return max(a, min(b, v))
def smooth(u): u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10)
def ease_out(u): u = clamp(u, 0, 1); return 1 - (1 - u) ** 3
def fade(m, a): return m if a >= 0.999 else m.point(lambda v: int(v * a))

M = {k: T(v) for k, v in d["marks"].items()}
tc = [T(c[0]) for c in d["clicks"]]    # fern, orbit, play, lumen, next, work, study, main, story, close
CLICKS = [(T(a), T(b)) for a, b in d["clicks"]]
OUTRO = M["end"] + 1.8                                    # the pane starts back over
TOTAL = OUTRO + 0.9 + 1.0 + 0.45
N = round(TOTAL * FPS)

# ---- The camera: shots, eased from one to the next, each drifting a little with what it follows.
ZMAX = 2.5
def fit(x0, y0, x1, y1):
    z = min(W / ((x1 - x0) * CSS), H / ((y1 - y0) * CSS), ZMAX)
    return (*scene((x0 + x1) / 2, (y0 + y1) / 2), z)
def at(x, y, z): return (*scene(x, y), z)
FULL = (W / 2, H / 2, 1.0)
px, py = d["play"]
MEDIUM = fit(-14, 105, 1000, 735)
SHOTS = [  # start, seconds, (x, y, zoom) on the stage, follow (log column, gain x, gain y)
    (M["tabs"] - 0.05, 1.1, fit(-14, -14, 760, 420), (1, 0, 0.3)),
    (M["play"] + 0.05, 0.9, fit(-14, -14, px + 230, py + 110), None),
    (M["media"], 1.0, MEDIUM, (3, 0, 0.25)),
    (tc[3] + 0.75, 0.85, fit(-14, 430, 700, 760), (3, 0, 0.3)),
    (M["ws"], 1.0, MEDIUM, (2, 0.25, 0)),
    (M["load"], 1.0, fit(-14, -14, 860, 420), None),
    (tc[8] + 0.2, 0.8, at(250, 150, ZMAX), None),
    (M["close"] - 0.1, 0.9, at(300, 185, 2.15), (1, 0, 0.3)),
    (M["end"] + 0.15, 1.4, FULL, None),
]
def inside(c):                              # a shot never asks to see past the stage's edges
    hw, hh = W / 2 / c[2], H / 2 / c[2]
    return (clamp(c[0], hw, W - hw), clamp(c[1], hh, H - hh), c[2])
SHOTS = [(s, dur, inside(c), f) for s, dur, c, f in SHOTS]
def interp(a, b, e):
    wa, wb = 1 / a[2], 1 / b[2]
    w = math.exp(math.log(wa) + (math.log(wb) - math.log(wa)) * e)
    p = (wa - w) / (wa - wb) if abs(math.log(wb / wa)) > 0.2 else e   # a push-in aims straight at its mark
    return (a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, 1 / w)
def base(t, upto=len(SHOTS)):
    for k in range(upto - 1, -1, -1):
        s, dur, target, _ = SHOTS[k]
        if t >= s:
            u = (t - s) / dur
            if u >= 1:
                return target, k, 1.0
            return interp(base(s - 1e-6, k)[0], target, smooth(u)), k, smooth(u)
    return FULL, -1, 1.0
LT = [row[0] for row in d["log"]]
def logged(col, t):
    i = clamp(bisect.bisect(LT, sync + (t + LEAD) * 1000) - 1, 0, len(LT) - 1)
    return d["log"][i][col]
# How far each shot leans toward what it follows, smoothed over time (from the whole log, so ahead
# as well as behind), then handed from shot to shot by the same easing as the move itself.
def follow(k):
    if not SHOTS[k][3]:
        return [(0.0, 0.0)] * N
    col, gx, gy = SHOTS[k][3]
    pts = []
    for n in range(N):
        r = logged(col, n / FPS)
        pts.append(scene((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) if r else None)
    # Leaning from where the followed thing sits on average while the shot is on, not from the
    # shot's centre: the shot frames it, and the camera only drifts with its moves.
    end = SHOTS[k + 1][0] if k + 1 < len(SHOTS) else N / FPS
    mine = [q for n, q in enumerate(pts) if q and SHOTS[k][0] <= n / FPS < end]
    if not mine:
        return [(0.0, 0.0)] * N
    rx, ry = sum(q[0] for q in mine) / len(mine), sum(q[1] for q in mine) / len(mine)
    raw = [((q[0] - rx) * gx, (q[1] - ry) * gy) if q else (0.0, 0.0) for q in pts]
    weights = [math.exp(-(i * i) / (2 * 6.0 ** 2)) for i in range(-18, 19)]
    out = []
    for n in range(N):
        acc = [0.0, 0.0, 0.0]
        for i, w in zip(range(-18, 19), weights):
            m = clamp(n + i, 0, N - 1)
            acc[0] += raw[m][0] * w; acc[1] += raw[m][1] * w; acc[2] += w
        out.append((acc[0] / acc[2], acc[1] / acc[2]))
    return out
LEAN = [follow(k) for k in range(len(SHOTS))]
cams = []
for n in range(N):
    (cx, cy, z), k, e = base(n / FPS)
    if k >= 0:
        ox = LEAN[k][n][0] * e + (LEAN[k - 1][n][0] * (1 - e) if k > 0 else 0)
        oy = LEAN[k][n][1] * e + (LEAN[k - 1][n][1] * (1 - e) if k > 0 else 0)
        cx, cy = cx + ox, cy + oy
    hw, hh = W / 2 / z, H / 2 / z
    cams.append((clamp(cx, hw, W - hw), clamp(cy, hh, H - hh), z))

# ---- The stage: dark, warm light from the corners, the window's shadow and a faint rim.
def radial(size, color, alpha, power=2.2):
    g = Image.radial_gradient("L").resize(size, Image.BILINEAR)
    return Image.new("RGB", size, color), g.point(lambda v: int(alpha * 255 * max(0.0, 1 - v / 255) ** power))
stage = Image.composite(Image.new("RGB", (SW, SH), (6, 5, 5)), Image.new("RGB", (SW, SH), (17, 14, 13)),
                        Image.linear_gradient("L").resize((SW, SH)))
for fx, fy, fr, color, a in [(0.1, 1.0, 0.7, (251, 146, 60), 0.22), (0.92, -0.02, 0.55, (236, 170, 150), 0.13), (0.5, 0.45, 0.6, (255, 236, 224), 0.035)]:
    r = int(fr * SW)
    layer, m = radial((2 * r, 2 * r), color, a)
    stage.paste(layer, (int(fx * SW) - r, int(fy * SH) - r), m)
RAD = round(12 * K)
def rounded(size, box, radius, ss=2):
    m = Image.new("L", (size[0] * ss, size[1] * ss))
    ImageDraw.Draw(m).rounded_rectangle([v * ss for v in box], radius * ss, fill=255)
    return m.resize(size, Image.LANCZOS)
for off, blur, a in [(22, 40, 0.6), (5, 7, 0.35)]:
    sh = Image.new("L", (SW, SH))
    ImageDraw.Draw(sh).rounded_rectangle([PX, PY + off * K, PX + CW, PY + CH + off * K], RAD, fill=255)
    stage.paste((0, 0, 0), (0, 0), fade(sh.filter(ImageFilter.GaussianBlur(blur * K)), a))
rim = Image.new("L", (SW, SH))
ImageDraw.Draw(rim).rounded_rectangle([PX - 2, PY - 2, PX + CW + 1, PY + CH + 1], RAD + 2, outline=255, width=3)
stage.paste((255, 255, 255), (0, 0), fade(rim, 0.13))
WMASK = rounded((CW, CH), [0, 0, CW - 1, CH - 1], RAD)

# ---- The pointer: an arrow with a dark rim and a soft shadow, pressed a little on each click.
SS, UNIT, PAD = 4, 24 * DPR / 19.4, 14
ARROW = [(0, 0), (0, 17), (4.2, 13.4), (6.9, 19.4), (9.7, 18.2), (7.0, 12.4), (12.4, 12.4)]
def make_pointer():
    w, h = int((13 * UNIT + 2 * PAD) * SS), int((20 * UNIT + 2 * PAD) * SS)
    shape = Image.new("L", (w, h))
    ImageDraw.Draw(shape).polygon([((PAD + x * UNIT) * SS, (PAD + y * UNIT) * SS) for x, y in ARROW], fill=255)
    rimmed = shape.filter(ImageFilter.MaxFilter(2 * round(1.15 * DPR * SS / 2) + 1))
    shadow = Image.new("L", (w, h))
    shadow.paste(rimmed, (0, round(1.6 * DPR * SS)))
    shadow = fade(shadow.filter(ImageFilter.GaussianBlur(2.2 * DPR * SS)), 0.45)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste((0, 0, 0, 255), (0, 0), shadow)
    out.paste((22, 20, 19, 255), (0, 0), rimmed)
    out.paste((255, 255, 255, 255), (0, 0), shape)
    return out.resize((w // SS, h // SS), Image.LANCZOS)
POINTER = make_pointer()
PATH = d["path"]
PT = [p[0] for p in PATH]
def pointer_at(t):
    ms = sync + (t + LEAD) * 1000
    i = bisect.bisect(PT, ms)
    if i == 0:
        return PATH[0][1:]
    if i >= len(PATH):
        return PATH[-1][1:]
    a, b = PATH[i - 1], PATH[i]
    if b[0] - a[0] > 50:                     # resting between moves
        return a[1:]
    u = (ms - a[0]) / (b[0] - a[0])
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
def pressed(t):
    for a, b in CLICKS:
        if a <= t <= b:
            return ease_out((t - a) / 0.06)
        if b < t <= b + 0.16:
            return 1 - ease_out((t - b) / 0.16)
    return 0.0
def shown(t):
    return smooth((t - (M["tabs"] - 0.35)) / 0.3) * (1 - smooth((t - (M["end"] + 0.9)) / 0.4))
def ripple(win, x, y, tau):
    if not 0 <= tau <= 0.5:
        return
    r, wd, a = (5 + 22 * ease_out(tau / 0.5)) * DPR, 2.2 * DPR, 0.55 * (1 - tau / 0.5) ** 1.4
    s = int(2 * (r + wd) + 8)
    m = Image.new("L", (2 * s, 2 * s))
    ImageDraw.Draw(m).ellipse([s - 2 * r, s - 2 * r, s + 2 * r, s + 2 * r], outline=255, width=max(1, int(2 * wd)))
    win.paste((255, 255, 255), (int(x - s / 2), int(y - s / 2)), fade(m.resize((s, s), Image.LANCZOS), a))
def draw_pointer(win, t):
    o = shown(t)
    if o <= 0.01:
        return
    for a, _ in CLICKS:
        if 0 <= t - a <= 0.5:
            ripple(win, *film_xy(*pointer_at(a)), t - a)
    x, y = film_xy(*pointer_at(t))
    s = 1 - 0.14 * pressed(t)
    p = POINTER if s > 0.999 else POINTER.resize((round(POINTER.width * s), round(POINTER.height * s)), Image.LANCZOS)
    win.paste(p.convert("RGB"), (round(x - PAD * s), round(y - PAD * s)), fade(p.getchannel("A"), o))

# ---- Type, captions and the title card.
FONT = subprocess.run(["fc-match", "-f", "%{file}", "Adwaita Sans"], capture_output=True, text=True).stdout or "DejaVuSans.ttf"
def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:                         # not a variable font: its one weight
        pass
    return f
def words(text, f, color):
    l, t, r, b = f.getbbox(text)
    im = Image.new("RGBA", (r - l + 6, b - t + 6))
    ImageDraw.Draw(im).text((3 - l, 3 - t), text, font=f, fill=color)
    return im
CAPTION_FONT = font(24, 560)
def chip(text):
    w_ = words(text, CAPTION_FONT, (250, 247, 244, 255))
    w, h = w_.width + 52, 52
    mask = rounded((w, h), [0, 0, w - 1, h - 1], h // 2, ss=4)
    ring = Image.new("L", (w * 4, h * 4))
    ImageDraw.Draw(ring).rounded_rectangle([0, 0, w * 4 - 1, h * 4 - 1], h * 2, outline=255, width=5)
    shadow = Image.new("L", (w + 60, h + 60))
    shadow.paste(mask, (30, 30))
    return dict(text=w_, w=w, h=h, mask=mask, ring=ring.resize((w, h), Image.LANCZOS),
                shadow=shadow.filter(ImageFilter.GaussianBlur(12)))
CAPTIONS = [(chip(text), s, e) for text, s, e in [
    ("Tabs that glide.", M["tabs"] + 0.35, M["play"] - 0.1),
    ("Whatever's playing, right in the sidebar.", M["play"] + 0.3, M["ws"] - 0.1),
    ("A workspace for every part of your day.", M["ws"] + 0.3, M["load"] - 0.1),
    ("Every page load, a little supernova.", M["load"] + 0.3, M["close"] - 0.1),
    ("Close a tab, and the rest glide into place.", M["close"] + 0.3, M["end"] + 0.7)]]
SIDEBAR_RIGHT = scene(d["snaps"]["start"]["sidebar"][2], 0)[0]
for c, s, e in CAPTIONS:                    # centred over the page, wherever the camera has it then
    cx, _, z = cams[min(N - 1, round((s + e) / 2 * FPS))]
    right = (SIDEBAR_RIGHT - (cx - W / 2 / z)) * z
    c["x"] = clamp((right + W) / 2, c["w"] / 2 + 40, W - c["w"] / 2 - 40)
def draw_caption(out, t):
    for c, s, e in CAPTIONS:
        if not s <= t <= e + 0.3:
            continue
        a = smooth((t - s) / 0.35) * (1 - smooth((t - e) / 0.3))
        x0, y0 = round(c["x"] - c["w"] / 2), round(H - 44 - c["h"] + 10 * (1 - ease_out((t - s) / 0.45)))
        frost = Image.blend(out.crop((x0, y0, x0 + c["w"], y0 + c["h"])).filter(ImageFilter.GaussianBlur(10)),
                            Image.new("RGB", (c["w"], c["h"]), (14, 12, 11)), 0.55)
        out.paste((0, 0, 0), (x0 - 30, y0 - 24), fade(c["shadow"], 0.4 * a))
        out.paste(frost, (x0, y0), fade(c["mask"], a))
        out.paste((255, 255, 255), (x0, y0), fade(c["ring"], 0.2 * a))
        out.paste(c["text"].convert("RGB"), (x0 + 26, round(y0 + (c["h"] - c["text"].height) / 2)), fade(c["text"].getchannel("A"), a))

STAR = Image.open(os.path.join(REPO, "ui", "icons", "star.png")).convert("RGBA")
TITLE = words("Astrelle", font(66, 640), (246, 241, 237, 255))
TAG = words("A calm, smooth browser that's light on your data.", font(22, 420), (255, 255, 255, 165))
CARD_BG = Image.new("RGB", (W, H), (10, 8, 7))
layer, m = radial((900, 900), (232, 150, 110), 0.13)
CARD_BG.paste(layer, (W // 2 - 450, 330 - 450), m)
GLOW = radial((380, 380), (240, 170, 140), 0.42, 2.6)
def card(img, a, star_scale=1.0, rise=0.0):
    out = Image.blend(img.filter(ImageFilter.GaussianBlur(26)), CARD_BG, 0.74)
    if a > 0.01:
        out.paste(GLOW[0], (W // 2 - 190, 330 - 190), fade(GLOW[1], a))
        size = round(176 * star_scale)
        star = STAR.resize((size, size), Image.LANCZOS)
        out.paste(star.convert("RGB"), (W // 2 - size // 2, round(330 - size / 2 + rise)), fade(star.getchannel("A"), a))
        for im, cy in [(TITLE, 472), (TAG, 520)]:
            out.paste(im.convert("RGB"), (W // 2 - im.width // 2, round(cy - im.height / 2 + rise)), fade(im.getchannel("A"), a))
    return out
SLANT = 0.21
def streak(width, sigma, core, alpha):
    col = Image.new("L", (width, 1))
    col.putdata([int(255 * alpha * max(math.exp(-((x - width / 2) ** 2) / (2 * sigma ** 2)), (1.0 if abs(x - width / 2) < core / 2 else 0)))
                 for x in range(width)])
    band = col.resize((width, 1000))
    sheared = band.transform((width + int(1000 * SLANT), 1000), Image.AFFINE, (1, SLANT, -1000 * SLANT, 0, 1, 0), Image.BICUBIC)
    return sheared, width / 2
EDGE, EDGE_HALF = streak(64, 9, 2.4, 0.9)
SHEEN, SHEEN_HALF = streak(260, 60, 0, 0.07)
def put_streak(out, sprite, half, e, a):
    out.paste((255, 255, 255), (round(e - 500 * SLANT - half), -100), fade(sprite, a))
def pane(e, right):
    m = Image.new("L", (W, H))
    xt, xb = e + 450 * SLANT, e - 450 * SLANT
    ImageDraw.Draw(m).polygon([(xt, -50), (W + 50, -50), (W + 50, H + 50), (xb, H + 50)] if right else
                              [(-50, -50), (xt, -50), (xb, H + 50), (-50, H + 50)], fill=255)
    return m.filter(ImageFilter.GaussianBlur(0.8))
def glass(out, t, first):
    """The pane: over everything at the start, sliding off; sliding back over at the end."""
    if t < 2.0:
        a = 1 - smooth((t - 0.75) / 0.35)
        u = (t - 0.95) / 1.0
        c = card(out, a)
        put_streak(c, SHEEN, SHEEN_HALF, -200 + (t + TOTAL - OUTRO) * 240, 1)
        if u <= 0:
            return c
        e = -260 + (W + 520) * smooth(u)
        out = Image.composite(c, out, pane(e, True))
        put_streak(out, EDGE, EDGE_HALF, e, 1)
        put_streak(out, EDGE, EDGE_HALF, e + 18, 0.28)
        return out
    if t >= OUTRO:
        u = (t - OUTRO) / 0.9
        a = smooth((t - OUTRO - 0.5) / 0.5)
        c = card(out, a, 0.92 + 0.08 * ease_out((t - OUTRO - 0.5) / 0.7), 10 * (1 - ease_out((t - OUTRO - 0.5) / 0.7)))
        put_streak(c, SHEEN, SHEEN_HALF, -200 + (t - OUTRO) * 240, 1)
        if u < 1:
            e = -260 + (W + 520) * smooth(u)
            c = Image.composite(c, out, pane(e, False))
            put_streak(c, EDGE, EDGE_HALF, e, 1)
            put_streak(c, EDGE, EDGE_HALF, e - 18, 0.28)
        if first is not None and t > TOTAL - 0.45:     # into the opening frame, for a seamless loop
            c = Image.blend(c, first, smooth((t - (TOTAL - 0.45)) / 0.45))
        return c
    return out

# ---- Putting a frame together.
def frame_at(n, win):
    t = n / FPS
    draw_pointer(win, t)
    sc = stage.copy()
    sc.paste(win, (PX, PY), WMASK)
    cx, cy, z = cams[n]
    box = ((cx - W / 2 / z) * K, (cy - H / 2 / z) * K, (cx + W / 2 / z) * K, (cy + H / 2 / z) * K)
    out = sc.resize((W, H), Image.LANCZOS, box=box, reducing_gap=3.0)
    draw_caption(out, t)
    return out
def film_index(n):
    return SYNC_F + round((n / FPS + LEAD) * 60)
FRAME = CW * CH * 3
def decoder(start=None):
    args = ["ffmpeg", "-v", "error"] + (["-ss", f"{start / 60 - 0.004:.4f}"] if start is not None else []) + \
           ["-i", f"{R}/screen.mkv", "-vf", f"fps=60,format=rgb24,crop={CW}:{CH}:{CROP[0]}:{CROP[1]}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    return subprocess.Popen(args, stdout=subprocess.PIPE, bufsize=FRAME)
def read(p):
    return Image.frombuffer("RGB", (CW, CH), p.stdout.read(FRAME), "raw", "RGB", 0, 1)

if len(sys.argv) > 2:
    os.makedirs(f"{R}/chk", exist_ok=True)
    for arg in sys.argv[2:]:
        n = round(float(arg) * FPS)
        p = decoder(film_index(n))
        win = Image.blend(read(p), read(p), 0.5)
        p.kill()
        glass(frame_at(n, win), n / FPS, None).save(f"{R}/chk/s{arg}.png")
    print("samples:", " ".join(sys.argv[2:]), f"(film {TOTAL:.1f} s)")
    sys.exit()

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264rgb", "-preset", "fast", "-crf", "6", f"{R}/master.mkv"], stdin=subprocess.PIPE)
p = decoder()
have, buf, first = 0, {}, None
for n in range(N):
    need = film_index(n)
    while have <= need + 1:
        buf[have] = read(p)
        have += 1
    for k in [k for k in buf if k < need]:
        del buf[k]
    out = glass(frame_at(n, Image.blend(buf[need], buf[need + 1], 0.5)), n / FPS, first)
    if n == 0:
        first = out
    enc.stdin.write(out.tobytes())
    if n % 150 == 0:
        print(f"{n}/{N}", flush=True)
enc.stdin.close()
enc.wait()
p.kill()
print(f"{N} frames, {TOTAL:.1f} s")
