// The sliding tab highlight: when you switch tabs, the selected tab's glass slides over from the
// tab you left, stretching a little along the way like a drop of liquid, and settles. It glides
// beneath the names of the tabs in between. Switched off with the aether.tabLens pref (in Astrelle
// Settings), and still when the computer asks for reduced motion.
//
// The slide and the stretch are two animations (of translate and scale), so the slide follows
// one smooth curve while the stretch swells and relaxes on its own. Neither names an end value:
// each ends on whatever the tab's own style is, so nothing jumps when they finish.

const PREF = "aether.tabLens";
// A soft spring: glides in, overshoots by about 1% and settles (damping 0.82).
export const SPRING = `linear(${Array.from({ length: 41 }, (_, i) => {
  const t = i / 40, damping = 0.82, stiffness = 6.1, wobble = stiffness * Math.sqrt(1 - damping ** 2);
  const x = 1 - Math.exp(-damping * stiffness * t) * (Math.cos(wobble * t) + (damping * stiffness / wobble) * Math.sin(wobble * t));
  return i === 40 ? 1 : x.toFixed(4);
}).join(", ")})`;
export const SWELL = "cubic-bezier(0.45, 0, 0.55, 1)";

// How long a glide takes: longer trips a little longer.
export const glideTime = distance => Math.min(380 + distance * 0.35, 620);

// A glass's trip to where `moving` rests (`end`) from `start` (both boxes on screen): a slide on
// the spring, and a stretch. Longer trips stretch more, along the way the glass travels, and thin
// out across it. Between boxes of very different sizes (a pinned tab and a row; a short name and a
// long one) the change of size is the stretch: it grows or shrinks in step with the slide, on the
// same spring, so both its edges move steadily one way. Neither names an end value: each ends on
// the element's own style. The tab highlight, the workspaces' glass, and so the same rhythm.
export function glide(moving, start, end, { stretchSize = true } = {}) {
  const dx = start.left + start.width / 2 - (end.left + end.width / 2);
  const dy = start.top + start.height / 2 - (end.top + end.height / 2);
  const distance = Math.hypot(dx, dy);
  const duration = glideTime(distance);
  const stretch = Math.min(1 + distance / 1200, 1.15);
  const [midX, midY] = Math.abs(dy) > Math.abs(dx) ? [1 / Math.sqrt(stretch), stretch] : [stretch, 1 / Math.sqrt(stretch)];
  const slide = moving.animate([{ translate: `${dx}px ${dy}px`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING });
  const [sx, sy] = stretchSize ? [start.width / end.width, start.height / end.height] : [1, 1];
  if (Math.abs(sx - 1) > 0.25 || Math.abs(sy - 1) > 0.25) {
    moving.animate([{ scale: `${sx} ${sy}`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING });
  } else {
    // (It's relaxed by nine tenths of the way, and holds still to the end: a separate, shorter
    // animation would finish on its own, and each finishing has the window drawn once more.)
    moving.animate([
      { scale: `${sx} ${sy}`, easing: SWELL },
      { scale: `${midX} ${midY}`, offset: 0.36, easing: SWELL },
      { scale: "1 1", offset: 0.9 },
    ], { id: "aether-lens", duration });
  }
  return { slide, duration };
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

export function init(win) {
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const tabs = win.gBrowser.tabContainer;
  let standIn = null; // the glass making a trip between pinned and other tabs (styles/aether.css)
  const land = () => {
    standIn?.remove();
    standIn = null;
    for (const el of tabs.querySelectorAll("[aether-lens-across]")) el.removeAttribute("aether-lens-across");
  };
  // A split view is one row in the list, or pinned a tile (scripts/split-view.mjs): its glass is
  // the row's or the tile's, and the trip is to and from there.
  const tileOf = tab => (tab?.splitview ? glassOf(tab) : null);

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
    const start = before?.tab === from && before.rect ? before.rect : glassFrom && glassBox(glassFrom, win.windowUtils.getBoundsWithoutFlushing(glassFrom));
    // A tab that's still opening (top tabs) keeps growing, and the scale would grow with it, so
    // its glass starts at its own size. Asked now, at the switch: Firefox marks the tab as opened
    // (fadein) in a frame or two, which can be before the slide below starts.
    const opening = !to.hasAttribute("fadein");
    if (!start?.width) return;

    // Where the tab lands is measured just before the next frame is drawn: right after the switch
    // a new tab can still move to the top of the list (scripts/new-tab-position.mjs), and the tab
    // you closed still takes up its row.
    win.requestAnimationFrame(() => {
      if (!to.selected || !to.isConnected) return;
      const glass = toTile ?? to.querySelector(".tab-background");
      if (!glass) return;
      // Back to a tab whose glass is still on its way: measured where it rests, not mid-slide.
      for (const running of glass.getAnimations()) {
        if (running.id === "aether-lens") running.cancel();
      }
      land(); // a trip still under way ends where it is
      const end = glassBox(glass, glass.getBoundingClientRect());
      if (!end.width) return;

      // Centre to centre (the stretch is about the glass's centre), so tabs of different sizes
      // (a pinned one and the rest) line up at the start.
      const distance = Math.hypot(start.left + start.width / 2 - (end.left + end.width / 2), start.top + start.height / 2 - (end.top + end.height / 2));
      if (distance < 1 || distance > 2000) return;

      // Between a pinned tab and the others, the stand-in travels, laid over where the glass rests;
      // to and from a split view's row or tile too.
      let moving = glass;
      if (from.pinned !== to.pinned || fromTile || toTile) {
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
      const { slide } = glide(moving, start, end, { stretchSize: !opening });
      slide.finished.catch(() => {}).finally(() => {
        if (moving === standIn) land();
        if (!glass.getAnimations().some(a => a.id === "aether-lens" && a.playState === "running")) {
          to.removeAttribute("aether-lens-moving");
        }
      });
    });
  });
}
