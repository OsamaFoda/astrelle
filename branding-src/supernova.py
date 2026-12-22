"""Draws the pictures of Supernova (ui/newtab/supernova.mjs), one in each colour theme's colour, with
the page's own drawing, on this computer's graphics card: ui/wallpapers/supernova-<theme>.jpg.

    python3 branding-src/supernova.py
"""
import base64
import io
import json
import os
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = """
await new Promise(r => setTimeout(r, 1500));
BrowserCommands.openTab();
await new Promise(r => setTimeout(r, 1500));
const doc = gBrowser.selectedBrowser.contentDocument;
const { drawing, START } = await import("chrome://aether/content/newtab/supernova.mjs");
const canvas = doc.createElement("canvas");
canvas.style.cssText = "position: fixed; left: -9999px; width: 1440px; height: 930px";
Object.assign(canvas, { width: 1920, height: 1240 });
doc.body.append(canvas);
const draw = await drawing(canvas), out = {};
for (const theme of ["nebula", "ocean", "aurora", "sunset", "rose", "graphite"]) {
  draw(START, theme, [0, 0, -99, 0]);
  out[theme] = canvas.toDataURL("image/png");
}
return out;
"""

with tempfile.NamedTemporaryFile("w", suffix=".js") as script:
    script.write(SCRIPT)
    script.flush()
    said = subprocess.run([sys.executable, os.path.join(HERE, "tools", "gpu.py"), script.name], capture_output=True, text=True, check=True).stdout
for theme, url in json.loads(said[said.index("{"):]).items():
    picture = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB")
    path = os.path.join(HERE, "ui", "wallpapers", f"supernova-{theme}.jpg")
    picture.save(path, quality=84, optimize=True, progressive=True)
    print(path, os.path.getsize(path) // 1024, "KB")
