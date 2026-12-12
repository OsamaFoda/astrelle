"""Runs privileged JS in Astrelle drawing with the computer's GPU, as on a real desktop, for
measuring smoothness: frames, repaints, main-thread work.

    python3 tools/gpu.py file.js                 # print what file.js returns
    python3 tools/gpu.py file.js --timeout 120

tools/render.py's display (an X server in a window) can't use the GPU (Firefox's GPU check fails
there), so the browser draws in software, where Astrelle's glass, shadows and rounded corners are
slow: frame times measured there are far worse than anyone sees. This one is a private Wayland
display (mutter, headless, with a virtual monitor, on a D-Bus session of its own), never on the
screen, where the browser draws with the GPU. Synthesized mouse moves don't reach it: for hovering
and dragging, use tools/drag.py. file.js runs as with `dev.py js`. ASTRELLE_UI=<empty folder>
gives plain Firefox's behaviour on the same build, to compare with.
"""
import argparse
import json
import os
import signal
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dev  # noqa: E402


def start_display(size="1280x800"):
    """A headless mutter on a Wayland socket of its own; returns (process, socket name)."""
    name = f"astrelle-gpu-{os.getpid()}"
    socket = os.path.join(os.environ.get("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}"), name)
    env = dict(os.environ)
    env.pop("WAYLAND_DISPLAY", None)
    env.pop("DISPLAY", None)
    proc = subprocess.Popen(["dbus-run-session", "--", "mutter", "--headless", "--wayland", "--no-x11",
                             "--virtual-monitor", size, "--wayland-display", name],
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, start_new_session=True)
    for _ in range(100):
        if os.path.exists(socket):
            return proc, name
        if proc.poll() is not None:
            sys.exit("mutter didn't start: " + proc.stderr.read().decode()[-500:])
        time.sleep(0.1)
    stop_display(proc)
    sys.exit("mutter didn't open its display")


def stop_display(proc):
    try:
        os.killpg(proc.pid, signal.SIGTERM)
        proc.wait(10)
    except ProcessLookupError:
        pass
    except subprocess.TimeoutExpired:
        os.killpg(proc.pid, signal.SIGKILL)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--timeout", type=float, default=60, help="seconds the script may run")
    ap.add_argument("--size", default="1280x800")
    args = ap.parse_args()
    width, height = (int(n) for n in args.size.split("x"))
    display, name = start_display(args.size)
    try:
        os.environ.update(WAYLAND_DISPLAY=name, MOZ_ENABLE_WAYLAND="1", GDK_BACKEND="wayland")
        os.environ.pop("DISPLAY", None)
        proc, m = dev.start(width, height, show=True)
        try:
            renderer = m.js("return window.windowUtils.layerManagerType;", 10)
            if "Software" in renderer:
                print(f"warning: the browser draws in software here ({renderer})", file=sys.stderr)
            with open(args.file) as f:
                print(json.dumps(m.js(f.read(), args.timeout), indent=2))
        finally:
            dev.stop(proc)
    finally:
        stop_display(display)


if __name__ == "__main__":
    main()
