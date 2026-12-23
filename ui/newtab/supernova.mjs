// Supernova (aether.wallpaper "supernova"): on the New Tab page, a glass star over folds of light.
// Charge runs along the folds to the star, lightning strikes from it, lighting the glass where it
// lands, and it bursts: a wave crosses the page, lighting the coloured stars it passes. Then it's dim,
// and charges again: 16 seconds in all. It's in the colour theme's colour. A click on the bare page
// draws a bolt to it.
//
// It's drawn, not played: by the graphics card, some 30 times a second, and only while the page is
// seen and its window is the one in use. Out of sight, its time stands still, and it goes on from
// there, on whichever New Tab page is next. Under it is a picture of it (wallpapers/supernova-*.jpg,
// one for each theme, drawn by this too: branding-src/supernova.py), the wallpaper of the rest of the
// window: that's there until it's ready, on a computer that can't draw it, on battery saver, and with
// reduced motion.
//
// In four passes, so it's light: the folds, at under half the size (they're soft); the way each bolt
// goes, worked out once a frame; the bolts, drawn only near them; and the picture, from those.

const { Subprocess } = ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");

const FRAME = 1000 / 30;
const SHARPNESS = 1.25; // pixels to each of the page's, at most
const CYCLE = 16; // seconds from one burst to the next
export const START = 12.6; // the moment in the pictures of it, where it starts
const GLIDING = 0.9; // and while the star's on its way somewhere, when it's drawn twice as often
const KEPT = 20000; // ms a page out of sight keeps its drawing ready
const ASK = 15000; // ms between looks at whether battery saver is on, while the page is seen

// Each theme's silk in shadow, in light, its sheen, and its lightning.
const COLOURS = {
  nebula: [[0.05, 0.03, 0.32], [0.38, 0.26, 0.96], [0.78, 0.74, 1], [0.72, 0.8, 1]],
  ocean: [[0.01, 0.07, 0.34], [0.04, 0.42, 0.95], [0.55, 0.93, 1], [0.62, 0.86, 1]],
  aurora: [[0.01, 0.14, 0.12], [0.04, 0.68, 0.42], [0.66, 1, 0.8], [0.7, 1, 0.92]],
  sunset: [[0.22, 0.05, 0.03], [0.9, 0.34, 0.1], [1, 0.8, 0.45], [1, 0.86, 0.7]],
  rose: [[0.2, 0.03, 0.12], [0.78, 0.26, 0.38], [1, 0.74, 0.66], [1, 0.8, 0.88]],
  graphite: [[0.05, 0.06, 0.09], [0.36, 0.42, 0.52], [0.88, 0.93, 1], [0.8, 0.88, 1]],
};

