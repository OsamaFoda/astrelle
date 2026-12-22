"""Builds Astrelle's star and icon from the owner's picture of the glass star (icons/astrelle-star.png,
the star cut out: see-through around it and through the hole in its middle; astrelle-star.jpg is the
one before it):

  ui/icons/star.png      the star alone: Astrelle's pages, their tabs' icons, the About window
  ui/icons/astrelle.svg  the app icon: the star on a pure black rounded square (the launcher, the
                         window, the Flatpak; render.py makes the sizes in branding/ from it)
  ui/icons/star-*.png    the star in each colour theme's colour, for Astrelle's pages (its own rose
                         is Rose's)
  ui/icons/star-lit-*    the same lit up, for a tab that's loading

    python3 branding-src/icon.py            (then render.py)
"""
import base64
import colorsys
import io
import math
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURE = os.path.join(HERE, "icons", "astrelle-star.png")
ICONS = os.path.join(HERE, "..", "ui", "icons")

STAR = 512  # the star's picture, in pixels across
TILE = 224  # the icon's tile, half its width in the 512-pixel icon (448 wide, as ever)
ROUNDNESS = 4.5  # the tile's corners: a superellipse, as app icons' rounded squares are
STAR_IN_TILE = 0.84  # how much of the tile's width the star spans


# The star's glass in each colour theme's colours: from its darkest to its lightest, through these four
# (at STOPS of the way).
STOPS = (0, 0.35, 0.75, 1)
TINTS = {"nebula": ("#1a1240", "#5b4bd8", "#9c8cff", "#ede8ff"), "ocean": ("#08243f", "#1f7fd6", "#4fd0f5", "#e6faff"),
         "aurora": ("#062a1e", "#14a86b", "#3df0a6", "#e4fff2"), "sunset": ("#3a1208", "#c2541a", "#f5a623", "#fff1d6"),
         "graphite": ("#16181d", "#5c6470", "#a9b6cc", "#f2f5fa")}


def tinted(star, colours):
    """The star's glass in other colours, by how bright it is; its shape as it was."""
    alpha = star.getchannel("A")
    light = star.convert("RGB").convert("L", (0.2126, 0.7152, 0.0722, 0))
    # From its darkest to its lightest, leaving out the few that are more so than the rest.
    counts = light.histogram(alpha.point(lambda a: 255 if a > 127 else 0))
    level = lambda share: next(v for v in range(256) if sum(counts[:v + 1]) >= share * sum(counts))
    darkest, lightest = level(0.01), level(0.995)

    def colour(value, channel):
        t = max(0, min(1, (value - darkest) / (lightest - darkest)))
        i = next(i for i in range(3) if t <= STOPS[i + 1])
        a, b = (int(c[1 + 2 * channel:3 + 2 * channel], 16) for c in colours[i:i + 2])
        return round(a + (b - a) * (t - STOPS[i]) / (STOPS[i + 1] - STOPS[i]))

    return Image.merge("RGBA", [light.point([colour(v, channel) for v in range(256)]) for channel in range(3)] + [alpha])


def lit(star):
    """The star lit from within: its glass lighter and its colour deeper, its shape as it was."""
    out = star.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                hue, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                px[x, y] = (*(round(c * 255) for c in colorsys.hls_to_rgb(hue, min(0.92, 0.12 + light), min(1, sat * 2 + 0.1))), a)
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
  <!-- Astrelle's icon: the glass star on a black tile. Built by branding-src/icon.py from branding-src/icons/astrelle-star.png. -->
  <defs>
    <path id="tile" d="{outline()}"/>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <use href="#tile" xlink:href="#tile" transform="translate(0 4)" fill="#0b0d1a" opacity=".2" filter="url(#shadow)"/>
  <use href="#tile" xlink:href="#tile" fill="#000"/>
  <image x="{256 - size / 2:.2f}" y="{256 - size / 2:.2f}" width="{size:.2f}" height="{size:.2f}" xlink:href="data:image/png;base64,{data}"/>
</svg>
'''


def png(picture, size):
    """The picture that big, as a PNG file's bytes."""
    out = io.BytesIO()
    picture.resize((size, size), Image.LANCZOS).save(out, "PNG", optimize=True)
    return out.getvalue()


if __name__ == "__main__":
    os.makedirs(ICONS, exist_ok=True)
    star = Image.open(PICTURE).convert("RGBA")
    open(os.path.join(ICONS, "astrelle.svg"), "w").write(icon(png(star, STAR)))
    for name, picture in {"rose": star, **{name: tinted(star, colours) for name, colours in TINTS.items()}}.items():
        open(os.path.join(ICONS, "star.png" if name == "rose" else f"star-{name}.png"), "wb").write(png(picture, STAR))
        # Lit up, as a loading tab's star is once charged (styles/aether.css): small (it's drawn at 16
        # pixels), its glass bright with its colour.
        open(os.path.join(ICONS, f"star-lit-{name}.png"), "wb").write(png(lit(picture.resize((64, 64), Image.LANCZOS)), 64))
