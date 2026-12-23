"""Draws the lightning on the loading star (ui/scripts/loading-star.mjs), one picture in each colour
theme's colour: ui/icons/bolts-<theme>.webp. Each is its 96 moments, 30 a second, 12 across and 8
down, 60 pixels each (30 of the page's, with the star's 16 in their middle), and goes round without a
seam: 3.2 seconds.

    python3 branding-src/bolts.py
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = r"""
const COLOURS = { ocean: ["#2f8dff", "#9edcff"], rose: ["#f0708c", "#ffccdf"], nebula: ["#7c6bff", "#c3ccff"],
  aurora: ["#25c98a", "#b3ffe6"], sunset: ["#ff8a3c", "#ffdcb0"], graphite: ["#9aa8c0", "#d0e2ff"] };
const FRAMES = 96, ACROSS = 12, SIZE = 60, LOOP = 3.2, STAR = 16; // (the star's radius, in the picture's pixels)
const h = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const zig = (x, f, s) => { const v = x * f + s, i = Math.floor(v); return h(i) * (1 - (v - i)) + h(i + 1) * (v - i) - 0.5; };
// From one point to the next, across the corner between them, or to that one's side; strays in zigzags
// of four sizes, which drift as it burns. (1 is the star's radius.)
function path(k, seed, age) {
  const a = (k - 1) * Math.PI / 2, b = a + Math.PI / 2, m = (a + b) / 2, end = h(seed * 3.1) > 0.72 ? 0.55 : 0.93, bow = 0.55 + 0.3 * h(seed * 5.7);
  const p = [Math.cos(a) * 0.93, Math.sin(a) * 0.93], q = [Math.cos(b) * end, Math.sin(b) * end], c = [Math.cos(m) * bow, Math.sin(m) * bow], out = [];
  for (let i = 0; i <= 26; i++) {
    const x = i / 26, y = 1 - x, ends = ease(0, 0.12, x) * ease(1, 0.86, x);
    let j = 0, A = 0.27, f = 3.4;
    for (let n = 0; n < 4; n++) { j += A * zig(x, f, seed * 7.3 + n * 13.7 + age * (0.9 + n * 0.5)); A *= 0.6; f *= 2.05; }
    out.push([0, 1].map(n => y * y * p[n] + 2 * x * y * c[n] + x * x * q[n] + (n ? Math.sin(m) : Math.cos(m)) * j * ends));
  }
  return out;
}
// Which strikes there are, of four places' (6, 7, 5 and 6 in the round): of many draws, the evenest, one
// or two seen at a time.
const STRIKES = [6, 7, 5, 6];
const strike = (k, t, draw) => {
  const c = t / LOOP * STRIKES[k] + h(k * 4.7 + draw), id = (Math.floor(c) % STRIKES[k]) * 1.7 + k * 11 + draw * 3.1;
  return h(id * 2.3) > 0.52 ? null : { f: c % 1, id };
};
const uneven = draw => {
  let sum = 0;
  for (let n = 0; n < FRAMES; n++) {
    let seen = 0;
    for (let k = 0; k < 4; k++) { const s = strike(k, n / FRAMES * LOOP, draw); if (s && s.f < 0.6) seen++; }
    sum += [6, 0, 0.6, 5, 12][seen];
  }
  return sum;
};
const DRAW = Array.from({ length: 3000 }, (_, i) => i).reduce((best, i) => { const u = uneven(i); return u < best[1] ? [i, u] : best; }, [0, Infinity])[0];
const pictures = {};
for (const [theme, [gas, spark]] of Object.entries(COLOURS)) {
  const canvas = new OffscreenCanvas(SIZE * ACROSS, SIZE * FRAMES / ACROSS), all = canvas.getContext("2d");
  for (let n = 0; n < FRAMES; n++) {
    const one = new OffscreenCanvas(SIZE, SIZE), g = one.getContext("2d"), t = n / FRAMES * LOOP;
    g.translate(SIZE / 2, SIZE / 2); g.scale(STAR, STAR);
    g.globalCompositeOperation = "lighter"; g.lineCap = g.lineJoin = "round";
    for (let k = 0; k < 4; k++) {
      const struck = strike(k, t, DRAW);
      if (!struck) continue;
      const { f, id } = struck;
      const on = (f < 0.12 ? f / 0.12 : Math.pow(1 - (f - 0.12) / 0.88, 1.3)) * (0.8 + 0.2 * h(n + k)), way = path(k, id, f * LOOP / STRIKES[k]);
      const shown = Math.max(2, Math.ceil(way.length * Math.min(1, f / 0.14)));
      g.filter = "blur(1.76px)"; g.globalAlpha = on * 0.6; g.strokeStyle = spark; g.lineWidth = 0.16;
      g.beginPath(); way.slice(0, shown).forEach(p => g.lineTo(...p)); g.stroke();
      g.filter = "none"; g.globalAlpha = on; g.strokeStyle = "#fff";
      for (let i = 1; i < shown; i++) { g.beginPath(); g.moveTo(...way[i - 1]); g.lineTo(...way[i]); g.lineWidth = 0.075 * (1 - 0.5 * i / way.length); g.stroke(); }
      // The glass lights where it's struck.
      for (const [p, much] of [[way[0], 1], [way.at(-1), shown === way.length ? 0.9 : 0]]) {
        const b = g.createRadialGradient(...p, 0, ...p, 0.34);
        b.addColorStop(0, "#fff"); b.addColorStop(0.1, "#ffffffcc"); b.addColorStop(0.28, spark + "66"); b.addColorStop(1, gas + "00");
        g.globalAlpha = on * much * 0.7; g.fillStyle = b; g.fillRect(p[0] - 0.34, p[1] - 0.34, 0.68, 0.68);
      }
    }
    all.drawImage(one, n % ACROSS * SIZE, Math.floor(n / ACROSS) * SIZE);
  }
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality: 0.9 })).arrayBuffer());
  let text = ""; for (const byte of bytes) text += String.fromCharCode(byte);
  pictures[theme] = btoa(text);
}
return pictures;
"""

with tempfile.NamedTemporaryFile("w", suffix=".js") as script:
    script.write(SCRIPT)
    script.flush()
    said = subprocess.run([sys.executable, os.path.join(HERE, "tools", "dev.py"), "js", script.name, "--timeout", "60"], capture_output=True, text=True, check=True).stdout
for theme, picture in json.loads(said[said.index("{"):]).items():
    path = os.path.join(HERE, "ui", "icons", f"bolts-{theme}.webp")
    with open(path, "wb") as file:
        file.write(base64.b64decode(picture))
    print(path, os.path.getsize(path))
