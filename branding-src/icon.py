"""Builds Astrelle's star and icon from the owner's picture of the glass star (icons/astrelle-star.jpg,
the star on a plain, very dark background):

  ui/icons/star.png      the star alone, its background (and the hole in its middle) see-through:
                         Astrelle's pages, their tabs' icons, the About window, the README
  ui/icons/astrelle.svg  the app icon: the star on a pure black rounded square (the launcher, the
                         window, the Flatpak; render.py makes the sizes in branding/ from it)
  ui/icons/star-*.png    the star in each colour theme's colour, for Astrelle's pages (its own rose
                         gold is Rose's)

The star is told from its background by how far each pixel's colour is from the background's: what's
reachable from the picture's edge (or from its middle, the hole) without crossing the star is
background, everything else is star, including the glass's dark inside. At the star's edge, pixels
partly background are partly see-through, their colour freed of the background's.

    python3 branding-src/icon.py            (then render.py)
"""
import base64
import colorsys
import io
import math
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURE = os.path.join(HERE, "icons", "astrelle-star.jpg")
ICONS = os.path.join(HERE, "..", "ui", "icons")

NEAR = 12  # how far (0-255) from the background's colour a pixel still counts as background
EDGE = 60  # ... and how far one at the star's edge must be to count as wholly star
STAR = 512  # the star's picture, in pixels across
TILE = 224  # the icon's tile, half its width in the 512-pixel icon (448 wide, as ever)
ROUNDNESS = 4.5  # the tile's corners: a superellipse, as app icons' rounded squares are
STAR_IN_TILE = 0.84  # how much of the tile's width the star spans


