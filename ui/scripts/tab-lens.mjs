// The sliding tab highlight: when you switch tabs, the selected tab's glass slides over from the
// tab you left: its front edge reaches for the new one, its back edge follows, and it gathers itself
// there, like a drop of liquid (drawDrop, below: pieces of it that only slide, never drawn at
// another size); or, between places of different sizes or if so chosen, in one piece on a soft
// spring, swelling a little on the way (glidePlan). It's one thing that moves, with a place and a speed at every moment: switching
// again on its way, it sets off from where it is at the speed it has, bending toward the new tab
// (it used to jump back to where its last trip had begun, the place Firefox still had for it). It
// glides beneath the names of the tabs in between, and over the list when the list scrolls to show
// the tab. Switched off with the aether.tabLens pref (in Astrelle Settings), and still when the
// computer asks for reduced motion.

import { startWhenDrawn } from "./motion.mjs";

const PREF = "aether.tabLens";
// How it moves (Astrelle Settings): "slide", over in one piece; "flow", as a drop
// (dropPlan), unless another is chosen; or "ripple", as a drop too, the tabs reacting as it passes
// under them (react).
const MOTION = "aether.tabLens.motion";
export const highlightMotion = () => {
  const chosen = Services.prefs.getStringPref(MOTION, "flow");
  return ["slide", "ripple"].includes(chosen) ? chosen : "flow";
};
// A soft spring: glides in, overshoots a little and settles (damping 0.82), what's left of its
// overshoot fading out over its last quarter, so it lands without a snap back. (Cut off at its end,
// it was still a hundredth past its place, and jumped back in the last frame: 4 px on a long trip,
// the highlight shaking as it settled.)
const SPRING_AT = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40, damping = 0.82, stiffness = 6.1, wobble = stiffness * Math.sqrt(1 - damping ** 2);
  const x = 1 - Math.exp(-damping * stiffness * t) * (Math.cos(wobble * t) + (damping * stiffness / wobble) * Math.sin(wobble * t));
  const u = Math.max(0, (t - 0.75) / 0.25), keep = 1 - u * u * (3 - 2 * u);
  return +(1 + (x - 1) * keep).toFixed(4);
});
export const SPRING = `linear(${SPRING_AT.join(", ")})`;
// How far along the spring is (0 to 1) at p of its way, as SPRING has it.
const springAt = p => {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const i = Math.floor(p * 40), f = p * 40 - i;
  return SPRING_AT[i] + (SPRING_AT[i + 1] - SPRING_AT[i]) * f;
};
export const SWELL = "cubic-bezier(0.45, 0, 0.55, 1)";

// How long a glide takes: longer trips a little longer.
export const glideTime = distance => Math.min(380 + distance * 0.35, 620);

// A spring's way from x0, moving at v0 (px a ms), to x1, settled (within 2%) after `settle` ms:
// lively (it overshoots a little) the less damped (damping below 1). Its place and speed at t ms.
export const spring = (x0, v0, x1, damping, settle) => {
  const w = 4 / (damping * settle), wd = w * Math.sqrt(1 - damping * damping), k = damping * w;
  const a = x0 - x1, b = (v0 + k * a) / wd;
  return t => {
    if (t <= 0) return [x0, v0];
    const e = Math.exp(-k * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
    return [x1 + e * (a * c + b * s), e * ((b * wd - k * a) * c - (a * wd + k * b) * s)];
  };
};

const FRAME = 1000 / 120; // a frame of a 120 Hz screen, ms

// SWELL's curve, cubic-bezier(0.45, 0, 0.55, 1): how far along (0 to 1) at p of the way.
const swellAt = p => {
  const curve = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (curve(0.45, 0.55, mid) < p) lo = mid;
    else hi = mid;
  }
  return curve(0, 1, (lo + hi) / 2);
};

