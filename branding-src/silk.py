"""Draws Astrelle's Silk wallpaper: black silk in broad, sweeping folds, lit from above so their
crests catch a cool, glossy sheen.

The cloth is a height map: sheets running across the picture at a slant, each bent by slow waves,
folded tighter in some places and lying almost flat in others. It's lit as glossy cloth under a
long strip of light: it shines where it leans toward the light just so, which draws a bright line
along each fold with a soft glow either side, and is near-black elsewhere, with a little grain so
the dark gradients don't show steps.

    python3 branding-src/silk.py ui/wallpapers/silk.jpg          (4K)
    python3 branding-src/silk.py /tmp/preview.png 480           (a quick look, 480 wide)

It's one of the wallpapers Astrelle Settings offers (scripts/wallpaper.mjs).
"""
import math
import random
import sys

from PIL import Image, ImageChops

WIDTH, HEIGHT = 3840, 2160
BASE = (4, 5, 7)  # the cloth in shadow
SHEEN = (214, 220, 228)  # the light on it: cool silver


def height(x, y):
    """The cloth's height at (x, y), both 0-1 across the picture's width."""
    # Along the sheets (u) and across them (v), slanting down to the right.
    u = x * 0.86 + y * 0.5
    v = -x * 0.5 + y * 0.86
    # Slow waves bend the sheets.
    v += 0.09 * math.sin(4.1 * u + 0.6) + 0.045 * math.sin(9.3 * u - 1.2) + 0.03 * math.sin(2.2 * u + 7.0 * v)
    # Folds: tighter in some places, nearly flat in others.
    fold = 1 + 0.55 * math.sin(3.3 * u - 1.0)
    swell = 0.5 + 0.5 * math.sin(2.6 * v + 1.9 * u + 0.4)
    wave = math.sin(fold * 9 * v)
    # Crests come to an edge, as pulled silk does, rather than rounding off.
    crest = math.copysign(abs(wave) ** 0.7, wave)
    return swell * crest * 0.045 + 0.05 * math.sin(5.0 * v + 1.3 * u)


def render(width):
    w, h = width, round(width * HEIGHT / WIDTH)
    step = 1 / w
    rows = [[height(x * step, y * step) for x in range(w + 1)] for y in range(h + 1)]
    pixels = bytearray()
    rng = random.Random(3)
    for y in range(h):
        here, below = rows[y], rows[y + 1]
        for x in range(w):
            dx = (here[x + 1] - here[x]) / step
            dy = (below[x] - here[x]) / step
            n = math.sqrt(dx * dx + dy * dy + 1)
            # How far the cloth here leans toward the light, a long bright strip above and to the
            # left: it shines where it leans just so, a line along every fold, sharp in the middle
            # with a soft glow either side, and dark wherever it turns away.
            lean = (0.6 * dx + 0.8 * dy) / n
            glow = 0.95 * math.exp(-((lean - 0.42) / 0.08) ** 2) + 0.22 * math.exp(-((lean - 0.3) / 0.2) ** 2)
            # Darker toward the corners, as in a photograph of cloth.
            fade = 1 - 0.55 * (((x / w) - 0.55) ** 2 + ((y / h) - 0.4) ** 2)
            glow *= max(0.0, fade)
            grain = rng.uniform(-0.6, 0.6)
            pixels += bytes(max(0, min(255, round(b + (s - b) * glow + grain))) for b, s in zip(BASE, SHEEN))
    return Image.frombytes("RGB", (w, h), bytes(pixels))


if __name__ == "__main__":
    out = sys.argv[1]
    width = int(sys.argv[2]) if len(sys.argv) > 2 else WIDTH
    if width == WIDTH:
        picture = render(WIDTH)
        # A little grain, so the dark gradients don't show steps.
        grain = Image.effect_noise((WIDTH, HEIGHT), 1.0).convert("RGB")
        picture = ImageChops.add(picture, grain, offset=-128)
        picture.save(out, quality=88, subsampling=0)
    else:
        render(width).save(out)
