"""Lays Astrelle's star (icons/astrelle-star.png) on its Silk wallpaper's cloth (silk.py): the picture at
the top of the README.

The cloth is the wallpaper's, its whole width, and a little more of it below. The light is the cloth's,
from above and to the left: the star's shadow falls down to the right, with some of the light that came
through the glass in it, rose; and the brightest places glow a little, as they do in a photograph.

    python3 branding-src/star-on-silk.py            (writes star-on-silk.jpg, here)
    python3 branding-src/star-on-silk.py out.png
"""
import os
import sys

from PIL import Image, ImageChops, ImageFilter

import icon
import silk

HERE = os.path.dirname(os.path.abspath(__file__))
WIDTH, HEIGHT = 1440, 920  # twice as big as the README shows it, for sharp screens
STAR = 742  # the star, across
MIDDLE = (720, 452)  # and its middle


def part(channel, share):
    """That share of a greyscale picture."""
    return channel.point(lambda v: round(v * share))


def light(picture, colour, strength):
    """A greyscale picture as light of that colour, to screen onto another."""
    return Image.merge("RGB", [part(picture, strength * c / 255) for c in colour])


def cloth():
    # (Drawn twice as big and made smaller, so the thin creases are smooth.)
    silk.WIDTH, silk.HEIGHT = WIDTH, HEIGHT
    return silk.render(2 * WIDTH).resize((WIDTH, HEIGHT), Image.LANCZOS)


def laid(cloth):
    star = Image.open(icon.PICTURE).convert("RGBA").resize((STAR, STAR), Image.LANCZOS)
    corner = (MIDDLE[0] - STAR // 2, MIDDLE[1] - STAR // 2)

    def on_canvas(channel, by=(0, 0), blur=0):
        canvas = Image.new("L", (WIDTH, HEIGHT))
        canvas.paste(channel, (corner[0] + by[0], corner[1] + by[1]))
        return canvas.filter(ImageFilter.GaussianBlur(blur)) if blur else canvas

    shape = star.getchannel("A")
    glass = Image.composite(star.convert("RGB"), Image.new("RGB", star.size), shape)
    # Its shadow: close under it, and further off, softer.
    picture = cloth
    for by, blur, dark in (((10, 14), 9, 0.55), ((34, 46), 30, 0.7)):
        shadow = part(on_canvas(shape, by, blur), dark)
        picture = ImageChops.multiply(picture, Image.merge("RGB", [ImageChops.invert(shadow)] * 3))
    # The light that came through it: its brightest glass, thrown down to the right.
    bright = glass.convert("L").point(lambda v: max(0, min(255, round((v - 120) * 2.2))))
    for by, blur, strength in (((30, 38), 11, 0.42), ((52, 66), 26, 0.35)):
        picture = ImageChops.screen(picture, light(on_canvas(bright, by, blur), (236, 150, 138), strength))
    # The star, with a little of the cloth's light in its darker glass.
    canvas = Image.new("RGB", (WIDTH, HEIGHT))
    canvas.paste(glass, corner)
    through = ImageChops.offset(cloth, -14, -18).filter(ImageFilter.GaussianBlur(2))
    canvas = ImageChops.screen(canvas, through.point(lambda v: round(v * 0.08)))
    picture = Image.composite(canvas, picture, on_canvas(shape))
    # What's brightest glows.
    top = picture.convert("L").point(lambda v: max(0, min(255, (v - 185) * 4)))
    for blur, strength in ((5, 0.14), (22, 0.2)):
        picture = ImageChops.screen(picture, light(top.filter(ImageFilter.GaussianBlur(blur)), (255, 226, 218), strength))
    # A little grain, so the dark gradients don't show steps.
    return ImageChops.add(picture, Image.effect_noise((WIDTH, HEIGHT), 1.2).convert("RGB"), offset=-128)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "star-on-silk.jpg")
    laid(cloth()).save(out, quality=90, subsampling=0)