// The glass's box at each moment of a trip from `from` (its edges moving at `speed`) to `end`,
// over `duration` ms: it slides on the soft spring (SPRING's, damping 0.82), and on the way it
// swells along the way it travels, longer trips more (15% at most), thinning across, relaxed by
// nine tenths of the way; between boxes of very different sizes (a pinned tab and a row; a short
// name and a long one) the change of size is the swell, on the same spring, so both its edges move
// steadily one way. Not at all for a tab still opening, growing as it goes (the swell would grow
// with it). What's left of its way at the end fades out over its last quarter, so it lands without
// a snap. Also how far it gets between two frames at most, against its own length then (over 1, a
// frame's picture of it wouldn't touch the last one's: copies, not one thing moving).
const plan = (from, speed, end, duration, stretchSize) => {
  const settle = duration * 0.8; // (SPRING's settling, within 2%, over a glide of `duration`)
  const along = (x0, v0, x1) => spring(x0, v0, x1, 0.82, settle);
  const cx = along(from.left + from.width / 2, (speed.left + speed.right) / 2, end.left + end.width / 2);
  const cy = along(from.top + from.height / 2, (speed.top + speed.bottom) / 2, end.top + end.height / 2);
  const w = along(from.width, speed.right - speed.left, end.width), h = along(from.height, speed.bottom - speed.top, end.height);
  const dx = end.left + end.width / 2 - (from.left + from.width / 2), dy = end.top + end.height / 2 - (from.top + from.height / 2);
  const alike = Math.abs(from.width / end.width - 1) <= 0.25 && Math.abs(from.height / end.height - 1) <= 0.25;
  const stretch = stretchSize && alike ? Math.min(1 + Math.hypot(dx, dy) / 1200, 1.15) : 1;
  const down = Math.abs(dy) > Math.abs(dx);
  const swell = t => {
    const p = t / duration;
    return 1 + (stretch - 1) * (p <= 0 ? 0 : p < 0.36 ? swellAt(p / 0.36) : p < 0.9 ? 1 - swellAt((p - 0.36) / 0.54) : 0);
  };
  const fade = duration / 4;
  const at = t => {
    if (t >= duration) return { left: end.left, top: end.top, width: end.width, height: end.height };
    const k1 = swell(t), [x] = cx(t), [y] = cy(t);
    const width = w(t)[0] * (down ? 1 / Math.sqrt(k1) : k1), height = h(t)[0] * (down ? k1 : 1 / Math.sqrt(k1));
    const box = { left: x - width / 2, top: y - height / 2, width, height };
    const u = (t - (duration - fade)) / fade;
    if (u <= 0) return box;
    const k = 1 - u * u * (3 - 2 * u);
    return { left: end.left + (box.left - end.left) * k, top: end.top + (box.top - end.top) * k,
             width: end.width + (box.width - end.width) * k, height: end.height + (box.height - end.height) * k };
  };
  let apart = 0;
  for (let t = FRAME; t <= duration; t += 4) {
    const a = at(t - FRAME), b = at(t);
    const ddx = b.left + b.width / 2 - a.left - a.width / 2, ddy = b.top + b.height / 2 - a.top - a.height / 2;
    const length = Math.abs(ddy) >= Math.abs(ddx) ? Math.min(a.height, b.height) : Math.min(a.width, b.width);
    apart = Math.max(apart, Math.hypot(ddx, ddy) / length);
  }
  return { at, duration, apart };
};

