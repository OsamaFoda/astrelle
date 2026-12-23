// A tab loading, and its page in (styles/aether.css, "Loading"): the star charges, lightning leaping
// between its points; when the page is in, it's a supernova. On the tab you're on, the whole of it,
// drawn here: the star falls in on itself, flashes, and a wave crosses the tab, leaving gas glowing
// behind it, with the site's icon coming out of the light. On a tab in the background it's a soft puff
// of light, which is only styles, as it is for all where the graphics card can't draw the whole one.
//
// The lightning is a picture of its moments for each theme (icons/bolts-*.webp, drawn by
// branding-src/bolts.py), which the graphics card steps through by itself: a page that keeps the
// browser busy as it loads doesn't hold it up. The supernova is one small canvas to a window, put in
// the tab for a second and a half.

const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
const HTML = "http://www.w3.org/1999/xhtml";
const LASTS = 1.4; // seconds
const COLOURS = { // each theme's gas, and its light
  nebula: [[0.486, 0.42, 1], [0.765, 0.8, 1]],
  ocean: [[0.184, 0.553, 1], [0.62, 0.863, 1]],
  aurora: [[0.145, 0.788, 0.541], [0.702, 1, 0.902]],
  sunset: [[1, 0.541, 0.235], [1, 0.863, 0.69]],
  rose: [[0.941, 0.439, 0.549], [1, 0.8, 0.875]],
  graphite: [[0.604, 0.659, 0.753], [0.816, 0.886, 1]],
};

const WHOLE = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// In the tab's own pixels, from the star's middle (y down). Its light is added to what's there; on a
// light sidebar, where nothing gets lighter, it's laid over it instead, in the theme's own colour.
const NOVA = `#version 300 es
precision highp float;
uniform vec2 size, at; uniform float dots, time, round, light, turn; uniform vec3 gas, spark; uniform sampler2D star;
out vec4 color;
const float FALL = .13;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
}
void main() {
  vec2 at0 = vec2(gl_FragCoord.x, size.y * dots - gl_FragCoord.y) / dots, p = at0 - at;
  p.x *= turn; float d = length(p), x = time - FALL; vec2 u = p / (d + .01);
  vec3 lit = vec3(0); float cover = 0.; // light added, and how much of what's under it is hidden

  // The star falls in on itself, turning white.
  if (x < 0.) {
    float f = time / FALL; f *= f; vec2 s = p / (8. * (1. - .38 * f));
    vec4 S = textureLod(star, s * .5 + .5, max(log2(4. / dots), 0.)) * step(max(abs(s.x), abs(s.y)), 1.);
    lit = mix(S.rgb, vec3(S.a), .75 * f); cover = S.a;
    float glow = exp(-d * d / 60.) * (.6 + .4 * f);
    lit += (gas * (1. - f) + spark * f) * glow * (1. - cover * .5) + vec3(1) * exp(-d * d / 14.) * f;
  } else {
    float far = length(vec2(max(at.x, size.x - at.x), size.y)) * 1.12, R = 5. + far * (1. - exp(-x * 3.4));
    float fade = exp(-x * 2.1) * (1. - smoothstep(.75, 1.2, x)), go = x * .55;
    // The wave, a bright uneven front, and the gas it leaves glowing behind it.
    float q = R * (1. - .07 * noise(u * 3. + vec2(7., R * .012)) - .03 * noise(u * 9. + vec2(0, 3.))) - d;
    float w = noise(p * .055 + vec2(3., -go)), cloud = noise(p * vec2(.05, .085) + vec2(w * 2.2 - go, w * 1.6)) * .6 + noise(p * vec2(.13, .17) + vec2(-w * 2., go * 2.)) * .4;
    float thread = pow(1. - abs(2. * noise(p * vec2(.06, .12) + vec2(w * 2.6, w * 2.2 + 4.)) - 1.), 6.), in0 = smoothstep(-.6, .4, q);
    float front = q < 0. ? exp(-q * q * .9) : exp(-q * .34), body = exp(-max(q, 0.) / (9. + R * .3) * 1.5) * in0;
    float hot = front * (.55 + .6 * w) + body * thread * .75, cool = body * (.25 + 1.8 * cloud * cloud) + (.12 + .15 * cloud) * in0 + front * .35;
    lit += (mix(gas, spark, hot / (hot + cool + .001)) * min(hot + cool, 1.) + vec3(1) * front * front * .4) * fade;
    // The flash, and its four rays, along the star's points.
    lit += (vec3(1) * exp(-d * d / 26.) * 1.4 + spark * exp(-d * d / 110.) * .8 + gas * exp(-d * d / 330.) * .5) * min(exp(-x * 8.5) * 1.3, 1.);
    float ray = exp(-x * 5.2) * smoothstep(0., .05, x), grow = .35 + .65 * smoothstep(0., .28, x); vec2 a = abs(p), L = vec2(95., 34.) * grow;
    vec2 thin = vec2(1.5 * pow(max(1. - a.x / L.x, 0.), 3.), 1.3 * pow(max(1. - a.y / L.y, 0.), 3.)) + .02;
    lit += mix(spark, vec3(1), exp(-d * .12)) * (exp(-a.y * a.y / thin.x / thin.x) * step(a.x, L.x) * (1. - a.x / L.x) + exp(-a.x * a.x / thin.y / thin.y) * step(a.y, L.y) * (1. - a.y / L.y)) * ray;
    // Sparks thrown out, small four-pointed stars, slowing as they go.
    bool row = size.x - at.x > at.x * 1.5;
    for (float i = 0.; i < 22.; i++) {
      float ang = row ? (h1(i * 3.7) - .5) * 1.1 * (mod(i, 5.) > .5 ? .55 : 3.) : h1(i * 3.7) * 6.283, reach = row ? 30. + 170. * pow(h1(i * 5.1), 1.3) : 10. + 34. * h1(i * 5.1);
      float age = x / (.55 + .6 * h1(i * 8.3)); if (age > 1.) continue;
      vec2 s = abs(p - vec2(cos(ang), sin(ang) * .8) * reach * (1. - exp(-x * 4.))); float z = (.7 + 1.7 * h1(i * 2.9)) * (1. - age * .5), e = length(s);
      if (e > z * 3.) continue;
      float glint = smoothstep(1.15, .75, pow(s.x / z, .55) + pow(s.y / z, .55));
      lit += (vec3(1) * glint + spark * exp(-e * e / z / z * 1.4) * .5) * pow(1. - age, 1.3) * (.65 + .35 * sin(x * 30. + i * 9.));
    }
    // The tab's edge, lit where the wave is passing.
    vec2 c = abs(at0 - size * .5) - size * .5 + round; float edge = abs(length(max(c, 0.)) + min(max(c.x, c.y), 0.) - round + .6);
    lit += spark * smoothstep(1., .3, edge) * smoothstep(R * .95 - 34., R * .95 - 6., d) * smoothstep(R * .95, R * .95 - 6., d) * min(fade * 1.4, 1.);
  }
  float most = max(lit.r, max(lit.g, lit.b));
  if (light > .5) {
    float a = clamp(max(most * .92, cover), 0., 1.); vec3 deep = mix(gas * .92, vec3(1), smoothstep(1.1, 2., most) * .85);
    color = x < 0. && cover > 0. ? vec4(min(lit, 1.), a) : vec4(deep * a, a);
  } else color = vec4(min(lit, 1.), clamp(max(cover, most * .45), 0., 1.));
}`;

