"""Builds Astrelle's icon, ui/icons/astrelle.svg, from the owner's picture of it: a glass star on a
black tile (icons/astrelle-black.jpg).

The picture is cut to its tile's outline, so nothing of the background around the tile shows. The
outline is measured from the picture: its edge is found to a quarter of a pixel all the way round,
and a superellipse (|x/a|^n + |y/a|^n = 1, the rounded square of app icons) is fitted to it, then
cut a hair inside, leaving out the edge pixels blended with the background. Around the tile, the
picture's background is replaced by the tile's own colours from just inside its edge: drawn small,
the icon's edge then blends with the tile, not with the background beyond it. A soft shadow sets
the tile on light backgrounds.

    python3 branding-src/icon.py            (writes ui/icons/astrelle.svg; then render.py)
"""
import base64
import io
import math
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "ui", "icons", "astrelle.svg")

PICTURE = os.path.join(HERE, "icons", "astrelle-black.jpg")
# The tile's half-width in the 512-pixel icon: 448 wide, as Astrelle's icons have always been.
TILE = 224
# How far inside the tile's measured edge to cut, in the picture's pixels.
INSET = 1.25
RAYS = 1440


def inside(v):
    """Whether a brightness (0-255) is the tile's, not the background's: the tile is darker than
    its dark grey background, except its glossy rim, which is lit."""
    return v < 9.5 or v > 30


def edge(path, inside):
    """The tile's edge: along rays from the picture's centre, where marching in from the background
    first reaches the tile."""
    image = Image.open(path).convert("L")
    w, h = image.size
    px = image.load()

    def brightness(x, y):
        x0, y0 = int(x), int(y)
        fx, fy = x - x0, y - y0
        top = px[x0, y0] * (1 - fx) + px[x0 + 1, y0] * fx
        bottom = px[x0, y0 + 1] * (1 - fx) + px[x0 + 1, y0 + 1] * fx
        return top * (1 - fy) + bottom * fy

    cx, cy = w / 2, h / 2
    points = []
    for i in range(RAYS):
        t = 2 * math.pi * i / RAYS
        dx, dy = math.cos(t), math.sin(t)
        # From the picture's border, which is background: the tile's corners reach further out than
        # the middle of its sides.
        r = min((cx - 2) / abs(dx) if abs(dx) > 1e-9 else math.inf, (cy - 2) / abs(dy) if abs(dy) > 1e-9 else math.inf)
        while not inside(brightness(cx + r * dx, cy + r * dy)):
            r -= 0.25
        points.append((cx + r * dx, cy + r * dy))
    return (w, h), points


def radius(t, ax, ay, n):
    """How far a superellipse reaches from its centre in the direction t."""
    return 1 / ((abs(math.cos(t)) / ax) ** n + (abs(math.sin(t)) / ay) ** n) ** (1 / n)


def fit(points):
    """The superellipse closest to the points: its centre, half-widths and exponent."""
    def cost(p):
        cx, cy, ax, ay, n = p
        return sum((math.hypot(x - cx, y - cy) - radius(math.atan2(y - cy, x - cx), ax, ay, n)) ** 2
                   for x, y in points)

    xs, ys = [x for x, _ in points], [y for _, y in points]
    p = [(min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2, 4.5]
    steps = [2.0, 2.0, 2.0, 2.0, 0.2]
    best = cost(p)
    while steps[0] > 0.005:
        better = False
        for k in range(5):
            for sign in (1, -1):
                q = p[:]
                q[k] += sign * steps[k]
                c = cost(q)
                if c < best:
                    p, best, better = q, c, True
        if not better:
            steps = [s / 2 for s in steps]
    return p


def outline(n, cx=256, cy=256, a=TILE, count=360):
    """A superellipse as a closed path."""
    points = []
    for i in range(count):
        t = 2 * math.pi * i / count
        c, s = math.cos(t), math.sin(t)
        x = cx + a * math.copysign(abs(c) ** (2 / n), c)
        y = cy + a * math.copysign(abs(s) ** (2 / n), s)
        points.append(f"{x:.2f} {y:.2f}")
    return "M " + " L ".join(points) + " Z"


def tile_only(path, tile, inset):
    """The picture cropped to its tile (from a corner of its 16-pixel blocks, so it compresses as it
    was), everything outside the tile's outline replaced by the tile's colour just inside it, on the
    line to the centre. As a JPEG of the same quality as the picture."""
    cx, cy, ax, ay, n = tile
    image = Image.open(path).convert("RGB")
    px = image.load()
    left, top = int(cx - ax - 4) // 16 * 16, int(cy - ay - 4) // 16 * 16
    box = (left, top, min(image.width, math.ceil(cx + ax + 4)), min(image.height, math.ceil(cy + ay + 4)))
    out = image.crop(box)
    op = out.load()
    for y in range(out.height):
        for x in range(out.width):
            dx, dy = box[0] + x + 0.5 - cx, box[1] + y + 0.5 - cy
            t = math.atan2(dy, dx)
            r = radius(t, ax, ay, n) - inset - 1.5
            if math.hypot(dx, dy) > r:
                op[x, y] = px[int(cx + r * math.cos(t)), int(cy + r * math.sin(t))]
    data = io.BytesIO()
    out.save(data, "JPEG", quality=94, optimize=True)
    return box, data.getvalue()


def icon():
    """The picture cut to its tile, the tile scaled to the icon's, over its shadow."""
    _, points = edge(PICTURE, inside)
    tile = cx, cy, ax, ay, n = fit(points)
    scale = TILE / ((ax + ay) / 2 - INSET)
    box, jpeg = tile_only(PICTURE, tile, INSET)
    w, h = box[2] - box[0], box[3] - box[1]
    data = base64.b64encode(jpeg).decode()
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" width="512" height="512">
  <!-- Astrelle's icon: a glass star on a black tile. Built by branding-src/icon.py from branding-src/icons/astrelle-black.jpg. -->
  <defs>
    <path id="tile" d="{outline(n)}"/>
    <clipPath id="cut"><use href="#tile" xlink:href="#tile"/></clipPath>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <use href="#tile" xlink:href="#tile" transform="translate(0 4)" fill="#0b0d1a" opacity=".2" filter="url(#shadow)"/>
  <image clip-path="url(#cut)" x="{256 + (box[0] - cx) * scale:.3f}" y="{256 + (box[1] - cy) * scale:.3f}" width="{w * scale:.3f}" height="{h * scale:.3f}" preserveAspectRatio="none" xlink:href="data:image/jpeg;base64,{data}"/>
</svg>
'''


if __name__ == "__main__":
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w").write(icon())