// The trip from rest, as it's drawn (flow, below): a slide on SPRING and, as its own animation, the
// swell along the way it travels, longer trips more (15% at most), thinning across, relaxed by nine
// tenths of the way; between boxes of very different sizes (a pinned tab and a row; a short name
// and a long one) the change of size instead, on the same spring, so both its edges move steadily
// one way. Its box at each moment, and how far it gets between two frames (as plan's).
const glidePlan = (from, end, duration, stretchSize) => {
  const dx = from.left + from.width / 2 - (end.left + end.width / 2), dy = from.top + from.height / 2 - (end.top + end.height / 2);
  const stretch = Math.min(1 + Math.hypot(dx, dy) / 1200, 1.15);
  const [midX, midY] = Math.abs(dy) > Math.abs(dx) ? [1 / Math.sqrt(stretch), stretch] : [stretch, 1 / Math.sqrt(stretch)];
  const [sx, sy] = stretchSize ? [from.width / end.width, from.height / end.height] : [1, 1];
  const alike = Math.abs(sx - 1) <= 0.25 && Math.abs(sy - 1) <= 0.25;
  const lerp = (a, b, f) => a + (b - a) * f;
  const scale = (s0, mid, p) => (!alike ? lerp(s0, 1, springAt(p))
    : p < 0.36 ? lerp(s0, mid, swellAt(p / 0.36)) : p < 0.9 ? lerp(mid, 1, swellAt((p - 0.36) / 0.54)) : 1);
  const at = t => {
    const p = Math.min(1, Math.max(0, t / duration)), k = 1 - springAt(p);
    const width = end.width * scale(sx, midX, p), height = end.height * scale(sy, midY, p);
    const x = end.left + end.width / 2 + dx * k, y = end.top + end.height / 2 + dy * k;
    return { left: x - width / 2, top: y - height / 2, width, height };
  };
  const draw = (moving, fill) => [
    moving.animate([{ translate: `${dx}px ${dy}px`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING, fill }),
    alike
      ? moving.animate([{ scale: `${sx} ${sy}`, easing: SWELL }, { scale: `${midX} ${midY}`, offset: 0.36, easing: SWELL }, { scale: "1 1", offset: 0.9 }], { id: "aether-lens", duration, fill })
      : moving.animate([{ scale: `${sx} ${sy}`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING, fill }),
  ];
  let apart = 0;
  for (let t = FRAME; t <= duration; t += 4) {
    const a = at(t - FRAME), b = at(t);
    const ddx = b.left + b.width / 2 - a.left - a.width / 2, ddy = b.top + b.height / 2 - a.top - a.height / 2;
    const length = Math.abs(ddy) >= Math.abs(ddx) ? Math.min(a.height, b.height) : Math.min(a.width, b.width);
    apart = Math.max(apart, Math.hypot(ddx, ddy) / length);
  }
  return { at, apart, draw };
};

// Between two places as wide as one another (from tab to tab: nearly every trip), the glass goes as a
// drop does: the edge ahead reaches for the new tab, the edge behind lets go of the old one a
// moment later, so on the way it's longer, never by more than REACH, and it's gathered again as it
// lands, without going past. Its two edges are springs of their own, each with the speed it has.
const REACH = 52;
const reached = e => (e <= 0 ? 0 : REACH * Math.tanh(e / REACH));
const dropPlan = (from, speed, end, duration, down) => {
  const [side, far, size] = down ? ["top", "bottom", "height"] : ["left", "right", "width"];
  const rest = end[size], a1 = end[side], b1 = a1 + rest;
  const middle = from[side] + from[size] / 2, drift = (speed[side] + speed[far]) / 2;
  // How long the springs have it, from how long it's seen (reached, the other way round).
  const seen = Math.min(Math.max(0, from[size] - rest) / REACH, 0.97);
  const over = REACH * Math.atanh(seen), growing = (speed[far] - speed[side]) / (1 - seen * seen);
  const way = a1 + rest / 2 - middle || drift;
  const quick = duration * 0.36, slow = duration * 0.98;
  const a = spring(middle - (rest + over) / 2, drift - growing / 2, a1, 0.9, way < 0 ? quick : slow);
  const b = spring(middle + (rest + over) / 2, drift + growing / 2, b1, 0.9, way < 0 ? slow : quick);
  const edges = t => {
    if (t >= duration) return [0, 0];
    const [x] = a(t), [y] = b(t), mid = (x - a1 + y - b1) / 2, e = reached(y - x - rest);
    const u = Math.max(0, (t / duration - 0.75) / 0.25), keep = 1 - u * u * (3 - 2 * u);
    return [(mid - e / 2) * keep, (mid + e / 2) * keep];
  };
  const at = t => {
    const [x, y] = edges(t);
    return { left: end.left, top: end.top, width: end.width, height: end.height, [side]: a1 + x, [size]: rest + y - x };
  };
  let apart = 0;
  for (let t = FRAME; t <= duration; t += 4) {
    const p = edges(t - FRAME), q = edges(t);
    apart = Math.max(apart, Math.abs(q[0] + q[1] - p[0] - p[1]) / 2 / (rest + Math.min(p[1] - p[0], q[1] - q[0])));
  }
  return { at, apart, draw: (moving, fill) => drawDrop(moving, edges, rest, end[down ? "width" : "height"], duration, down, fill) };
};

// The drop, drawn: nothing of it is ever stretched, so it costs no more than a slide (stretched
// whole, it was drawn anew at every size, and missed frames) and its ends keep their shape and its
// rim its width. It's the glass's two halves, each behind a window that goes with its own edge, and
// between them its middle, seen where two more windows cross, one going with each half. In `moving`
// itself, whose own glass waits (aether-drop, styles/aether.css).
const drawDrop = (moving, edges, rest, wide, duration, down, fill) => {
  const doc = moving.ownerDocument;
  const half = Math.round(rest / 2), room = 12, long = REACH + 2;
  const along = (el, from, to) => Object.assign(el.style, down ? { top: `${from}px`, height: `${to - from}px`, left: "0", right: "0" } : { left: `${from}px`, width: `${to - from}px`, top: "0", bottom: "0" });
  const piece = (className, from, to) => {
    const el = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
    el.className = className;
    along(el, from, to);
    return el;
  };
  const drop = piece("aether-drop", 0, rest);
  const first = piece("aether-drop-window", -room, half), last = piece("aether-drop-window", half, rest + room);
  first.append(piece("aether-drop-glass", room, room + rest));
  last.append(piece("aether-drop-glass", -half, rest - half));
  const outer = piece("aether-drop-window", half, half + long), inner = piece("aether-drop-window", -long, 0);
  // The middle: the glass's light, as tall as need be, and its middle line (what's in it that isn't
  // the same all the way down: its rim, two plain lines, and its sheen), 4 px of it drawn long. (Its
  // light and a whole masked rim drawn long cost more than all the rest.)
  const light = piece("aether-drop-glass aether-drop-light", -room * 2, long + room * 2);
  const line = piece("aether-drop-line", long / 2 - half, long / 2 - half + rest);
  Object.assign(line.style, { transformOrigin: down ? `0 ${half}px` : `${half}px 0`, transform: down ? `scaleY(${long / 2})` : `scaleX(${long / 2})` });
  for (const end of [false, true]) {
    const side = piece("aether-drop-side", 0, rest), rim = piece("", 0, rest);
    const [near, far, width] = down ? ["left", "right", "width"] : ["top", "bottom", "height"];
    for (const [el, size] of [[side, "1.5px"], [rim, `${wide}px`]]) Object.assign(el.style, { [end ? near : far]: "auto", [width]: size });
    side.append(rim);
    line.append(side);
  }
  inner.append(line, light);
  outer.append(inner);
  drop.append(outer, first, last);
  moving.setAttribute("aether-drop", "");
  moving.append(drop);
  // Each piece's way: a frame of it every 6 ms or so, as one easing.
  const steps = Math.ceil(duration / 6), ways = Array.from({ length: steps + 1 }, (_, i) => edges((duration * i) / steps));
  const go = (el, way) => el.animate([{ translate: "0px 0px" }, { translate: down ? "0px 1000px" : "1000px 0px" }],
    { id: "aether-lens", duration, fill, easing: `linear(${ways.map(w => +(way(w) / 1000).toFixed(6)).join(", ")})` });
  const slides = [go(last, ([, y]) => y), go(first, ([x]) => x), go(outer, ([x]) => x), go(inner, ([x, y]) => y - x)];
  return Object.assign(slides, { drop });
};
// The drop put away: `moving`'s own glass again.
const putAway = (moving, drop) => {
  if (!drop?.isConnected) return;
  drop.remove();
  if (!moving.querySelector(":scope > .aether-drop")) moving.removeAttribute("aether-drop");
};

const still = { left: 0, top: 0, right: 0, bottom: 0 };

// The highlight's glass sliding from where it is (`start`: a box it rests in, or { box, speed } on
// its way, each edge's speed in px a ms) to where `moving` rests (`end`), swelling a little on the
// way (plan, above). Longer trips take a little longer; past that, the longest a little longer
// still, if need be, so that between one frame and the next it never moves further than its own
// length. One animation of moving and stretching, on the graphics card, its frames worked out from
// the spring; it ends on the element's own style. With it, the trip: where its glass is at any
// moment, and how fast it's going (`at`), for the next trip to set off from. `anchor`: the list
// `moving` is in, which may scroll meanwhile ({ scroller, vertical }); `at`: the moment `start` is
// where the glass was (performance.now's clock), now if not given.
export function flow(moving, start, end, { stretchSize = true, hold = false, anchor = null, at: when = null, drop = false } = {}) {
  const win = moving.ownerDocument.defaultView;
  const box0 = start.box ?? start, speed = start.speed ?? still;
  const going = Math.abs(speed.left) + Math.abs(speed.top) + Math.abs(speed.right) + Math.abs(speed.bottom) > 0.01;
  const centre = box => [box.left + box.width / 2, box.top + box.height / 2];
  const [fx, fy] = centre(box0), [ex, ey] = centre(end);
  let duration = glideTime(Math.hypot(ex - fx, ey - fy));
  // From rest, the slide and the swell (glidePlan), each an animation of a few keyframes: worked
  // out as one every 4 ms, a trip was drawn in costlier frames, and on a screen of twice the pixels
  // missed twice as many. On its way already, its way worked out from the spring with the speed it
  // has (plan), a frame of it every 4 ms (between them it moves on straight lines: every 16 ms, its
  // speed changed in steps). (A tab that's still opening grows on, and a stretch would grow with
  // it: its glass keeps its own size.)
  const from = stretchSize || !going ? box0 : { left: box0.left + (box0.width - end.width) / 2, top: box0.top + (box0.height - end.height) / 2, width: end.width, height: end.height };
  const down = Math.abs(box0.left - end.left) < 1 && Math.abs(box0.width - end.width) < 1 && Math.abs(speed.left) + Math.abs(speed.right) < 0.01;
  const across = Math.abs(box0.top - end.top) < 1 && Math.abs(box0.height - end.height) < 1 && Math.abs(speed.top) + Math.abs(speed.bottom) < 0.01;
  const asDrop = drop && stretchSize && down !== across && box0[down ? "height" : "width"] > end[down ? "height" : "width"] - 1;
  if (asDrop) duration *= 1.12; // (its back edge arrives after its front)
  const planned = () => asDrop ? dropPlan(box0, speed, end, duration, down) : (going ? plan(from, speed, end, duration, stretchSize) : glidePlan(from, end, duration, stretchSize));
  let path = planned();
  for (let tries = 0; path.apart > 0.9 && tries < 8; tries++) {
    duration *= 1.15;
    path = planned();
  }
  let slides;
  if (asDrop) {
    slides = path.draw(moving, "backwards");
    const { drop: made } = slides;
    Promise.all(slides.map(a => a.finished)).catch(() => {}).finally(() => putAway(moving, made));
  } else if (going) {
    const [rx, ry] = centre(end), keyframes = [];
    const steps = Math.max(24, Math.round(duration / 4));
    for (let i = 0; i <= steps; i++) {
      const box = path.at((duration * i) / steps);
      const [cx, cy] = centre(box);
      keyframes.push(i === steps
        ? { translate: "0px 0px", scale: "1 1", offset: 1 }
        : { translate: `${(cx - rx).toFixed(2)}px ${(cy - ry).toFixed(2)}px`, scale: `${(box.width / end.width).toFixed(4)} ${(box.height / end.height).toFixed(4)}`, offset: i / steps });
    }
    slides = [moving.animate(keyframes, { id: "aether-lens", duration, fill: "backwards" })];
  } else {
    slides = path.draw(moving, "backwards");
  }
  const [slide] = slides;
  // Its trip starts whole. (Made in the frame after switching tabs had held the window up, it took
  // the time that frame was due as its start and set off 20 ms and more into its way, its first
  // frames never seen.) A glass that rests in its own place (`hold`: a stand-in in the list, the
  // workspaces') waits for the frame it's first drawn in (scripts/motion.mjs); a tab's own starts
  // now (by its first frame, a frame on, it's barely begun: it eases out), as the tab it's in may be
  // moving meanwhile (the tabs under one you've closed gliding up), and it would ride along. So
  // does one already on its way: it mustn't stop for those frames, and sets off from that moment,
  // not once its way is worked out (by then it would be a little further on).
  if (hold && !going) startWhenDrawn(...slides);
  else for (const animation of slides) animation.startTime = when ?? win.performance.now();
  // Where the list it's in has scrolled since (the glass with it).
  const scrolled = () => {
    if (!anchor) return [0, 0];
    const by = anchor.scroller[anchor.vertical ? "scrollTop" : "scrollLeft"] - anchor.from;
    return anchor.vertical ? [0, -by] : [-by, 0];
  };
  if (anchor) anchor.from = anchor.scroller[anchor.vertical ? "scrollTop" : "scrollLeft"];
  const trip = {
    slide, slides, duration, way: t => path.at(t),
    cancel: () => {
      slides.forEach(animation => animation.cancel());
      putAway(moving, slides.drop);
    },
    // At t (on performance.now's clock), while it's on its way: where its glass is (in the
    // window), and each edge's speed (px a ms). Null once it's there, or called off.
    at(t) {
      if (slide.playState === "idle" || slide.playState === "finished") return null;
      // (Held for its first frame to be drawn: where it sets off from, still.)
      const t0 = slide.startTime === null ? -1 : t - slide.startTime;
      if (t0 >= duration) return null;
      const [dx, dy] = scrolled();
      const now = Math.max(t0, 0), a = path.at(Math.max(now - 1, 0)), b = path.at(now), c = path.at(now + 1), per = now + 1 - Math.max(now - 1, 0);
      return {
        box: { left: b.left + dx, top: b.top + dy, width: b.width, height: b.height },
        speed: t0 < 0 ? still : {
          left: (c.left - a.left) / per, right: (c.left + c.width - a.left - a.width) / per,
          top: (c.top - a.top) / per, bottom: (c.top + c.height - a.top - a.height) / per,
        },
      };
    },
  };
  return { slide, slides, duration, trip };
}

// Where a tab's glass is: its own, or for a page of a split view the split view's, its row in the
// list or, pinned, its tile (scripts/split-view.mjs).
export function glassOf(tab) {
  const sv = tab?.splitview;
  if (sv?.hasAttribute("aether-pinned")) return [...tab.ownerDocument.querySelectorAll(".aether-pinned-split")].find(tile => tile.aetherSplit === sv) ?? null;
  if (sv?.hasAttribute("aether-one")) return sv;
  return tab?.querySelector(".tab-background") ?? null;
}

// The box of that glass, from the element's (`rect`): a row's glass is set in from its edges, as a
// tab's (styles/aether.css). How far is asked once for each way the tabs run (asking has the window
// laid out, which a tab switch shouldn't wait for).
const insets = new WeakMap(); // window -> [the tabs' orient, top, right, bottom, left]
export function glassBox(glass, rect) {
  if (!rect || glass?.localName !== "tab-split-view-wrapper") return rect;
  const win = glass.ownerDocument.defaultView;
  const orient = win.gBrowser.tabContainer.getAttribute("orient");
  let known = insets.get(win);
  if (known?.[0] !== orient) {
    const style = win.getComputedStyle(glass, "::before");
    known = [orient, ...["top", "right", "bottom", "left"].map(side => parseFloat(style[side]) || 0)];
    insets.set(win, known);
  }
  const [, top, right, bottom, left] = known;
  return new win.DOMRect(rect.left + left, rect.top + top, rect.width - left - right, rect.height - top - bottom);
}

// How far the list `scroller` will scroll to show `el` all, as Firefox has it do (to the nearest
// edge, smoothly): 0 if it's all in sight already.
const scrollingBy = (scroller, el, vertical) => {
  const view = sight(scroller, vertical), box = el.getBoundingClientRect();
  const [a, b] = vertical ? [box.top, box.bottom] : [box.left, box.right];
  const by = a < view[0] ? a - view[0] : b > view[1] ? b - view[1] : 0;
  if (!by) return 0;
  const at = vertical ? scroller.scrollTop : scroller.scrollLeft;
  const most = vertical ? scroller.scrollHeight - scroller.clientHeight : scroller.scrollWidth - scroller.clientWidth;
  const rtl = !vertical && scroller.ownerDocument.defaultView.getComputedStyle(scroller).direction === "rtl";
  return Math.min(rtl ? 0 : most, Math.max(rtl ? -most : 0, at + by)) - at;
};
// Where what's in sight in the list begins and ends, the way it scrolls (inside its border).
const sight = (scroller, vertical) => {
  const r = scroller.getBoundingClientRect();
  return vertical ? [r.top + scroller.clientTop, r.top + scroller.clientTop + scroller.clientHeight]
    : [r.left + scroller.clientLeft, r.left + scroller.clientLeft + scroller.clientWidth];
};
// `box` moved `by` the way the list scrolls.
const moved = (box, by, vertical) => ({ left: box.left + (vertical ? 0 : by), top: box.top + (vertical ? by : 0), width: box.width, height: box.height });

// A new tab still on its way in (scripts/tab-open.mjs), and the box something in it (`rect`,
// as it is now) comes to rest at: without the tab's own shift and scale, about its middle.
const arriving = tab => tab.getAnimations().some(a => a.id === "aether-tab-open" && a.playState === "running");
function restBox(tab, rect) {
  const win = tab.ownerDocument.defaultView, style = win.getComputedStyle(tab), now = tab.getBoundingClientRect();
  const [tx = 0, ty = 0] = style.translate === "none" ? [] : style.translate.split(" ").map(parseFloat);
  const scale = parseFloat(style.scale) || 1;
  const x = now.left + now.width / 2 - tx, y = now.top + now.height / 2 - ty;
  return new win.DOMRect(x + (rect.left - tx - x) / scale, y + (rect.top - ty - y) / scale, rect.width / scale, rect.height / scale);
}

export function init(win) {
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const tabs = win.gBrowser.tabContainer;
  let standIn = null; // the glass making a trip over the list (styles/aether.css)
  let trip = null; // the trip the glass is on, or was last (flow)
  const land = () => {
    standIn?.remove();
    standIn = null;
    for (const el of tabs.querySelectorAll("[aether-lens-across]")) el.removeAttribute("aether-lens-across");
  };
  // A split view is one row in the list, or pinned a tile (scripts/split-view.mjs): its glass is
  // the row's or the tile's, and the trip is to and from there.
  const tileOf = tab => (tab?.splitview ? glassOf(tab) : null);
  // The tabs feel the glass go by: each one's name moves aside as it passes beneath, and back, one
  // after another; and the icon of the one it lands on gives a little under it.
  const HUMP = `linear(${Array.from({ length: 25 }, (_, i) => +(Math.sin(Math.PI * (i / 24) ** 0.7) ** 2).toFixed(4)).join(", ")})`;
  const react = (from, to, { trip: { way }, duration }, vertical, opening) => {
    if (highlightMotion() !== "ripple") return;
    const [side, size] = vertical ? ["top", "height"] : ["left", "width"];
    const middle = t => { const b = way(t); return b[side] + b[size] / 2; };
    const start = middle(0), end = middle(duration), on = Math.sign(end - start);
    for (const tab of win.gBrowser.visibleTabs) {
      const content = tab.querySelector(".tab-content");
      if (tab === from || tab.pinned || tab.splitview || !content) continue;
      if (tab === to && (opening || arriving(to))) continue; // (it's on its way in itself: pushed too, it shook)
      const box = win.windowUtils.getBoundsWithoutFlushing(tab), at = box[side] + box[size] / 2;
      if ((at - start) * on <= 0 || (at - end) * on > box[size] / 2) continue;
      let t = 0;
      while (t < duration && (middle(t) - at) * on < -box[size] * 0.45) t += 8;
      const shift = vertical ? `${win.RTL_UI ? -9 : 9}px 0` : "0 -3px";
      content.animate([{ translate: "0 0" }, { translate: shift }], { duration: 300, delay: Math.max(0, t - 60), easing: HUMP, composite: "add", id: "aether-lens-pass" });
      if (tab === to) tab.querySelector(".tab-icon-stack")?.animate([{ scale: 1 }, { scale: 1.28 }], { duration: 340, delay: Math.max(0, t - 20), easing: HUMP, id: "aether-lens-pass" });
    }
  };
  // Once the list has stopped scrolling (a second at most).
  const whenScrolled = (scroller, vertical, then) => {
    let last = NaN, same = 0, frames = 0;
    const look = () => {
      const at = vertical ? scroller.scrollTop : scroller.scrollLeft;
      same = Math.abs(at - last) < 0.5 ? same + 1 : 0;
      last = at;
      if (same >= 2 || ++frames > 60) then();
      else win.requestAnimationFrame(look);
    };
    win.requestAnimationFrame(look);
  };

  win.gBrowser.tabContainer.addEventListener("TabSelect", event => {
    if (!Services.prefs.getBoolPref(PREF, true) || reducedMotion.matches) return;
    const from = event.detail?.previousTab;
    const to = event.target;
    // Nothing to slide from if that tab is gone or was already hidden. Going to another workspace,
    // its tab is still in sight for an instant, so the glass slides from it into the new list
    // (whose tabs glide in meanwhile, scripts/workspaces.mjs).
    if (!from?.isConnected || from.hidden || from === to) return;
    const fromTile = tileOf(from), toTile = tileOf(to);
    // (Between the pages of one: its tile stays lit, nothing moves.)
    if (fromTile && fromTile === toTile) return;
    // Measured where it was before a workspace switch showed the new workspace's tabs, which can
    // push it down the list for an instant (scripts/workspaces.mjs); else measured now.
    const before = win.aetherLensFrom;
    // (As last laid out: asking now would have the window laid out again in the middle of the
    // switch, a cost felt with many tabs; the tab left hasn't moved.)
    const glassFrom = fromTile ?? from.querySelector(".tab-background");
    const rested = before?.tab === from && before.rect ? before.rect : glassFrom && glassBox(glassFrom, win.windowUtils.getBoundsWithoutFlushing(glassFrom));
    // A tab that's still opening (top tabs) keeps growing, and the scale would grow with it, so
    // its glass starts at its own size. Asked now, at the switch: Firefox marks the tab as opened
    // (fadein) in a frame or two, which can be before the slide below starts.
    const opening = !to.hasAttribute("fadein");
    if (!rested?.width && !trip) return;

    // Where the tab lands is measured just before the next frame is drawn: right after the switch
    // a new tab can still move to the top of the list (scripts/new-tab-position.mjs), and the tab
    // you closed still takes up its row.
    win.requestAnimationFrame(() => {
      if (!to.selected || !to.isConnected) return;
      const glass = toTile ?? to.querySelector(".tab-background");
      if (!glass) return;
      // Where the glass is now: on its way, at the speed it has (its trip, called off: the tab it
      // was going to isn't the one you're on now); or resting on the tab you left.
      const now = win.performance.now();
      const going = trip?.at(now);
      trip?.cancel();
      trip = null;
      // Back to a tab whose glass is still on its way: measured where it rests, not mid-slide.
      for (const running of glass.getAnimations({ subtree: true })) {
        if (running.id === "aether-lens") running.cancel();
      }
      land(); // a trip over the list ends where it is
      let end = glassBox(glass, glass.getBoundingClientRect());
      if (!end.width) return;
      let start = going ?? (rested?.width ? { box: rested } : null);
      if (!start) return;

      // The list scrolls to show the tab when it isn't all in sight (Firefox has it do, smoothly):
      // the glass flies over the list to where the tab will be once it has, from where it's in
      // sight. (It was carried along by the list as it went, first the wrong way, from out of sight.)
      const scroller = tabs.arrowScrollbox?.scrollbox;
      const vertical = tabs.verticalMode;
      // (The tabs are the list's own, not its scrolling box's: Firefox puts them in it through a slot.)
      const inList = el => !!el && !!tabs.arrowScrollbox?.contains(el);
      const scrollBy = inList(glass) && tabs.arrowScrollbox.overflowing ? scrollingBy(scroller, toTile ?? to, vertical) : 0;
      if (scrollBy) end = moved(end, -scrollBy, vertical);
      // Between a pinned tab and the others, a stand-in travels, laid over where the glass rests; to
      // and from a split view's row or tile too, and over the list as it scrolls. (To a new tab still
      // on its way in, where that will be: measured as it was, it landed 9 px off, and jumped.)
      const across = from.pinned !== to.pinned || fromTile || toTile || scrollBy;
      const resting = box => (!toTile && arriving(to) ? restBox(to, box) : box);
      if (across) end = resting(end);
      // (With tabs on top it widens from nothing: the stand-in begins as wide as the glass it left,
      // and widens with the tab, below.)
      const widening = across && !toTile && !vertical && opening, narrowest = start.box.width;
      if (widening) end = new win.DOMRect(end.left, end.top, Math.max(end.width, narrowest), end.height);
      if (!going && inList(glassFrom)) {
        const [first, last] = sight(scroller, vertical);
        const [a, size] = vertical ? [start.box.top, start.box.height] : [start.box.left, start.box.width];
        // In sight, flying over the list; else from no further out of sight than a little past its
        // edge (from a tab far away in the list, scrolled out of sight, it came from that far).
        const [lo, hi] = scrollBy ? [first, last - size] : [first - size * 2.5, last + size * 1.5];
        const clamped = Math.min(hi, Math.max(lo, a));
        if (clamped !== a) start = { box: moved(start.box, clamped - a, vertical) };
      }

      // Centre to centre (the stretch is about the glass's centre), so tabs of different sizes
      // (a pinned one and the rest) line up at the start.
      const distance = Math.hypot(start.box.left + start.box.width / 2 - (end.left + end.width / 2), start.box.top + start.box.height / 2 - (end.top + end.height / 2));
      if (distance < 1 && !going) return;

      let moving = glass;
      if (across) {
        const box = tabs.getBoundingClientRect();
        standIn = win.document.createXULElement("box");
        standIn.className = "aether-lens";
        Object.assign(standIn.style, { left: `${end.left - box.left}px`, top: `${end.top - box.top}px`, width: `${end.width}px`, height: `${end.height}px` });
        tabs.append(standIn);
        (toTile ?? to).setAttribute("aether-lens-across", "");
        moving = standIn;
        if (widening) {
          const own = standIn;
          const widen = () => {
            if (own !== standIn) return; // landed
            const { left, width } = resting(glass.getBoundingClientRect());
            Object.assign(own.style, { left: `${left - box.left}px`, width: `${Math.max(width, narrowest)}px` });
            win.requestAnimationFrame(widen);
          };
          win.requestAnimationFrame(widen);
        }
      }

      if (!toTile) to.setAttribute("aether-lens-moving", "");
      // A tab that's still opening grows on, and a stretch would grow with it: no change of size.
      const made = flow(moving, start, end, { stretchSize: !opening, drop: highlightMotion() !== "slide", hold: moving === standIn, anchor: moving === glass && inList(glass) ? { scroller, vertical } : null, at: now });
      trip = made.trip;
      react(from, to, made, vertical, opening);
      Promise.all(made.slides.map(a => a.finished)).catch(() => {}).finally(() => {
        // (Over a list still scrolling: once it's stopped, the tab is where the glass landed.)
        if (moving === standIn) {
          if (scrollBy) whenScrolled(scroller, vertical, () => moving === standIn && land());
          else land();
        }
        if (!glass.getAnimations({ subtree: true }).some(a => a.id === "aether-lens" && a.playState === "running")) {
          to.removeAttribute("aether-lens-moving");
        }
      });
    });
  });
}