// One window's drawing: { canvas, draw(seconds, look) }, or null where it can't be.
async function drawing(win) {
  const canvas = win.document.createElementNS(HTML, "canvas");
  canvas.className = "aether-nova";
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const aside = gl.getExtension("KHR_parallel_shader_compile"), program = gl.createProgram();
  [WHOLE, NOVA].forEach((source, i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  // (Made ready off to the side, where the driver can: asking whether it's done would hold the window up.)
  while (aside && !gl.isContextLost() && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 20));
  if (gl.isContextLost()) return null;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Astrelle: the loading star", gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = Object.fromEntries(["size", "at", "dots", "time", "round", "light", "turn", "gas", "spark"].map(n => [n, gl.getUniformLocation(program, n)]));
  let theme = null;
  const made = {
    canvas,
    // The star's picture, as the theme has it.
    async dress(name) {
      if (theme === name) return;
      const image = new win.Image();
      image.src = `chrome://aether/content/icons/star-lit-${name}.png`;
      await image.decode();
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      if (!theme) { // (drawn once ahead, unseen: a driver may finish making it only as it's first used)
        made.look({ width: 230, height: 32, x: 16, y: 16, dots: win.devicePixelRatio, round: 10, light: 0, turn: 1, colours: COLOURS[name] });
        for (const time of [0.05, 0.4]) made.draw(time);
      }
      theme = name;
    },
    dressed: name => theme === name,
    lost: () => gl.isContextLost(),
    look({ width, height, x, y, dots, round, light, turn, colours }) {
      const w = Math.round(width * dots), h = Math.round(height * dots);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h }); // (made anew, even at the same size)
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, width, height);
      gl.uniform2f(at.at, x, y);
      for (const [name, value] of Object.entries({ dots, round, light, turn })) gl.uniform1f(at[name], value);
      gl.uniform3fv(at.gas, colours[0]);
      gl.uniform3fv(at.spark, colours[1]);
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(time) {
      gl.uniform1f(at.time, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return made;
}

export function init(win) {
  const { gBrowser, document } = win, calm = win.matchMedia("(prefers-reduced-motion: reduce)");
  const theme = () => document.documentElement.getAttribute("aether-palette") ?? "sunset"; // (palette.mjs)
  let nova = null, making = null, playing = null, prepared = null;

  const ready = () => {
    if (nova?.lost()) nova = making = null;
    making ??= drawing(win).then(made => (nova = made), e => console.error("Astrelle: the loading star", e));
    return making.then(() => nova?.dress(theme())).catch(e => console.error("Astrelle: the loading star", e));
  };

  const stop = () => {
    if (!playing) return;
    win.cancelAnimationFrame(playing.frame);
    clearTimeout(playing.timer);
    playing.tab.removeAttribute("aether-nova");
    nova?.canvas.remove();
    playing = null;
  };

  // The canvas in the tab, the size of it, its star where the tab's is. False where there's no seeing it.
  const place = tab => {
    if (!nova || nova.lost() || !nova.dressed(theme())) return false;
    const where = tab.querySelector(".tab-loading-burst"), box = where.getBoundingClientRect(), star = tab.querySelector(".tab-icon-stack").getBoundingClientRect();
    if (box.width < 8 || box.height < 8 || box.right <= 0 || box.left >= win.innerWidth || box.bottom <= 0 || box.top >= win.innerHeight) return false;
    const rtl = win.getComputedStyle(tab).direction === "rtl", [r, g, b] = win.getComputedStyle(tab.querySelector(".tab-label")).color.match(/[\d.]+/g).map(Number);
    // (The icon's own 16 pixels: beside them, the stack may have room to the words.)
    const x = star.width > 17 && !tab.pinned ? (rtl ? star.right - 8 : star.left + 8) - box.left : star.left + star.width / 2 - box.left;
    nova.look({
      width: box.width, height: box.height, x, y: star.top + star.height / 2 - box.top, dots: win.devicePixelRatio, turn: rtl ? -1 : 1,
      round: parseFloat(win.getComputedStyle(where).borderTopLeftRadius) || 0, light: r + g + b < 384 ? 1 : 0, colours: COLOURS[theme()],
    });
    if (nova.canvas.parentNode !== where) where.append(nova.canvas);
    return true;
  };

  // It's put there, empty, while the page loads: the first time a canvas is shown costs a frame or two,
  // which would be just as the star goes.
  const prepare = async tab => {
    await ready();
    if (playing || tab.closing || !tab.selected || !tab.hasAttribute("busy") || !place(tab)) return;
    nova.clear();
    prepared = { tab, theme: theme(), pinned: tab.pinned };
  };

  // Whether it can be the whole one is known at once: otherwise it's the puff, already on its way.
  const play = tab => {
    stop();
    // (Measured as the page began loading; again only if that's of no use now.)
    const as = prepared;
    prepared = null;
    const there = as?.tab === tab && as.theme === theme() && as.pinned === tab.pinned && tab.contains(nova.canvas) && !nova.lost();
    if (!there && !place(tab)) return;
    const began = win.performance.now();
    let drawn = -1;
    const next = () => {
      const time = (win.performance.now() - began) / 1000;
      if (time >= LASTS || nova.lost()) return stop();
      if (time - drawn > 0.013) { // (60 times a second is smooth for gas, whatever the screen's rate)
        nova.draw(time);
        drawn = time;
      }
      playing.frame = win.requestAnimationFrame(next);
    };
    playing = { tab, frame: 0, timer: setTimeout(stop, LASTS * 1000 + 400) }; // (behind other windows, no frames come)
    tab.setAttribute("aether-nova", "");
    next();
  };

  // The lightning, on the star while it charges; as the page comes in, it goes with it.
  const strike = tab => {
    if (calm.matches || tab.querySelector(".aether-bolts")) return;
    const bolts = document.createElementNS(HTML, "span");
    bolts.className = "aether-bolts";
    bolts.append(document.createElementNS(HTML, "span"));
    tab.querySelector(".tab-icon-stack")?.append(bolts);
  };
  const settle = tab => {
    const bolts = tab.querySelector(".aether-bolts");
    if (!bolts) return;
    if (!tab.hasAttribute("bursting")) return bolts.remove();
    bolts.setAttribute("going", "");
    setTimeout(() => tab.hasAttribute("busy") ? bolts.removeAttribute("going") : bolts.remove(), 140);
  };

  gBrowser.tabContainer.addEventListener("TabAttrModified", ({ target: tab, detail }) => {
    if (!detail.changed.includes("busy")) return;
    if (tab.hasAttribute("busy")) {
      if (playing?.tab === tab) stop();
      strike(tab);
      if (tab.selected && !calm.matches) prepare(tab);
      return;
    }
    if (tab.selected && tab.hasAttribute("bursting")) play(tab);
    else if (!playing && tab.contains(nova?.canvas)) nova.canvas.remove();
    settle(tab);
  });
  gBrowser.tabContainer.addEventListener("TabClose", ({ target }) => target === playing?.tab && stop());
}
