"""Renders Astrelle's branding into ../branding/, with the same file names and sizes as Firefox's own
branding folder, which they replace: the window's icons from the app icon (ui/icons/astrelle.svg, the
star on its black rounded square), the About window's logo from the star alone (ui/icons/star.png).
Both are made by icon.py.

    python3 branding-src/render.py
"""
import base64
import os
import shutil

import gi

gi.require_version("GdkPixbuf", "2.0")
from gi.repository import GdkPixbuf

HERE = os.path.dirname(os.path.abspath(__file__))
ORB = os.path.join(HERE, "..", "ui", "icons", "astrelle.svg")
STAR = os.path.join(HERE, "..", "ui", "icons", "star.png")
OUT = os.path.join(HERE, "..", "branding")

# Firefox branding file -> square size in pixels: the window's icons (the app icon) ...
SQUARE = {f"default{s}.png": s for s in (16, 22, 24, 32, 48, 64, 128, 256)}
# ... and the About window's logo (the star alone).
LOGO = {
    "content/about-logo.png": 192,
    "content/about-logo@2x.png": 384,
    "content/about-logo-private.png": 192,
    "content/about-logo-private@2x.png": 384,
}

# The name as drawn in the About window. Same 372x99 canvas as Firefox's wordmarks.
WORDMARK = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 99"{fill}>
  <text x="186" y="74" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="80" font-weight="600" letter-spacing="2">Astrelle</text>
</svg>
"""


def orb(size):
    return GdkPixbuf.Pixbuf.new_from_file_at_size(ORB, size, size)


def star(size):
    return GdkPixbuf.Pixbuf.new_from_file_at_scale(STAR, size, size, True)


def save(pixbuf, name):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pixbuf.savev(path, "png", [], [])


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    for name, size in SQUARE.items():
        save(orb(size), name)
    for name, size in LOGO.items():
        save(star(size), name)

    # about.png is 300x236: the star centred on a transparent canvas.
    canvas = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, True, 8, 300, 236)
    canvas.fill(0x00000000)
    small = star(236)
    small.copy_area(0, 0, 236, 236, canvas, 32, 0)
    save(canvas, "content/about.png")

    # about-logo.svg: the star, in an SVG.
    with open(STAR, "rb") as f:
        data = base64.b64encode(f.read()).decode()
    with open(os.path.join(OUT, "content/about-logo.svg"), "w") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" width="512" height="512">'
                f'<image width="512" height="512" xlink:href="data:image/png;base64,{data}"/></svg>\n')
    with open(os.path.join(OUT, "content/about-wordmark.svg"), "w") as f:
        f.write(WORDMARK.format(fill=' fill="#fff"'))
    with open(os.path.join(OUT, "content/firefox-wordmark.svg"), "w") as f:
        f.write(WORDMARK.format(fill=' fill="context-fill #20123a"'))


if __name__ == "__main__":
    main()
