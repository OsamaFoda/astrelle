"""Drags with a real mouse in a real Astrelle window: on an X display of its own (a rootful
Xwayland, as tools/render.py), the X server's test extension presses, moves and lets go, so the
desktop's own drag and drop runs, as for a person. Screenshots along the way.

    python3 tools/drag.py out-dir --setup s.js [--after a.js] [--steps 12]

s.js runs first (privileged, as `dev.py js`) and returns where to drag, in CSS pixels of the
window: {"from": [x, y], "to": [x, y], "via": [[x, y], ...], "keys": ["Shift_L"]} (via: optional
points on the way; keys: held through the drag; hover: points the mouse rests on first, after
which s.from.js, next to s.js, is run for where to start, and toJs, if given, for where to end).
After the drop, a.js (if given) runs and its result is printed. Screenshots: out-dir/start.png,
out-dir/mid.png (just before letting go) and out-dir/end.png.

With --wayland, on a private Wayland display instead (tools/wayland.py), as on a GNOME desktop:
the compositor's own drag and drop, and its own window moves (an X display has no window manager
to move a window, so a drag that would move it instead goes unnoticed there). No screenshots.
"""
import argparse
import ctypes
import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dev  # noqa: E402
import wayland  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--setup", required=True)
    ap.add_argument("--after")
    ap.add_argument("--steps", type=int, default=12)
    ap.add_argument("--size", default="1280x800")
    ap.add_argument("--wayland", action="store_true", help="on a private Wayland display (no screenshots)")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    if args.wayland:
        with wayland.Display(args.size) as display:
            drag(args, display.to, display.button, display.key, None, display.window_origin)
        return

    read_end, write_end = os.pipe()
    xserver = subprocess.Popen(["Xwayland", "-displayfd", str(write_end), "-geometry", args.size, "-noreset"],
                               pass_fds=(write_end,), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.close(write_end)
    try:
        number = b""
        while not number.endswith(b"\n"):
            chunk = os.read(read_end, 16)
            if not chunk:
                sys.exit("Xwayland didn't start")
            number += chunk
        display = ":" + number.decode().strip()
        os.environ.update(DISPLAY=display, GDK_BACKEND="x11", MOZ_ENABLE_WAYLAND="0")
        os.environ.pop("WAYLAND_DISPLAY", None)

        x11 = ctypes.cdll.LoadLibrary("libX11.so.6")
        xtst = ctypes.cdll.LoadLibrary("libXtst.so.6")
        x11.XOpenDisplay.restype = ctypes.c_void_p
        dpy = ctypes.c_void_p(x11.XOpenDisplay(display.encode()))

        def move(x, y):
            xtst.XTestFakeMotionEvent(dpy, -1, int(x), int(y), 0)
            x11.XFlush(dpy)

        def button(down):
            xtst.XTestFakeButtonEvent(dpy, 1, 1 if down else 0, 0)
            x11.XFlush(dpy)

        x11.XStringToKeysym.restype = ctypes.c_ulong
        x11.XKeysymToKeycode.argtypes = [ctypes.c_void_p, ctypes.c_ulong]

        def key(name, down):
            code = x11.XKeysymToKeycode(dpy, x11.XStringToKeysym(name.encode()))
            xtst.XTestFakeKeyEvent(dpy, code, 1 if down else 0, 0)
            x11.XFlush(dpy)

        def shot(name):
            subprocess.run(["import", "-display", display, "-window", "root", os.path.join(args.out, name)], check=True)

        def origin(m):
            x, y, scale = m.js("return [window.mozInnerScreenX, window.mozInnerScreenY, window.devicePixelRatio];", 10)
            return [x * scale, y * scale]

        drag(args, move, button, key, shot, origin)
    finally:
        os.close(read_end)
        xserver.terminate()
        try:
            xserver.wait(10)
        except subprocess.TimeoutExpired:
            xserver.kill()


def drag(args, move, button, key, shot, origin):
    """The drag itself, the same on X and Wayland: `origin(m)` is where the window's (0, 0) is on the
    screen; `shot` takes a screenshot (or is None)."""
    width, height = (int(n) for n in args.size.split("x"))
    shot = shot or (lambda name: None)
    proc, m = dev.start(width, height, show=True)
    try:
        time.sleep(2)
        # From the window's CSS pixels to the screen's. (Found first: on Wayland, by moving the mouse
        # over the window, which then rests over the page, out of the way of the setup.)
        scale = m.js("return window.devicePixelRatio;", 10)
        ox, oy = origin(m)
        to_screen = lambda p: (ox + p[0] * scale, oy + p[1] * scale)
        move(*to_screen((width * 0.7, height * 0.7)))
        with open(args.setup) as f:
            plan = m.js(f.read(), 60)
        points = [plan["from"], *plan.get("via", []), plan["to"]]
        print("plan", points, "origin", [ox, oy, scale], file=sys.stderr)
        # Points the mouse rests on first, without pressing (to bring compact mode's sidebar out, say).
        for p in plan.get("hover", []):
            move(*to_screen(p))
            time.sleep(0.8)
        if plan.get("hover"):
            # Where to start is asked again now that the sidebar is out.
            with open(args.setup.replace(".js", ".from.js")) as f:
                points[0] = m.js(f.read(), 10) or points[0]
            # (And where to let go, if the plan says how to find it now: toJs, a script.)
            if plan.get("toJs"):
                points[-1] = m.js(plan["toJs"], 10)
        shot("start.png")
        sx, sy = to_screen(points[0])
        move(sx, sy)
        time.sleep(0.3)
        held = plan.get("keys", [])  # X key names held through the drag, e.g. "Shift_L"
        for name in held:
            key(name, True)
        button(True)
        time.sleep(0.15)
        # A small first move starts the drag, then along the path in steps.
        move(sx + 4, sy + 4)
        time.sleep(0.1)
        last = (sx, sy)
        for p in points[1:]:
            tx, ty = to_screen(p)
            for i in range(1, args.steps + 1):
                move(last[0] + (tx - last[0]) * i / args.steps, last[1] + (ty - last[1]) * i / args.steps)
                time.sleep(0.03)
            last = (tx, ty)
        time.sleep(0.4)
        shot("mid.png")
        button(False)
        for name in held:
            key(name, False)
        time.sleep(1.2)
        shot("end.png")
        if args.after:
            with open(args.after) as f:
                print(json.dumps(m.js(f.read(), 30), indent=2))
    finally:
        dev.stop(proc)


if __name__ == "__main__":
    main()
