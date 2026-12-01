// Pinning a tab, or unpinning it, is one movement. Firefox moves it at once (into the pinned tiles,
// or back into the list) and the tabs around it jumped. Now it morphs on its way: pinned, the row
// draws in to a tile as it flies to its place, its name folding into its icon, which glides on
// ahead; unpinned, the tile opens out into a row as it travels, and its name unfolds from the icon.
// Its glass (selected, hovered or a tile's own) changes shape with it, and the tabs it passes glide
// aside, all on the tab highlight's spring. In the sidebar and with tabs on top alike. A stand-in
// does the travelling, over the tab list, so nothing on the way cuts it off; the tab itself shows
// again where it lands. At once with reduced motion.

import { SPRING, SWELL } from "./tab-lens.mjs";

const HTML = "http://www.w3.org/1999/xhtml";
const DEFAULT_ICON = "chrome://global/skin/icons/defaultFavicon.svg";

export function init(win) {
  const doc = win.document;
  const gBrowser = win.gBrowser;
  const tabs = gBrowser.tabContainer;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const parts = () => [...tabs.querySelectorAll(".tabbrowser-tab:not([hidden]), .tab-group-label-container")];
  let trips = []; // stand-ins on their way: a new move ends them where they are

  // The tab's pieces as they are now, measured against the tab list (where the stand-in travels).
  function measure(tab) {
    const box = tabs.getBoundingClientRect();
    const at = el => {
      const r = el?.getBoundingClientRect();
      return r?.width ? { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height } : null;
    };
    const glass = tab.querySelector(".tab-background");
    const look = win.getComputedStyle(glass);
    const label = tab.querySelector(".tab-label");
    const labelLook = label && win.getComputedStyle(label);
    // A tab with no glass of its own (not selected or hovered) travels in the hover glass, so it
    // doesn't cross the other tabs as a bare icon and name.
    const bare = look.backgroundImage === "none" && /rgba\(0, 0, 0, 0\)|transparent/.test(look.backgroundColor);
    const lists = win.getComputedStyle(tabs);
    return {
      glass: at(glass), icon: at(tab.querySelector(".tab-icon-stack")), label: at(tab.querySelector(".tab-label-container")),
      look: {
        backgroundColor: bare ? lists.getPropertyValue("--aether-glass-hover").trim() || "rgba(128, 128, 128, 0.15)" : look.backgroundColor,
        backgroundImage: look.backgroundImage, boxShadow: look.boxShadow, borderRadius: look.borderRadius,
      },
      font: labelLook && { fontFamily: labelLook.fontFamily, fontSize: labelLook.fontSize, fontWeight: labelLook.fontWeight, color: labelLook.color },
    };
  }
  const iconOf = tab => {
    const image = tab.querySelector(".tab-icon-image");
    return tab.getAttribute("image") || image?.getAttribute("src") || win.getComputedStyle(image ?? tab).listStyleImage.match(/url\("(.*)"\)/)?.[1] || DEFAULT_ICON;
  };
  const place = (el, r) => Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const centre = r => [r.left + r.width / 2, r.top + r.height / 2];

  function travel(tab, from, to, duration, pinning) {
    const rtl = win.getComputedStyle(tabs).direction === "rtl";
    const ghost = doc.createElementNS(HTML, "div");
    ghost.className = "aether-pin-ghost";
    const glass = doc.createElementNS(HTML, "div");
    glass.className = "aether-pin-glass";
    place(glass, to.glass);
    Object.assign(glass.style, to.look);
    ghost.append(glass);
    const runs = [];
    // The glass: from the shape it had to the shape it gets, its look changing on the way.
    runs.push(glass.animate([
      { left: `${from.glass.left}px`, top: `${from.glass.top}px`, width: `${from.glass.width}px`, height: `${from.glass.height}px`, ...from.look },
      { left: `${to.glass.left}px`, top: `${to.glass.top}px`, width: `${to.glass.width}px`, height: `${to.glass.height}px`, ...to.look },
    ], { duration, easing: SPRING }));

    // Inside the glass, as in a tab: the icon moves from where it sits in one shape to where it
    // sits in the other (a row's start, a tile's middle), lifting a little mid-way; the name
    // fades into it as the row draws in (pinned), or out of it as the row opens (unpinned).
    const within = (piece, outer) => ({ left: piece.left - outer.left, top: piece.top - outer.top, width: piece.width, height: piece.height });
    if (from.icon || to.icon) {
      const icon = doc.createElementNS(HTML, "img");
      icon.className = "aether-pin-icon";
      icon.src = iconOf(tab);
      const known = to.icon ?? from.icon;
      const size = Math.min(known.width, known.height, 16) || 16;
      // A shape without an icon (a row with tabs on top, for a page with none): it fades in or out
      // where it would be, at the tab's start.
      const inside = (piece, outer) => piece ? within(piece, outer)
        : { left: within(known, to.icon ? to.glass : from.glass).left, top: outer.height / 2 - size / 2, width: size, height: size };
      const spot = r => { const [cx, cy] = centre(r); return { left: `${cx - size / 2}px`, top: `${cy - size / 2}px` }; };
      Object.assign(icon.style, { width: `${size}px`, height: `${size}px`, ...spot(inside(to.icon, to.glass)) });
      glass.append(icon);
      runs.push(icon.animate([{ ...spot(inside(from.icon, from.glass)), opacity: from.icon ? 1 : 0 },
                              { ...spot(inside(to.icon, to.glass)), opacity: to.icon ? 1 : 0 }], { duration, easing: SPRING }));
      runs.push(icon.animate([{ scale: 1, easing: SWELL }, { scale: 1.2, offset: 0.4, easing: SWELL }, { scale: 1 }], { duration }));
    }
    const named = pinning ? from : to;
    if (named.label && named.font) {
      const label = doc.createElementNS(HTML, "div");
      label.className = "aether-pin-label";
      label.textContent = tab.label;
      label.dir = rtl ? "rtl" : "ltr";
      const at = within(named.label, named.glass);
      Object.assign(label.style, named.font, { lineHeight: `${at.height}px`, height: `${at.height}px`, top: `${at.top}px`, width: `${at.width}px` },
                    rtl ? { right: `${named.glass.width - at.left - at.width}px` } : { left: `${at.left}px` });
      glass.append(label);
      const toward = `${rtl ? 14 : -14}px 0`;
      runs.push(label.animate(pinning
        ? [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: toward, offset: 0.45 }, { opacity: 0, translate: toward }]
        : [{ opacity: 0, translate: toward }, { opacity: 0, translate: toward, offset: 0.4 }, { opacity: 1, translate: "0 0" }],
        { duration, easing: "ease-out" }));
    }

    tabs.append(ghost);
    tab.setAttribute("aether-pin-flying", "");
    const trip = { ghost, tab, runs, end: null };
    trip.end = () => {
      if (!ghost.isConnected) return;
      trips = trips.filter(t => t !== trip);
      tab.removeAttribute("aether-pin-flying");
      // The tab shows again under its stand-in, which melts away over it.
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-out" }).finished.then(() => ghost.remove(), () => ghost.remove());
    };
    trips.push(trip);
    Promise.allSettled(runs.map(run => run.finished)).then(trip.end);
  }

  const animated = firefox => function (tab, ...rest) {
    if (reducedMotion.matches || !tab?.isConnected || tab.hidden) return firefox.call(this, tab, ...rest);
    // A move still under way ends now: its tab shows where it landed.
    for (const trip of [...trips]) {
      trip.runs.forEach(run => run.cancel());
      trip.ghost.remove();
      trip.tab.removeAttribute("aether-pin-flying");
      trips = trips.filter(t => t !== trip);
    }
    const pinning = !tab.pinned;
    const from = measure(tab);
    // The others, where they are on screen now (part way along, if an earlier move hasn't
    // finished), and then without the earlier move, where they land.
    const before = new Map(parts().map(part => [part, part.getBoundingClientRect()]));
    for (const part of before.keys()) {
      for (const running of part.getAnimations()) if (running.id === "aether-pin") running.cancel();
    }
    const result = firefox.call(this, tab, ...rest);
    if (tab.pinned !== pinning || !tab.isConnected) return result; // Firefox didn't move it
    const to = measure(tab);
    const rtl = win.getComputedStyle(tabs).direction === "rtl";
    for (const part of parts()) {
      if (part === tab) continue;
      const a = before.get(part);
      if (!a?.width) continue;
      const b = part.getBoundingClientRect();
      if (!b.width) continue;
      const dx = rtl ? a.right - b.right : a.left - b.left, dy = a.top - b.top;
      const distance = Math.hypot(dx, dy);
      if (distance < 1) continue;
      part.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }],
                   { id: "aether-pin", duration: Math.min(380 + distance * 0.35, 620), easing: SPRING });
    }
    if (from.glass && to.glass) {
      const [ax, ay] = centre(from.glass), [bx, by] = centre(to.glass);
      travel(tab, from, to, Math.min(Math.max(480 + Math.hypot(bx - ax, by - ay) * 0.3, 520), 720), pinning);
    }
    return result;
  };
  gBrowser.pinTab = animated(gBrowser.pinTab);
  gBrowser.unpinTab = animated(gBrowser.unpinTab);
}
