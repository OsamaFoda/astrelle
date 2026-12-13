"""Runs privileged JS in Astrelle drawing with the computer's GPU, as on a real desktop, for
measuring smoothness: frames, repaints, main-thread work.

    python3 tools/gpu.py file.js                 # print what file.js returns
    python3 tools/gpu.py file.js --timeout 120

tools/render.py's display (an X server in a window) can't use the GPU (Firefox's GPU check fails
there), so the browser draws in software, where Astrelle's glass, shadows and rounded corners are
slow: frame times measured there are far worse than anyone sees. This one is a private Wayland
display (tools/wayland.py), never on the screen, where the browser draws with the GPU. For
dragging and hovering with a mouse there, tools/drag.py --wayland. file.js runs as with
`dev.py js`. ASTRELLE_UI=<empty folder> gives plain Firefox's behaviour on the same build, to
compare with.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dev  # noqa: E402
import wayland  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--timeout", type=float, default=60, help="seconds the script may run")
    ap.add_argument("--size", default="1280x800")
    ap.add_argument("--rate", type=int, help="the display's refresh rate (Hz), as a 120 Hz laptop's")
    args = ap.parse_args()
    width, height = (int(n) for n in args.size.split("x"))
    with wayland.Display(f"{args.size}@{args.rate}" if args.rate else args.size):
        proc, m = dev.start(width, height, show=True)
        try:
            renderer = m.js("return window.windowUtils.layerManagerType;", 10)
            if "Software" in renderer:
                print(f"warning: the browser draws in software here ({renderer})", file=sys.stderr)
            with open(args.file) as f:
                print(json.dumps(m.js(f.read(), args.timeout), indent=2))
        finally:
            dev.stop(proc)


if __name__ == "__main__":
    main()
