// The sliding tab highlight: when you switch tabs, the selected tab's glass flows over from the
// tab you left like a drop of liquid, reaching ahead and drawing itself after (flow, below), and
// settles. It glides beneath the names of the tabs in between. Switched off with the aether.tabLens
// pref (in Astrelle Settings), and still when the computer asks for reduced motion.
//
// (glide, a slide and a stretch as two animations that end on the element's own style, is how the
// panes of a split view move.)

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

// A spring's way from 0 to 1 over time (ms): lively (it overshoots a little) the less damped
// (damping below 1), settled (within 2%) after `settle` ms.
const springAt = (damping, settle) => {
  const w = 4 / (damping * settle), wd = w * Math.sqrt(1 - damping * damping);
  return t => t <= 0 ? 0 : 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + (damping * w / wd) * Math.sin(wd * t));
};

// The highlight's glass flowing from where it was (`start`) to where `moving` rests (`end`), as a
// drop would: its leading edge reaches for where it's going first, on a quicker, livelier spring
// that overshoots a little, and its trailing edge follows on a slower one, so on the way it
// stretches out along its path (thinning a little across), then gathers itself there. Every edge
// goes from where it was to where it rests, so between boxes of different sizes (a pinned tab and
// a row) it changes shape on the way. One animation of moving and stretching, on the graphics card,
// its frames worked out from the two springs; it ends on the element's own style.
export function flow(moving, start, end, { stretchSize = true } = {}) {
  const from = stretchSize ? start : { left: start.left + (start.width - end.width) / 2, top: start.top + (start.height - end.height) / 2, width: end.width, height: end.height };
  const centre = box => [box.left + box.width / 2, box.top + box.height / 2];
  const [fx, fy] = centre(from), [ex, ey] = centre(end);
  const distance = Math.hypot(ex - fx, ey - fy);
  const leadSettles = Math.min(300 + distance * 0.3, 520); // ms: longer trips a little longer
  const lead = springAt(0.7, leadSettles);
  const trail = springAt(0.92, leadSettles * 1.28);
  const lag = 24; // ms the trailing edge sets off after the leading one
  const duration = Math.round(leadSettles * 1.28 + lag);
  // Along each way (across and down), the edge ahead leads, the one behind trails; stretched no
  // further than about half the glass's own size that way (36 px at most), easing into it. (Not
  // at all into a tab that's still opening, growing as it goes: the stretch would grow with it.)
  const axis = (from0, size0, end0, size1) => {
    const moves = end0 + size1 / 2 - (from0 + size0 / 2);
    const most = stretchSize ? Math.min(size1 * 0.55, 36) : 0;
    return (pLead, pTrail) => {
      const mid = (pLead + pTrail) / 2;
      const rigid = size0 + (size1 - size0) * mid;
      const reach = Math.abs(moves) * (pLead - pTrail);
      const size = most ? rigid + most * Math.tanh(reach / most) : rigid;
      const middle = from0 + size0 / 2 + moves * mid;
      return [middle - (end0 + size1 / 2), size / size1, reach > 0 ? size / rigid : 1];
    };
  };
  const across = axis(from.left, from.width, end.left, end.width);
  const down = axis(from.top, from.height, end.top, end.height);
  const keyframes = [];
  // (A frame of its way every 4 ms: between them it moves on straight lines, which at 120 frames a
  // second, worked out every 16 ms, had its speed change in steps.)
  const steps = Math.max(24, Math.round(duration / 4));
  for (let i = 0; i <= steps; i++) {
    const t = (duration * i) / steps;
    const pLead = lead(t), pTrail = trail(t - lag);
    let [tx, sx, stretchedX] = across(pLead, pTrail);
    let [ty, sy, stretchedY] = down(pLead, pTrail);
    // Thinner across as it stretches along (a little).
    sx /= Math.pow(stretchedY, 0.12);
    sy /= Math.pow(stretchedX, 0.12);
    keyframes.push(i === steps
      ? { translate: "0px 0px", scale: "1 1", offset: 1 }
      : { translate: `${tx.toFixed(2)}px ${ty.toFixed(2)}px`, scale: `${sx.toFixed(4)} ${sy.toFixed(4)}`, offset: i / steps });
  }
  const slide = moving.animate(keyframes, { id: "aether-lens", duration, fill: "backwards" });
  // Its trip starts now, where it was till then. (Made in a frame that switching tabs had held up,
  // 20 ms and more, it took the time that frame was due as its start, and set off that far into
  // its way: its first frames were never seen.)
  slide.startTime = moving.ownerDocument.defaultView.performance.now();
  return { slide, duration };
}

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
      const { slide } = flow(moving, start, end, { stretchSize: !opening });
      slide.finished.catch(() => {}).finally(() => {
        if (moving === standIn) land();
        if (!glass.getAnimations().some(a => a.id === "aether-lens" && a.playState === "running")) {
          to.removeAttribute("aether-lens-moving");
        }
      });
    });
  });
}
