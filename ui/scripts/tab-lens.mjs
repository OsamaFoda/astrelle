// The sliding tab highlight: when you switch tabs, the selected tab's glass slides over from the
// tab you left on a soft spring, swelling a little along the way like a drop of liquid, and settles
// (flow, below). It's one thing that moves, with a place and a speed at every moment: switching
// again on its way, it sets off from where it is at the speed it has, bending toward the new tab
// (it used to jump back to where its last trip had begun, the place Firefox still had for it). It
// glides beneath the names of the tabs in between, and over the list when the list scrolls to show
// the tab. Switched off with the aether.tabLens pref (in Astrelle Settings), and still when the
// computer asks for reduced motion.

import { startWhenDrawn } from "./motion.mjs";

const PREF = "aether.tabLens";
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
export function flow(moving, start, end, { stretchSize = true, hold = false, anchor = null, at: when = null } = {}) {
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
  const planned = () => (going ? plan(from, speed, end, duration, stretchSize) : glidePlan(from, end, duration, stretchSize));
  let path = planned();
  for (let tries = 0; path.apart > 0.9 && tries < 8; tries++) {
    duration *= 1.15;
    path = planned();
  }
  let slides;
  if (going) {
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
    slide, slides, duration,
    cancel: () => slides.forEach(animation => animation.cancel()),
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
      for (const running of glass.getAnimations()) {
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

      // Between a pinned tab and the others, the stand-in travels, laid over where the glass rests;
      // to and from a split view's row or tile too, and over the list as it scrolls.
      let moving = glass;
      if (from.pinned !== to.pinned || fromTile || toTile || scrollBy) {
        const box = tabs.getBoundingClientRect();
        standIn = win.document.createXULElement("box");
        standIn.className = "aether-lens";
        Object.assign(standIn.style, { left: `${end.left - box.left}px`, top: `${end.top - box.top}px`, width: `${end.width}px`, height: `${end.height}px` });
        tabs.append(standIn);
        (toTile ?? to).setAttribute("aether-lens-across", "");
        moving = standIn;
      }

      if (!toTile) to.setAttribute("aether-lens-moving", "");
      // A tab that's still opening grows on, and a stretch would grow with it: no change of size.
      const made = flow(moving, start, end, { stretchSize: !opening, hold: moving === standIn, anchor: moving === glass && inList(glass) ? { scroller, vertical } : null, at: now });
      trip = made.trip;
      Promise.all(made.slides.map(a => a.finished)).catch(() => {}).finally(() => {
        // (Over a list still scrolling: once it's stopped, the tab is where the glass landed.)
        if (moving === standIn) {
          if (scrollBy) whenScrolled(scroller, vertical, () => moving === standIn && land());
          else land();
        }
        if (!glass.getAnimations().some(a => a.id === "aether-lens" && a.playState === "running")) {
          to.removeAttribute("aether-lens-moving");
        }
      });
    });
  });
}
