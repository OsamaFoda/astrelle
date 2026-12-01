#!/usr/bin/env python3
"""Makes the README's film of Astrelle in motion, media/astrelle-motion.avif, and an MP4 of it.

    python3 tools/film/film.py               # film a take, edit it, write the AVIF and the MP4
    python3 tools/film/film.py --edit-only   # edit the last take again (after changing edit.py)
    python3 tools/film/edit.py DIR 3.2 7.5   # just those moments of the edit (seconds), as PNGs

A take is Astrelle on an X screen of its own at twice the desktop's resolution (a rootful Xwayland
with -hidpi: it needs a screen at 200% with room for 1440x928), showing the made-up sites in sites/
through a small proxy here, and worked by take.js with a pointer, as a person would, while ffmpeg
films the screen and the script logs where the pointer and every highlight are, frame by frame. The
real mouse is ignored meanwhile, so it can rest anywhere. edit.py turns the take into the film: the
window on a dark stage, a camera easing from shot to shot, the pointer drawn where it went, captions
on glass, and a title card that a pane of glass slides off and back over, so it loops.

Takes and edits go to --dir (astrelle-film in the temporary folder), the AVIF to --out. Needs
Xwayland, ffmpeg (with SVT-AV1 and x264) and Pillow.
"""
import argparse
import http.server
import io
import json
import math
import os
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(REPO, "tools"))
import dev  # noqa: E402


def serve():
    """The made-up sites, by the name asked for. Pages say where their buttons are (POST /__rects),
    for the take to aim the pointer; the news story comes slowly, so the tab's star has time to
    charge; the music is a quiet tone made here, long enough (over 3 s) for Firefox to
    count it as media worth controls (the take mutes it anyway)."""
    rects = {}
    tone = io.BytesIO()
    with wave.open(tone, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        w.writeframes(b"".join(struct.pack("<h", int(2000 * math.sin(2 * math.pi * 220 * i / 8000))) for i in range(8000 * 8)))
    sites = os.path.join(HERE, "sites")

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            rects[urllib.parse.urlsplit(self.path).hostname] = self.rfile.read(int(self.headers["Content-Length"]))
            self.send_response(204)
            self.end_headers()

        def do_GET(self):
            u = urllib.parse.urlsplit(self.path)
            name = u.path.lstrip("/") or "index.html"
            if name == "__rects":
                data, kind = rects.get(u.hostname, b"{}"), "application/json"
            elif name == "tone.wav":
                data, kind = tone.getvalue(), "audio/wav"
            else:
                path = os.path.realpath(os.path.join(sites, u.hostname or "", name))
                if not path.startswith(sites + os.sep) or not os.path.isfile(path):
                    self.send_error(404)
                    return
                data = open(path, "rb").read()
                kind = {".html": "text/html; charset=utf-8", ".svg": "image/svg+xml"}.get(os.path.splitext(path)[1], "application/octet-stream")
                if name == "race.html":
                    time.sleep(2.3)
            self.send_response(200)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def take(work):
    server = serve()
    read_end, write_end = os.pipe()
    xserver = subprocess.Popen(["Xwayland", "-displayfd", str(write_end), "-geometry", "1440x928", "-hidpi", "-noreset"],
                               pass_fds=(write_end,), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.close(write_end)
    try:
        number = b""
        while not number.endswith(b"\n"):
            chunk = os.read(read_end, 16)
            if not chunk:
                sys.exit("Xwayland didn't start")
            number += chunk
        os.environ.update(DISPLAY=":" + number.decode().strip(), GDK_BACKEND="x11", MOZ_ENABLE_WAYLAND="0",
                          ASTRELLE_DEV_PREFS=json.dumps({"layout.css.devPixelsPerPx": "2.25"}))
        os.environ.pop("WAYLAND_DISPLAY", None)
        with open(os.path.join(HERE, "take.js")) as f:
            script = f.read().replace("__OUT__", work).replace("__PORT__", str(server.server_address[1]))
        proc, m = dev.start(1280, 825, dark=True, show=True)
        try:
            time.sleep(2)
            result = m.js(script, 200)
        finally:
            dev.stop(proc)
    finally:
        os.close(read_end)
        xserver.terminate()
        xserver.wait(10)
        server.shutdown()
    if not isinstance(result, dict):
        sys.exit(f"The take failed: {result}")
    print({k: result.get(k) for k in ("seconds", "frames", "slowFrames", "tabs")})
    missing = [k for k in ("playing", "navigated", "closeButton", "next") if not result.get(k)]
    if missing:
        sys.exit("The take went wrong (" + ", ".join(missing) + "): film it again.")


def find_sync(work):
    """The frame where the take's magenta square goes, which lines the film up with its log."""
    size = 100
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", os.path.join(work, "screen.mkv"), "-vf",
                          f"fps=60,format=rgb24,crop={size}:{size}:0:0", "-frames:v", "300", "-f", "rawvideo", "-"],
                         stdout=subprocess.PIPE)
    seen, gone = None, None
    for n in range(300):
        buf = p.stdout.read(size * size * 3)
        if len(buf) < size * size * 3:
            break
        magenta = [i for i in range(size * size) if buf[3 * i] > 200 and buf[3 * i + 1] < 60 and buf[3 * i + 2] > 200]
        if magenta and seen is None:
            seen = (min(i % size for i in magenta), min(i // size for i in magenta))
        if seen and not magenta:
            gone = n
            break
    p.kill()
    if gone is None:
        sys.exit("No sync square in the take's film")
    with open(os.path.join(work, "sync.json"), "w") as f:
        json.dump({"sync_frame": gone, "flag": seen}, f)


def encode(work, out):
    master = os.path.join(work, "master.mkv")
    env = dict(os.environ, SVT_LOG="1")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", master, "-c:v", "libsvtav1", "-preset", "4", "-crf", "32",
                    "-pix_fmt", "yuv420p10le", "-g", "240", "-svtav1-params", "tune=0:enable-overlays=1", "-f", "avif", out],
                   check=True, env=env)
    mp4 = os.path.join(work, "astrelle.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", master, "-c:v", "libx264", "-preset", "slow", "-crf", "18",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], check=True)
    return mp4


def main():
    ap = argparse.ArgumentParser(description="Make the README's film of Astrelle in motion.")
    ap.add_argument("--dir", default=os.path.join(tempfile.gettempdir(), "astrelle-film"), help="where takes and edits go")
    ap.add_argument("--out", default=os.path.join(REPO, "media", "astrelle-motion.avif"), help="the film, as an animated AVIF")
    ap.add_argument("--edit-only", action="store_true", help="edit the last take again")
    args = ap.parse_args()
    work = os.path.abspath(args.dir)
    os.makedirs(work, exist_ok=True)
    if not args.edit_only:
        take(work)
        find_sync(work)
    subprocess.run([sys.executable, os.path.join(HERE, "edit.py"), work], check=True)
    mp4 = encode(work, args.out)
    print(f"{args.out} ({os.path.getsize(args.out) / 1e6:.1f} MB), {mp4} ({os.path.getsize(mp4) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