def star():
    """The star alone, as an RGBA picture just big enough to hold it, square."""
    picture = Image.open(PICTURE).convert("RGB")
    w, h = picture.size
    background = tuple(round(sum(c) / 4) for c in zip(*(picture.getpixel(p) for p in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)))))
    # How far each pixel is from the background's colour (the most of its three channels).
    r, g, b = ImageChops.difference(picture, Image.new("RGB", picture.size, background)).split()
    distance = ImageChops.lighter(ImageChops.lighter(r, g), b)
    # Background: near its colour and reachable from the edge or from the middle (the hole). Judged
    # with the picture's speckle smoothed away: next to the star, the JPEG's ringing makes the plain
    # background flicker several shades either way.
    regions = distance.filter(ImageFilter.MedianFilter(5)).point(lambda v: 200 if v > NEAR else 0)
    middle = next(((w // 2 + dx, h // 2 + dy) for r in range(24) for dx in range(-r, r + 1) for dy in (-r, r)
                   if regions.getpixel((w // 2 + dx, h // 2 + dy)) == 0), None)  # the hole, near the middle
    for seed in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), middle):
        if seed and regions.getpixel(seed) == 0:
            ImageDraw.floodfill(regions, seed, 100)
    solid = regions.point(lambda v: 0 if v == 100 else 255)
    # The edge: background pixels right next to the star are as much star as they're far from the
    # background's colour.
    near_star = solid.filter(ImageFilter.MaxFilter(5))
    partly = ImageChops.darker(near_star, distance.point(lambda v: max(0, min(255, (v - NEAR) * 255 // (EDGE - NEAR)))))
    alpha = ImageChops.lighter(solid, partly)
    # Their colour without the background in it: c = (pixel - (1 - a) * background) / a.
    px, ap = picture.load(), alpha.load()
    for y in range(h):
        for x in range(w):
            a = ap[x, y]
            if 0 < a < 255:
                f = a / 255
                px[x, y] = tuple(max(0, min(255, round((c - (1 - f) * bg) / f))) for c, bg in zip(px[x, y], background))
    cut = picture.copy()
    cut.putalpha(alpha)
    left, top, right, bottom = alpha.getbbox()
    side = max(right - left, bottom - top) + 8
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    square.paste(cut.crop((left, top, right, bottom)), ((side - (right - left)) // 2, (side - (bottom - top)) // 2))
    # Made smaller with the see-through parts weighed out (premultiplied), so no dark rim.
    return square.convert("RGBa").resize((STAR, STAR), Image.LANCZOS).convert("RGBA")


# The star's glass tinted for each colour theme: its hue (the theme's accent, as on a dark
# background, styles/palettes.css), and how much more (or less) colour than the rose glass has, so
# each reads as gently as rose gold does on black.
TINTS = {"nebula": ("#818cf8", 1.5), "ocean": ("#38bdf8", 1.4), "aurora": ("#34d399", 1.3),
         "sunset": ("#fb923c", 1.35), "graphite": ("#94a3b8", 0.6)}


def tinted(star, colour, more):
    """The star's glass in another colour: each pixel's hue that colour's, its lightness kept."""
    hue = colorsys.rgb_to_hls(*(int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)))[0]
    out = star.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                _, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                px[x, y] = (*(round(c * 255) for c in colorsys.hls_to_rgb(hue, light, min(1, sat * more))), a)
    return out


def lit(star):
    """The star lit from within: its glass lighter and its colour deeper, its shape as it was."""
    out = star.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                hue, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                px[x, y] = (*(round(c * 255) for c in colorsys.hls_to_rgb(hue, min(0.92, 0.18 + light * 1.6), min(1, sat * 1.8 + 0.1))), a)
    return out


def outline(n=ROUNDNESS, cx=256, cy=256, a=TILE, count=360):
    """The tile: a superellipse as a closed path."""
    points = []
    for i in range(count):
        t = 2 * math.pi * i / count
        c, s = math.cos(t), math.sin(t)
        points.append(f"{cx + a * math.copysign(abs(c) ** (2 / n), c):.2f} {cy + a * math.copysign(abs(s) ** (2 / n), s):.2f}")
    return "M " + " L ".join(points) + " Z"


def icon(star_png):
    """The app icon: the star on a pure black rounded square, over a soft shadow."""
    data = base64.b64encode(star_png).decode()
    size = 2 * TILE * STAR_IN_TILE
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" width="512" height="512">
  <!-- Astrelle's icon: the glass star on a black tile. Built by branding-src/icon.py from branding-src/icons/astrelle-star.jpg. -->
  <defs>
    <path id="tile" d="{outline()}"/>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <use href="#tile" xlink:href="#tile" transform="translate(0 4)" fill="#0b0d1a" opacity=".2" filter="url(#shadow)"/>
  <use href="#tile" xlink:href="#tile" fill="#000"/>
  <image x="{256 - size / 2:.2f}" y="{256 - size / 2:.2f}" width="{size:.2f}" height="{size:.2f}" xlink:href="data:image/png;base64,{data}"/>
</svg>
'''


if __name__ == "__main__":
    os.makedirs(ICONS, exist_ok=True)
    buffer = io.BytesIO()
    star().save(buffer, "PNG", optimize=True)
    png = buffer.getvalue()
    open(os.path.join(ICONS, "star.png"), "wb").write(png)
    open(os.path.join(ICONS, "astrelle.svg"), "w").write(icon(png))
    for name, (colour, more) in TINTS.items():
        tinted(Image.open(io.BytesIO(png)), colour, more).save(os.path.join(ICONS, f"star-{name}.png"), optimize=True)
    # Each star lit up, as a loading tab's star is once charged (styles/aether.css): small (it's
    # drawn at 16 pixels), its glass bright with its colour.
    for name, star in [("rose", Image.open(io.BytesIO(png)).convert("RGBA"))] + [(n, Image.open(os.path.join(ICONS, f"star-{n}.png")).convert("RGBA")) for n in TINTS]:
        lit(star).resize((64, 64), Image.LANCZOS).save(os.path.join(ICONS, f"star-lit-{name}.png"), optimize=True)