const COMMON = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time; uniform vec4 click; // where (as place()), when, its seed
uniform vec3 star; uniform vec3 pace; uniform float close; // where the star is, and its size; where in its 16 seconds it is, how far the charge has run,
// its beat; whether its lightning stays on it
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
}
float line(float x) { float i = floor(x); return mix(h1(i), h1(i + 1.), fract(x)) - .5; }
float upAt(float s) { return smoothstep(1., 9.6, s); }
float asp() { return size.x / size.y; }
vec2 place(vec2 uv) { return vec2((uv.x * 2. - 1.) * asp(), uv.y * 2. - 1.); }
float starR() { return star.z; }
vec2 starAt() { return star.xy; }
`;

// Bolts 0 to 5 are the star's own, 6 the click's; threads 7 to 20 are their twigs, two each.
const BOLTS = `
struct Bolt { vec2 a, b; float id, on, hold; };
Bolt boltAt(float k) {
  float s = pace.x, r = starR(); vec2 C = starAt();
  if (k > 5.5) {
    if (close > .5) return Bolt(C, C + .1, 0., 0., 0.);
    float f = (time - click.z) / 1.2;
    if (f < 0. || f > 1.) return Bolt(C, C + .1, 0., 0., 0.);
    vec2 to = click.xy - C; float ang = floor(atan(to.y, to.x) / 1.5708 + .5) * 1.5708, on = smoothstep(0., .05, f);
    return Bolt(C + vec2(cos(ang), sin(ang)) * r * .97, click.xy, click.w, on * pow(1. - f, 1.4) * 1.3, on * pow(1. - f, .8) * 1.2);
  }
  if (close > .5) { // from one of its points to the next, or to the notch between them, two or so at a time
    float life = 1.15 + .5 * h1(k * 9.1), c = time / life + h1(k * 4.7), f = fract(c), id = k * 11. + mod(floor(c), 97.) * 1.7;
    float strikes = step(h1(id * 2.3), .2 + .34 * upAt(s)) * smoothstep(0., .06, f) * smoothstep(2.6, 5.2, s) * (1. - smoothstep(10.2, 10.6, s));
    float a0 = floor(h1(id * 1.9) * 4.) * 1.5708, way = h1(id * 5.1) > .5 ? 1. : -1.; bool point = h1(id * 3.7) < .62;
    float a1 = a0 + way * (point ? 1.5708 : .7854);
    return Bolt(C + vec2(cos(a0), sin(a0)) * r * .97, C + vec2(cos(a1), sin(a1)) * r * (point ? .96 : .44), id, strikes * pow(1. - f, 1.3), strikes * pow(1. - f, .7));
  }
  float life = 1.7 + .6 * h1(k * 9.1), c = time / life + h1(k * 4.7), f = fract(c), id = k * 11. + mod(floor(c), 97.) * 1.7;
  float buzz = smoothstep(3.6, 6.2, s) * (1. - smoothstep(10.3, 11., s));
  float strikes = step(h1(id * 2.3), .35 + .6 * upAt(s)) * smoothstep(0., .07, f) * buzz;
  float g = h1(id * 1.9), far = h1(id * 3.7); bool tip = k < 3.5;
  float ang = k * 1.5708 + (tip ? 0. : .785), drift = tip ? 0. : r * .05;
  vec2 a = C + vec2(cos(ang), sin(ang)) * r * (tip ? .97 : .4) + vec2(sin(time * 1.3 + id), cos(time * 1.1 + id * 2.)) * drift;
  float away = tip ? ang + (g - .5) * 2.2 : ang + (g - .5) * 1.2 + (k > 4.5 ? 1.6 : 2.6), reach = tip ? .55 + .75 * far : .8 + 1.1 * far;
  return Bolt(a, (tip ? a : C) + vec2(cos(away), sin(away)) * reach, id, strikes * pow(1. - f, 1.5), strikes * pow(1. - f, .8));
}
struct Thread { vec2 a, b; float seed, rough, twig, on; };
Thread threadAt(float n) {
  bool twig = n > 6.5; float k = twig ? floor((n - 7.) / 2.) : n, j = twig ? mod(n - 7., 2.) : 0.;
  Bolt bolt = boltAt(k);
  if (!twig) return Thread(bolt.a, bolt.b, bolt.id, .21, 0., bolt.on);
  vec2 ab = bolt.b - bolt.a; float v = bolt.id + j * 3.1 + 1.;
  float side = (h1(v * 3.3) > .5 ? 1. : -1.) * (.13 + .2 * h1(v * 5.)), along = .24 + .12 * h1(v);
  vec2 from = bolt.a + ab * (.28 + .34 * j);
  return Thread(from, from + ab * along + vec2(-ab.y, ab.x) * side, v, .26, 1., bolt.on);
}
`;

const WHOLE = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// The silk's soft light, its sheen, and the charge running along its folds to the star.
const SILK = COMMON + `
uniform vec2 res; out vec4 color;
vec2 turned(vec2 p) { return vec2(p.x * .87758 - p.y * .47943, p.y * .87758 + p.x * .47943); }
float cloth(vec2 at) {
  vec2 q = turned(at); float s = time * .12, x = q.x;
  float y = q.y + .3 * sin(x * 1.25 + s) + .12 * sin(x * 2.7 - s * 1.3 + 1.) + .16 * (noise(q * 1.3 + s * .4) - .5);
  float w = .35 * sin(x * .9 + s * .7) + .5 * noise(vec2(x * .8 - s * .3, y * 1.1)), a = y * 2.3 + w;
  return .5 * sin(a * 2.6) + .24 * sin(a * 5.3 + x * 1.1 + 1.7) + .1 * sin(a * 10.7 - x * 1.9 + w * 3.) + .035 * sin(a * 23. + x * 2.);
}
void main() {
  vec2 p = place(gl_FragCoord.xy / res), c = (p - vec2(asp() - 1.5, 0.)) * 1.02; float e = .006, h = cloth(c);
  vec3 n = normalize(vec3(-vec2(cloth(c + vec2(e, 0)) - h, cloth(c + vec2(0, e)) - h) / e * .3, 1.));
  vec3 l = normalize(vec3(-.45, .75, .62)), l2 = normalize(vec3(.8, -.25, .5));
  float sheen = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 22.) + .55 * pow(max(dot(n, normalize(l2 + vec3(0, 0, 1))), 0.), 30.);
  float s = pace.x, up = upAt(s), R = length(p - starAt()), run = pace.y, stream = 0.;
  vec2 q = turned(c); float t = time * .12;
  float fold = (q.y + .3 * sin(q.x * 1.25 + t) + .12 * sin(q.x * 2.7 - t * 1.3 + 1.)) * 2.3 + .35 * sin(q.x * .9 + t * .7);
  for (float i = 0.; i < 2.; i++) {
    float lane = fold * (1.6 + i * .9) + i * 5.3, own = h1(floor(lane) + i * 31.), w = abs(fract(lane) - .5) * 2.;
    float x = fract(R * (.34 + .1 * i) + run * (.8 + .4 * own) + own) - .1 * w * w;
    stream += smoothstep(1., .1, w) * exp(-max(x, 0.) * 7.) * smoothstep(0., .11, x) * 1.35 * step(own, .3 + .6 * up);
  }
  stream *= smoothstep(1.2, 3.2, s) * (1. - smoothstep(9.7, 10.3, s)) * (.45 + .8 * up);
  color = vec4(max(dot(n, l), 0.) * (.45 + .55 * smoothstep(-.9, .7, h)), sheen, stream, 1.);
}`;

// Each thread's way, a row each: how far it strays along it, and how steeply.
const PATHS = COMMON + BOLTS + `
out vec4 color;
void main() {
  Thread way = threadAt(floor(gl_FragCoord.y)); float L = max(length(way.b - way.a), .05), x = floor(gl_FragCoord.x) / 255.;
  float X = x * L * 2.2 + way.seed * 17., ends = smoothstep(0., .12, x) * smoothstep(1., .86, x) * .85 + .6 * x * (1. - x);
  float o = 0., o2 = 0., A = way.rough * L, f = 1.5;
  for (float i = 0.; i < 5.; i++) {
    float s = way.seed * 7.3 + i * 13.7 + time * 1.6 * (.25 + .12 * i);
    o += A * line(X * f + s); o2 += A * line((X + .012) * f + s); A *= .47; f *= 2.05;
  }
  color = vec4(o * ends, (o2 - o) / .012 * 2.2 * ends, 0., 1.);
}`;

// The bolts' light, drawn only near them: the threads (0 to 20) with their glow, then where each
// lands on the glass (21 to 27), and on the silk, a click's (28): a hot spot, threads creeping out
// from it, and light sinking in.
const NEAR = COMMON + BOLTS + `
out vec4 a; flat out vec3 b;
const float GLOW = .1;
void main() {
  float n = float(gl_InstanceID); vec2 v = vec2(gl_VertexID & 1, gl_VertexID >> 1), at; bool shown;
  if (n < 20.5) {
    Thread way = threadAt(n); vec2 ab = way.b - way.a; float L = max(length(ab), .05);
    vec2 q = vec2(mix(-GLOW, L + GLOW, v.x), (v.y * 2. - 1.) * (way.rough * L * .95 + GLOW));
    at = way.a + (ab * q.x + vec2(-ab.y, ab.x) * q.y) / L;
    a = vec4(q, L, way.on * (way.twig > .5 ? .62 : 1.)); b = vec3(n, way.twig > .5 ? .0036 : .0068, 0.); shown = way.on > .004;
  } else {
    Bolt bolt = boltAt(min(n - 21., 6.)); vec2 q = (v * 2. - 1.) * .62;
    at = (n > 27.5 ? bolt.b : bolt.a) + q * starR();
    a = vec4(q, bolt.id, bolt.hold); b = vec3(n, 0., 0.); shown = bolt.hold > .004;
  }
  gl_Position = shown ? vec4(at.x / asp(), at.y, 0., 1.) : vec4(2., 2., 2., 1.);
}`;
const LIGHT = COMMON + `
uniform sampler2D paths; in vec4 a; flat in vec3 b; out vec4 color;
const float GLOW = .1;
void main() {
  if (b.x < 20.5) {
    float L = a.z, x = clamp(a.x / L, 0., 1.); vec2 path = texture(paths, vec2((x * 255. + .5) / 256., (b.x + .5) / 21.)).xy;
    float across = abs(a.y - path.x) / sqrt(1. + path.y * path.y), past = max(max(-a.x, a.x - L), 0.), d = length(vec2(across, past));
    float w = b.y * (1. - .65 * x), edge = max(1. - d / GLOW, 0.), core = smoothstep(w * 1.25, w * .25, d);
    float mist = w / (d + w) * .42 + w * w * 5. / (d * d + w * w * 14.) * .35;
    color = vec4((core * 1.25 + mist * mist * 1.5) * edge, w * 2.6 / (d * d * 22. + .045) * edge * edge, 0., 0.) * a.w;
  } else {
    float d = max(length(a.xy), .001), creep = noise(a.xy / d * 2.6 + vec2(a.z * 3. + d * 5. - time * 1.7, a.z)), threads = pow(1. - abs(2. * creep - 1.), 7.);
    float hot = exp(-d * d * 420.) * 2.2 + exp(-d * d * 70.) * .35 + threads * exp(-d * 6.) * smoothstep(0., .05, d) * 1.5;
    color = vec4(0., 0., hot, exp(-d * 7.5)) * a.w * smoothstep(.62, .4, d) * (.88 + .12 * sin(time * 9. + a.z));
  }
}`;

const VIEW = COMMON + `
uniform vec2 res; uniform sampler2D silk, bolts; uniform vec3 look[4]; out vec4 color;
// The star: how far in from its outer edge, from the groove between its petals, from its hole.
vec3 petals(vec2 p) {
  p = abs(p); if (p.x > p.y) p = p.yx;
  return vec3((1. - p.y) * .44984 - p.x * .8931, p.x, (pow(p.x + .0015, .6) + pow(p.y + .0015, .6) - .36) * .34);
}
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float glass(vec2 p) {
  vec3 d = petals(p); float c = 1. - clamp(smin(smin(d.x - .045, d.y - .004, .03), d.z - .02, .03) / .17, 0., 1.), o = min(d.x, min(d.y + .02, d.z));
  return .21 * sqrt(max(1. - c * c, 0.)) + .045 * smoothstep(0., .016, o) * (1. - smoothstep(.026, .05, d.x)) + .02 * smoothstep(0., .02, o);
}
float studio(vec3 r) {
  float a = r.y + .25 * r.x, b = r.y * .35 - r.x * .8;
  return smoothstep(.25, .6, a) * smoothstep(1., .72, a) * .9 + smoothstep(.55, .62, b) * smoothstep(.8, .7, b) * 1.3 + smoothstep(.5, .85, r.x * .7 - r.y * .6) * .55 + .08;
}
vec3 starColour(float i) {
  return i < 1. ? vec3(.55, .42, 1.) : i < 2. ? vec3(.2, .65, 1.) : i < 3. ? vec3(.2, .92, .6) : i < 4. ? vec3(1., .55, .18) : i < 5. ? vec3(1., .42, .58) : vec3(.8, .85, 1.);
}
void main() {
  vec2 uv = gl_FragCoord.xy / res, p = place(uv), C = starAt(), q = p - C; float r = starR(), R = length(q);
  float s = pace.x, up = upAt(s), off = smoothstep(10.6, 14.2, s), charge = up * (1. - off);
  float since = max(s - 10.2, 0.), burst = step(.001, since), boom = exp(-since * 1.15) * smoothstep(0., .28, since), ring = since * 1.25;
  vec3 deep = look[0], mid = look[1], hot = look[2], spark = look[3];
  vec4 S = texture(silk, uv), z = texture(bolts, uv);

  // The silk: it charges from its far ends, and goes dark a moment before the burst.
  float hush = 1. - .72 * smoothstep(9.3, 10.05, s) * (1. - smoothstep(10.1, 10.35, s));
  float climb = smoothstep(-.1, .75, up * 2.7 - 1.9 + R) * (1. - off), pulse = .7 + .3 * sin(R * 3.2 + pace.z);
  float lit = climb * pulse * (.16 + .95 * up * up) * hush + boom * 1.5;
  vec3 tone = mix(deep, mid, smoothstep(.12, .75, S.x)), rich = mix(tone, hot, smoothstep(.25, 1., S.y));
  vec3 col = deep * .05 + tone * S.x * .13 + mix(mid, vec3(1), .25) * S.y * .075;
  col += rich * (S.x * .36 + S.y * 1.05) * lit;
  col += mix(hot, vec3(1), .2) * S.y * boom * exp(-R * .7) * 1.2;
  col += spark * (S.x * .5 + S.y * 1.6) * (min(z.y, 1.4) + z.w * .8) * .42;
  col += (mix(mid, hot, .55) * S.x * .55 + mix(hot, vec3(1), .45) * S.y * 2.6) * S.z * hush;

  // The coloured stars, lit by the wave as it passes.
  for (float i = 0.; i < 2.; i++) {
    float g = 3.1 + 2.2 * i; vec2 u = p * g + i * 17.3 + vec2(mod(time * .012, 512.), 0.), id = floor(u); float kind = h2(id + 3.1);
    if (kind > .52) continue;
    vec2 f = fract(u) - .5 - (vec2(h2(id), h2(id + 9.7)) - .5) * .62, e = abs(f); float far = length(p - f / g - C), d = length(f), wide = max(e.x, e.y);
    float hit = step(far, ring) * burst * exp(-max(ring - far, 0.) * 1.7) * (1. - smoothstep(4.4, 5.6, since));
    float bright = ((.35 + .3 * sin(time * (.5 + kind) + kind * 40.)) * (.35 + .5 * charge) + hit * 2.6) * (.45 + h2(id + 5.5));
    float glint = .0011 / (d * d + .0009) + .012 * exp(-d * 9.) / (min(e.x, e.y) + .012) * exp(-wide * (16. - 7. * min(hit, 1.)));
    col += (starColour(floor(h2(id + 7.7) * 6.)) * glint * .75 + min(glint * glint * .12, 1.)) * bright * smoothstep(.5, .3, wide);
  }

  // The burst: a bloom, its rays, and the wave.
  float angle = atan(q.y, q.x), rays = .55 + .9 * noise(vec2(angle * 5. + 2., time * .25)) * noise(vec2(angle * 13., 3.));
  col += mix(hot, vec3(1), .35) * boom * (.042 / (R * R + .05) + exp(-R * 1.5) * .55 * rays);
  col += mix(mid, hot, .5) * charge * hush * .075 * (.6 + .4 * pulse) / (R * R + .16);
  float d0 = R - ring;
  col += (vec3(1, .92, .85) * exp(-d0 * d0 * 900.) * .5 + hot * exp(-(d0 + .05) * (d0 + .05) * 260.) * .32 + mid * exp(-(d0 + .1) * (d0 + .1) * 260.) * .32) * exp(-since * .75) * burst;

  // The glass star.
  float inside = 0., halo = 0.;
  if (R < r * 1.7) {
    vec2 v = q / r; vec3 pd = petals(v); float cover = min(pd.x, pd.z), aa = 3. / res.y / r;
    inside = smoothstep(-aa, aa, cover); halo = exp(-max(-cover, 0.) * 9.) * (1. - inside) * smoothstep(1.7, 1.2, R / r);
    if (inside > 0.) {
      float e = .004, h = glass(v);
      vec3 n = normalize(vec3(-vec2(glass(v + vec2(e, 0)) - glass(v - vec2(e, 0)), glass(v + vec2(0, e)) - glass(v - vec2(0, e))) / (2. * e) * 1.15, 1.));
      vec3 back = reflect(vec3(0, 0, -1), n); float edge = .05 + .95 * pow(1. - n.z, 3.);
      vec2 bend = p - n.xy * .2; vec4 B = texture(silk, vec2((bend.x / asp() + 1.) * .5, (bend.y + 1.) * .5)); // what's behind, bent
      float Bl = climb * pulse + boom, thick = clamp(h / .21, 0., 1.), rough = noise(v * 3.2 + n.xy * 2. + time * .08);
      float swirl = smoothstep(.2, .85, .6 * rough + .4 * noise(v * 7. + vec2(rough * 4., -time * .1) + n.yx * 1.5));
      vec3 body = (deep * .12 + mix(deep, mid, B.x) * (.16 + .5 * Bl) * B.x + hot * B.y * (.1 + .7 * Bl)) * mix(vec3(1), mix(mid, hot, .35), .72) * 1.25;
      body += mix(mid, hot, swirl) * (.05 + .05 * swirl) * thick;
      // The charge fills it from its heart to its tips.
      float far = length(v), fill = smoothstep(.22, -.12, far - up * 1.25) * (1. - off), front = (far - up * 1.25) * 8.;
      float brim = exp(-front * front) * up * (1. - smoothstep(8.6, 9.8, s)), rim = 1. - smoothstep(0., .05, pd.x), groove = exp(-max(pd.y, 0.) * 70.) * step(0., pd.z);
      body += mix(mid, hot, clamp(1.1 - far + .35 * swirl, 0., 1.)) * fill * (.55 + .45 * thick) * (.16 + .16 * pulse + .85 * swirl * swirl * thick);
      body += mix(hot, vec3(1), .4) * brim * .55 * thick + vec3(1, .95, .9) * boom * (.55 + .5 * thick);
      body += mix(vec3(1), hot, .25) * studio(back) * (.07 + edge * .8) * (.5 + .6 * charge + boom) + pow(max(dot(back, normalize(vec3(-.4, .72, .56))), 0.), 60.) * (.55 + .6 * charge);
      body = body * (1. - .55 * groove * (1. - .7 * fill)) + mix(hot, vec3(1), .5) * rim * (.1 + .75 * fill * pulse + boom);
      // The lightning on it.
      body += spark * min(z.y, 1.2) * (edge * .6 + .05) + mix(spark, hot, .55) * z.w * (.25 + .5 * thick + .8 * rim + 1.1 * swirl * thick) + mix(spark, vec3(1), .6) * z.z * 1.15;
      col = mix(col, body, inside);
    }
  }
  col += mix(mid, hot, .6) * halo * (charge * .34 * pulse + boom * .7);
  col += spark * ((z.z * .3 + z.w * .1) * (1. - inside) + min(z.x, 1.2) * .9) + mix(hot, spark, .5) * min(z.y, 1.2) * .1 + smoothstep(.55, 1.3, z.x) * 1.5;

  // Quieter at the edges, and behind the shortcuts.
  float side = uv.x * 2. - 1.;
  col *= (1. - .17 * (side * side + p.y * p.y)) * mix(.68, 1., smoothstep(.25, .6, abs(side)));
  col = col * (1. + col * .12) / (1. + col * .62);
  color = vec4(pow(max(col, 0.), vec3(.92)) + (h2(gl_FragCoord.xy + fract(time) * 61.) - .5) / 255., 1.);
}`;

const PASSES = { silk: [WHOLE, SILK], paths: [WHOLE, PATHS], bolts: [NEAR, LIGHT], view: [WHOLE, VIEW] };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// The drawing itself: draw(seconds, theme, click) once it's ready, or null where it can't be.
// How the wallpaper's goes, by itself: the star in the top right corner, clear of the shortcuts, however
// wide the page, going through its 16 seconds.
function byItself(time, asp) {
  const s = time % CYCLE, r = Math.min(0.32, asp * 0.27);
  return { star: [asp - r - 0.1, 0.6, r], pace: [s, 0.15 * s + 0.034 * s * s, 1.1 * s + 0.42 * s * s] };
}

export async function drawing(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
  // (Made ready off to the side, where the driver can: asking whether it's done would hold the window up.)
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const made = Object.entries(PASSES).map(([name, sources]) => {
    const program = gl.createProgram();
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    return [name, program];
  });
  const pass = {};
  for (const [name, program] of made) {
    while (aside && !gl.isContextLost() && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) await pause(20);
    if (gl.isContextLost()) return null;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Astrelle: Supernova", name, gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)));
      return null;
    }
    const at = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const uniform = gl.getActiveUniform(program, i).name;
      at[uniform.replace("[0]", "")] = gl.getUniformLocation(program, uniform);
    }
    pass[name] = { program, at };
  }
  gl.bindVertexArray(gl.createVertexArray());

  const target = () => ({ texture: gl.createTexture(), frame: gl.createFramebuffer(), w: 0, h: 0 });
  const targets = { silk: target(), paths: target(), bolts: target() };
  const sized = (to, w, h) => {
    if (to.w === w && to.h === h) return;
    Object.assign(to, { w, h });
    gl.bindTexture(gl.TEXTURE_2D, to.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to.texture, 0);
  };
  return (time, theme, click, way) => {
    const { width: w, height: h } = canvas, W = canvas.clientWidth || w, H = canvas.clientHeight || h;
    const { star, pace, close } = way ?? byItself(time, W / H);
    sized(targets.silk, Math.ceil(W * 0.45), Math.ceil(H * 0.45));
    sized(targets.paths, 256, 21);
    sized(targets.bolts, Math.ceil(W * 0.8), Math.ceil(H * 0.8));
    const begin = (name, to) => {
      const { program, at } = pass[name];
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
      gl.viewport(0, 0, to?.w ?? w, to?.h ?? h);
      gl.uniform2f(at.size, W, H);
      gl.uniform1f(at.time, time);
      if (at.star) gl.uniform3f(at.star, ...star);
      if (at.close) gl.uniform1f(at.close, close ? 1 : 0);
      if (at.pace) gl.uniform3f(at.pace, ...pace);
      if (at.click) gl.uniform4f(at.click, ...click);
      if (at.res) gl.uniform2f(at.res, to?.w ?? w, to?.h ?? h);
      return at;
    };
    const reads = (where, from, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.uniform1i(where, unit);
    };
    begin("silk", targets.silk);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    begin("paths", targets.paths);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    reads(begin("bolts", targets.bolts).paths, targets.paths, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 29);
    gl.disable(gl.BLEND);
    const at = begin("view", null);
    reads(at.silk, targets.silk, 0);
    reads(at.bolts, targets.bolts, 1);
    gl.uniform3fv(at.look, (COLOURS[theme] ?? COLOURS.nebula).flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Whether battery saver is on, asked of the desktop's power profiles (as GNOME's own switch sets them),
// which takes a few ms; no where there are none.
async function batterySaver() {
  try {
    const name = "org.freedesktop.UPower.PowerProfiles";
    const proc = await Subprocess.call({ command: await Subprocess.pathSearch("gdbus"), stderr: "pipe", arguments: ["call", "--system", "--timeout", "2",
      "--dest", name, "--object-path", "/org/freedesktop/UPower/PowerProfiles", "--method", "org.freedesktop.DBus.Properties.Get", name, "ActiveProfile"] });
    const said = await proc.stdout.readString();
    await proc.wait();
    return said.includes("power-saver");
  } catch {
    return false;
  }
}

// A window's own time for it, which passes only while a page plays it, and its last frame, for the
// next page to start with (or the same one, when its drawing has been let go).
const shared = win => win.aetherSupernova ??= { time: START, since: 0, players: new Set(), frame: null, theme: null, grab: null };

// On the page, while wanted: show(true or false). `theme` says the colour theme. `directed`, for a page
// that leads it itself (the welcome: welcome/welcome.mjs), is asked at each drawing for { star, pace }
// (as byItself), `close` for its lightning to stay on the star, and `moving` while the star's on its way somewhere, to be drawn more often. That
// page's has its own time, and no frame of it goes to the New Tab pages.
export function supernova(windowAround, theme, directed) {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const all = directed ? { time: START, since: 0, players: new Set(), frame: null, theme: null, grab: null } : shared(windowAround), me = {};
  let wanted = false, canvas = null, draw = null, making = false, timer = 0, frame = 0, dropping = 0, saving = 0, click = [0, 0, -99, 0];
  let saver = false, asking = 0, still = null;
  const clock = () => all.time + (all.players.size ? (performance.timeOrigin + performance.now()) / 1000 - all.since : 0);
  const plays = on => {
    if (all.players.has(me) === on) return;
    all.time = clock();
    all.since = (performance.timeOrigin + performance.now()) / 1000;
    all.players[on ? "add" : "delete"](me);
  };
  // (Whether the window's the one in use, as it says itself: as it comes forward, it says so before its
  // document has the focus, so asking the document then would get a no.)
  let front = Services.focus.activeWindow === windowAround;
  const seen = () => wanted && !calm.matches && !document.hidden && front;
  const playing = () => seen() && !saver;
  const fit = way => {
    const k = Math.min(devicePixelRatio, way?.moving ? GLIDING : SHARPNESS), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    return w && h;
  };
  // The frame it's at, kept for the next page.
  const grab = () => {
    if (!draw || !fit()) return;
    draw(clock(), theme(), click, directed?.());
    all.frame ??= windowAround.document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    Object.assign(all.frame, { width: canvas.width, height: canvas.height });
    all.frame.getContext("2d").drawImage(canvas, 0, 0);
    all.theme = theme();
  };
  // That frame, under the drawing until it's there. If it's of another theme or size, the picture is
  // there instead, and it all starts from that.
  const hold = () => {
    if (!wanted || calm.matches || saver) return letGo();
    all.grab?.();
    const k = Math.min(devicePixelRatio, SHARPNESS), { innerWidth: w, innerHeight: h } = window;
    const fits = all.frame && all.theme === theme() && Math.abs(all.frame.width - w * k) < 3 && Math.abs(all.frame.height - h * k) < 3;
    if (!fits) {
      if (!all.players.size && seen()) all.time = START;
      return letGo();
    }
    if (!still) {
      still = document.createElement("canvas");
      still.id = "supernova-still";
      still.setAttribute("aria-hidden", "true");
      document.body.prepend(still);
    }
    Object.assign(still, { width: all.frame.width, height: all.frame.height });
    still.getContext("2d").drawImage(all.frame, 0, 0);
    root.setAttribute("aether-supernova", "");
  };
  const letGo = () => {
    still?.remove();
    still = null;
    if (!draw) root.removeAttribute("aether-supernova");
  };
  const rest = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = frame = 0;
    plays(false);
  };
  const next = () => {
    frame = 0;
    if (!playing() || !draw) return;
    plays(true);
    all.grab = grab;
    const began = performance.now();
    const way = directed?.();
    if (fit(way)) draw(clock(), theme(), click, way);
    canvas.setAttribute("shown", "");
    // (Frames asked for only as it needs them: the window draws nothing in between.)
    timer = setTimeout(() => {
      timer = 0;
      frame = requestAnimationFrame(next);
    }, Math.max(0, (way?.moving ? FRAME / 2 : FRAME) - 5 - (performance.now() - began)));
  };
  const drop = () => {
    rest();
    clearTimeout(saving);
    if (all.grab === grab) all.grab = null;
    canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas?.remove();
    canvas = draw = null;
    if (!still) root.removeAttribute("aether-supernova");
  };
  // Battery saver is looked at when the page is come back to, and now and then while it's seen.
  const askSaver = async () => {
    clearTimeout(asking);
    if (!seen()) return;
    const before = saver;
    saver = await batterySaver();
    clearTimeout(asking);
    asking = setTimeout(askSaver, ASK);
    if (saver !== before) update();
  };
  const back = () => {
    update();
    askSaver();
  };
  const update = async () => {
    clearTimeout(dropping);
    clearTimeout(saving);
    if (!wanted || calm.matches) {
      drop();
      return letGo();
    }
    if (!playing()) {
      rest();
      if (saver) { // back to the picture
        letGo();
        canvas?.removeAttribute("shown");
        dropping = setTimeout(drop, 1000);
      } else if (document.hidden && draw) {
        saving = setTimeout(() => all.players.size || grab(), 300); // (once the other tab is there)
        dropping = setTimeout(() => { // (a browser keeps only so many)
          drop();
          hold();
        }, KEPT);
      }
      return;
    }
    if (draw) {
      if (!timer && !frame) next();
      return;
    }
    hold();
    if (making) return;
    making = true;
    await pause(350); // the tab's opening first
    await askSaver();
    if (!playing()) return void (making = false);
    const mine = document.createElement("canvas");
    mine.id = "supernova";
    mine.setAttribute("aria-hidden", "true");
    if (still) still.after(mine);
    else document.body.prepend(mine);
    canvas = mine;
    mine.addEventListener("webglcontextlost", () => canvas === mine && drop());
    const ready = playing() && await drawing(mine);
    making = false;
    if (canvas !== mine || !wanted) return void (canvas === mine ? drop() : mine.remove());
    if (!ready) {
      drop();
      return;
    }
    draw = ready;
    root.setAttribute("aether-supernova", "");
    update();
  };
  const strike = event => {
    if (!draw || event.button || event.target.closest?.("a, button, .tile, .glass")) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    click = [(event.clientX / w * 2 - 1) * w / h, 1 - event.clientY / h * 2, clock(), Math.random() * 90];
  };
  document.addEventListener("pointerdown", strike);
  document.addEventListener("visibilitychange", back);
  calm.addEventListener("change", back);
  const forward = () => {
    front = true;
    back();
  };
  const behind = () => {
    front = false;
    update();
  };
  windowAround.addEventListener("activate", forward);
  windowAround.addEventListener("deactivate", behind);
  return {
    // Asked again when the theme changes: out of sight, it takes the new colour at once.
    show(on) {
      wanted = on;
      if (on && !calm.matches && !saver && !playing()) {
        if (draw) grab();
        else hold();
      }
      update();
    },
    end() {
      windowAround.removeEventListener("activate", forward);
      windowAround.removeEventListener("deactivate", behind);
      clearTimeout(dropping);
      clearTimeout(asking);
      if (!document.hidden && draw && all.players.size < 2) grab();
      wanted = false;
      drop();
    },
  };
}
