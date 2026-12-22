"""Renders Astrelle's branding into ../branding/, with the same file names and sizes as Firefox's own
branding folder, which they replace: the window's icons from the app icon (ui/icons/astrelle.svg, the
star on its black rounded square), the About window's logo from the star alone (ui/icons/star.png).
Both are made by icon.py. The app icon also as Windows' .ico files and its Start-menu tiles, and as the
Mac's .icns files; and big (app-icon-1024.png, here), from which a Mac build compiles the icon newer
macOS takes (Assets.car, with Apple's tools: .github/workflows/build-desktop.yml).

    python3 branding-src/render.py
"""
import base64
import io
import os
import shutil
import tempfile

from PIL import Image

import icon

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


def orb(size, path=ORB):
    return GdkPixbuf.Pixbuf.new_from_file_at_size(path, size, size)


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

    # Windows and the Mac: the app icon at every size they ask for, with the star as big as it comes
    # (the one in astrelle.svg is as big as the smaller sizes need).
    with tempfile.NamedTemporaryFile("w", suffix=".svg") as f:
        with open(icon.PICTURE, "rb") as picture:
            f.write(icon.icon(picture.read()))
        f.flush()
        big = Image.open(io.BytesIO(orb(1024, f.name).save_to_bufferv("png", [], [])[1])).convert("RGBA")
    big.save(os.path.join(HERE, "app-icon-1024.png"))
    sizes = [(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 96, 128, 256)]
    for name in ("firefox.ico", "document.ico", "newtab.ico", "newwindow.ico", "pbmode.ico"):
        big.save(os.path.join(OUT, name), sizes=sizes)
    big.save(os.path.join(OUT, "firefox64.ico"), sizes=[(s, s) for s in (16, 32, 48, 64)])
    for size in (150, 70):
        big.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, f"VisualElements_{size}.png"))
    for name in ("firefox.icns", "document.icns"):
        big.save(os.path.join(OUT, name))


if __name__ == "__main__":
    main()
