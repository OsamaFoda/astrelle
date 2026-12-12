"""A private Wayland display, as on a GNOME desktop, for tools/gpu.py and tools/drag.py --wayland:
mutter, headless, with a virtual monitor, on a D-Bus session of its own (never the screen or the
desktop's session), where the browser draws with the GPU; and a mouse and keyboard of its own,
through mutter's remote desktop interface, which reach the browser as a person's would.

    with Display() as d:              # sets WAYLAND_DISPLAY for browsers started meanwhile
        d.to(x, y); d.button(True); d.key(0xffe1, True)
"""
import os
import signal
import subprocess
import time

BTN_LEFT = 0x110
KEYSYMS = {"Shift_L": 0xffe1, "Control_L": 0xffe3, "Alt_L": 0xffe9}


class Display:
    def __init__(self, size="1280x800"):
        self.name = f"astrelle-wayland-{os.getpid()}"
        self.bus = subprocess.Popen(["dbus-daemon", "--session", "--nofork", "--print-address=1"],
                                    stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True)
        self.address = self.bus.stdout.readline().decode().strip()
        env = dict(os.environ, DBUS_SESSION_BUS_ADDRESS=self.address)
        env.pop("WAYLAND_DISPLAY", None)
        env.pop("DISPLAY", None)
        self.mutter = subprocess.Popen(["mutter", "--headless", "--wayland", "--no-x11", "--virtual-monitor", size,
                                        "--wayland-display", self.name],
                                       env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        socket = os.path.join(os.environ.get("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}"), self.name)
        for _ in range(100):
            if os.path.exists(socket):
                break
            if self.mutter.poll() is not None:
                self.close()
                raise RuntimeError("mutter didn't start")
            time.sleep(0.1)
        else:
            self.close()
            raise RuntimeError("mutter didn't open its display")
        self.session = None
        self.x = self.y = 0.0

    def __enter__(self):
        self.saved = {k: os.environ.get(k) for k in ("WAYLAND_DISPLAY", "MOZ_ENABLE_WAYLAND", "GDK_BACKEND", "DISPLAY")}
        os.environ.update(WAYLAND_DISPLAY=self.name, MOZ_ENABLE_WAYLAND="1", GDK_BACKEND="wayland")
        os.environ.pop("DISPLAY", None)
        return self

    def __exit__(self, *exc):
        for key, value in self.saved.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
        self.close()

    # The mouse and keyboard: a remote desktop session, started the first time they're used.
    def _call(self, path, interface, method, args):
        return self.conn.call_sync("org.gnome.Mutter.RemoteDesktop", path, interface, method, args, None,
                                   self.Gio.DBusCallFlags.NONE, 5000, None).unpack()

    def _input(self, method, signature, values):
        if not self.session:
            import gi
            gi.require_version("Gio", "2.0")
            from gi.repository import Gio, GLib
            self.Gio, self.GLib = Gio, GLib
            self.conn = Gio.DBusConnection.new_for_address_sync(
                self.address, Gio.DBusConnectionFlags.AUTHENTICATION_CLIENT | Gio.DBusConnectionFlags.MESSAGE_BUS_CONNECTION, None, None)
            for _ in range(50):
                try:
                    self.session = self._call("/org/gnome/Mutter/RemoteDesktop", "org.gnome.Mutter.RemoteDesktop", "CreateSession", None)[0]
                    break
                except GLib.Error:
                    time.sleep(0.2)
            self._call(self.session, "org.gnome.Mutter.RemoteDesktop.Session", "Start", None)
            # From the monitor's corner, where every move is counted from (they're relative).
            for _ in range(4):
                self._call(self.session, "org.gnome.Mutter.RemoteDesktop.Session", "NotifyPointerMotionRelative", GLib.Variant("(dd)", (-5000, -5000)))
        self._call(self.session, "org.gnome.Mutter.RemoteDesktop.Session", method, self.GLib.Variant(signature, values))

    def to(self, x, y):
        """The mouse to (x, y) on the monitor."""
        self._input("NotifyPointerMotionRelative", "(dd)", (x - self.x, y - self.y))
        self.x, self.y = x, y

    def button(self, down, which=BTN_LEFT):
        self._input("NotifyPointerButton", "(ib)", (which, down))

    def key(self, name, down):
        self._input("NotifyKeyboardKeysym", "(ub)", (KEYSYMS.get(name, name), down))

    def window_origin(self, m):
        """Where the browser window's (0, 0) is on the monitor (Wayland doesn't tell a window where
        it is): the mouse is moved over the monitor until the window sees it."""
        m.js("window.__aetherSeen = null; window.addEventListener('mousemove', e => { if (e.view === window) "
             "window.__aetherSeen = [e.screenX - e.clientX, e.screenY - e.clientY]; }, true); return 1;", 10)
        for y in (25, 50, 300, 150, 500, 700):
            for x in range(40, 1280, 60):
                self.to(x, y)
                time.sleep(0.05)
                seen = m.js("return window.__aetherSeen;", 10)
                if seen:
                    return seen
        raise RuntimeError("the window never saw the mouse")

    def close(self):
        for proc in (getattr(self, "mutter", None), getattr(self, "bus", None)):
            if not proc:
                continue
            try:
                os.killpg(proc.pid, signal.SIGTERM)
                proc.wait(10)
            except ProcessLookupError:
                pass
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
