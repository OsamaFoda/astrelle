// Pinning a tab, or unpinning it, is one movement. Firefox moves it at once (into the pinned tiles,
// or back into the list) and the tabs around it jumped. Now a stand-in makes the trip over the tab
// list: the tab's glass, in its new shape, stretched at the start to the shape it had and
// relaxing into the new one as it flies (as the tab highlight does between a tile and a row); its
// icon gliding from where it sat to where it sits, lifting a little mid-way; its name fading
// into the icon (pinned) or out of it (unpinned). The tabs it passes glide aside, all on the tab
// highlight's spring, and the tab shows again where it lands. Several pinned or unpinned together
// go together. In the sidebar and with tabs on top. Only moving, stretching and fading, on the
// graphics card (motion.mjs). Not while a session is restored or the window is starting, nor for
// a tab out of sight at either end (it fades in where it lands); at once with reduced motion.

import { SPRING, SWELL, glideTime } from "./tab-lens.mjs";

const HTML = "http://www.w3.org/1999/xhtml";
const DEFAULT_ICON = "chrome://global/skin/icons/defaultFavicon.svg";

export function init(win) {
  const doc = win.document;
  const gBrowser = win.gBrowser;
  const tabs = gBrowser.tabContainer;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  // (A split view's tabs move as one, with their row.)
  const parts = () => [...new Set([...tabs.querySelectorAll(".tabbrowser-tab:not([hidden]), .tab-group-label-container")]
    .map(el => el.closest("tab-split-view-wrapper") ?? el))];
  const trips = new Map(); // tab -> its stand-in's trip
  let quiet = 0;   // restoring a session: no movement
  let inside = 0;  // a move of several under way: Firefox's pinTab calls within it are part of it

  const rel = r => {
    const box = tabs.getBoundingClientRect();
    return { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height };
  };
  const at = el => {
    const r = el?.getBoundingClientRect();
    return r?.width ? rel(r) : null;
  };
  const centre = r => [r.left + r.width / 2, r.top + r.height / 2];
  const place = (el, r) => Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const rtl = () => win.getComputedStyle(tabs).direction === "rtl";

  // The tab's pieces as they are now, against the tab list (where the stand-in travels).
  function measure(tab) {
    const glass = tab.querySelector(".tab-background");
    const look = win.getComputedStyle(glass);
    const label = tab.querySelector(".tab-label");
    const labelLook = label && win.getComputedStyle(label);
    // A tab with no glass of its own (not selected or hovered) travels in the hover glass, so it
    // doesn't cross the other tabs as a bare icon and name.
    const bare = look.backgroundImage === "none" && /rgba\(0, 0, 0, 0\)|transparent/.test(look.backgroundColor);
    return {
      glass: at(glass), icon: at(tab.querySelector(".tab-icon-stack")), label: at(tab.querySelector(".tab-label-container")),
      look: {
        backgroundColor: bare ? win.getComputedStyle(tabs).getPropertyValue("--aether-glass-hover").trim() || "rgba(128, 128, 128, 0.15)" : look.backgroundColor,
        backgroundImage: look.backgroundImage, boxShadow: look.boxShadow, borderRadius: look.borderRadius,
      },
      font: labelLook && { fontFamily: labelLook.fontFamily, fontSize: labelLook.fontSize, fontWeight: labelLook.fontWeight, color: labelLook.color },
    };
  }

  // Whether the tab is in sight in the box it sits in (the pinned tiles, or the list, which can be
  // scrolled): a trip to or from somewhere out of sight would end or start nowhere you can see.
  function inSight(tab) {
    const r = tab.getBoundingClientRect();
    const box = tab.closest("arrowscrollbox")?.scrollbox?.getBoundingClientRect();
    return !!r.width && (!box || (r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= box.left - 1 && r.right <= box.right + 1));
  }

  // The tab's own icon, copied with what it was loaded with (so nothing loads again, or otherwise).
  function iconOf(tab) {
    const own = tab.querySelector(".tab-icon-image");
    const icon = own ? own.cloneNode(false) : doc.createElementNS(HTML, "img");
    icon.removeAttribute("id");
    icon.className = "aether-pin-icon";
    // No picture of its own: Firefox draws its icon (the default one, or Astrelle's star) with CSS.
    if (!icon.getAttribute("src")) {
      const drawn = own && win.getComputedStyle(own).content;
      icon.style.content = drawn?.startsWith("url(") ? drawn : `url("${DEFAULT_ICON}")`;
    }
    return icon;
  }

  function travel(tab, from, to, pinning) {
    const right = rtl();
    const [fx, fy] = centre(from.glass), [tx, ty] = centre(to.glass);
    const shift = `${fx - tx}px ${fy - ty}px`;
    const duration = Math.min(Math.max(480 + Math.hypot(fx - tx, fy - ty) * 0.3, 520), 720);
    const ghost = doc.createElementNS(HTML, "div");
    ghost.className = "aether-pin-ghost";
    const runs = [];

    // The glass in its new shape, stretched to the old one at the start.
    const glass = doc.createElementNS(HTML, "div");
    glass.className = "aether-pin-glass";
    place(glass, to.glass);
    Object.assign(glass.style, to.look);
    ghost.append(glass);
    runs.push(glass.animate([{ translate: shift, scale: `${from.glass.width / to.glass.width} ${from.glass.height / to.glass.height}` },
                             { translate: "0 0", scale: "1 1" }], { duration, easing: SPRING }));

    // The icon, from where it sat to where it sits. A shape without one (a row with tabs on top,
    // for a page with none) has it fade in or out at the tab's start.
    if (from.icon || to.icon) {
      const known = to.icon ?? from.icon, knownGlass = to.icon ? to.glass : from.glass;
      const size = Math.min(known.width, known.height, 16) || 16;
      const start = right ? knownGlass.left + knownGlass.width - (known.left + known.width) : known.left - knownGlass.left;
      const spot = (icon, outer) => icon ? centre(icon)
        : [right ? outer.left + outer.width - start - size / 2 : outer.left + start + size / 2, outer.top + outer.height / 2];
      const [ax, ay] = spot(from.icon, from.glass), [bx, by] = spot(to.icon, to.glass);
      const icon = iconOf(tab);
      place(icon, { left: bx - size / 2, top: by - size / 2, width: size, height: size });
      ghost.append(icon);
      runs.push(icon.animate([{ translate: `${ax - bx}px ${ay - by}px`, opacity: from.icon ? 1 : 0 },
                              { translate: "0 0", opacity: to.icon ? 1 : 0 }], { duration, easing: SPRING }));
      runs.push(icon.animate([{ scale: 1, easing: SWELL }, { scale: 1.2, offset: 0.4, easing: SWELL }, { scale: 1 }], { duration }));
    }

    // The name rides with the glass, fading into the icon early (pinned), or out of it late.
    const named = pinning ? from : to;
    if (named.label && named.font) {
      const label = doc.createElementNS(HTML, "div");
      label.className = "aether-pin-label";
      label.textContent = tab.label;
      label.dir = right ? "rtl" : "ltr";
      place(label, named.label);
      Object.assign(label.style, named.font, { lineHeight: `${named.label.height}px` });
      ghost.append(label);
      const along = pinning ? [{ translate: "0 0" }, { translate: `${tx - fx}px ${ty - fy}px` }] : [{ translate: shift }, { translate: "0 0" }];
      runs.push(label.animate(along, { duration, easing: SPRING }));
      runs.push(label.animate(pinning ? [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }]
                                      : [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration }));
    }

    tabs.append(ghost);
    tab.setAttribute("aether-pin-flying", "");
    let melt = null;
    const trip = {
      // Where the stand-in is on screen now, for a move that starts before this one ends.
      now: () => ({ ...from, glass: at(glass), icon: at(ghost.querySelector(".aether-pin-icon")) ?? from.icon,
                    label: at(ghost.querySelector(".aether-pin-label")) ?? from.label }),
      cancel: () => {
        runs.forEach(run => run.cancel());
        melt?.cancel();
        ghost.remove();
        // The tab shows only if no newer trip of its own has it unseen.
        if (trips.get(tab) === trip) {
          trips.delete(tab);
          tab.removeAttribute("aether-pin-flying");
        }
      },
    };
    trips.set(tab, trip);
    Promise.allSettled(runs.map(run => run.finished)).then(() => {
      if (trips.get(tab) !== trip || !ghost.isConnected) return;
      // The tab shows again under its stand-in, which melts away over it.
      tab.removeAttribute("aether-pin-flying");
      melt = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-out" });
      melt.finished.then(() => trip.cancel(), () => {});
    });
  }

  // The part of the list in sight: a glide there is seen; one out of sight would only cost.
  const sight = () => tabs.arrowScrollbox?.scrollbox?.getBoundingClientRect() ?? tabs.getBoundingClientRect();
  const seen = (r, box) => !!r.width && r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right;

  // Pins or unpins `moving` (by `firefox`), each from where it is to where it goes. Tabs still on
  // their way from an earlier move go on, from where they are, to where they now go.
  function move(moving, firefox) {
    moving = moving.filter(tab => tab?.isConnected && !tab.hidden);
    if (inside || quiet || reducedMotion.matches || !moving.length || !win.gBrowserInit?.delayedStartupFinished) return firefox();
    const travelling = [...new Set([...moving, ...trips.keys()])].filter(tab => tab.isConnected && !tab.hidden);
    const was = new Map(travelling.map(tab => [tab, {
      pinned: tab.pinned, moved: moving.includes(tab), seen: trips.has(tab) || inSight(tab), from: trips.get(tab)?.now() ?? measure(tab),
    }]));
    travelling.forEach(tab => trips.get(tab)?.cancel());
    // The others, where they are on screen now (part way along, if an earlier move hasn't
    // finished), and then without the earlier move, where they land.
    const box = sight();
    const before = new Map(parts().filter(part => !was.has(part)).map(part => [part, part.getBoundingClientRect()]));
    for (const part of before.keys()) {
      for (const running of part.getAnimations()) if (running.id === "aether-pin") running.cancel();
    }
    inside++;
    let result;
    try {
      result = firefox();
    } finally {
      inside--;
    }
    const right = rtl();
    const after = sight();
    for (const part of parts()) {
      const a = before.get(part);
      if (!a?.width) continue;
      const b = part.getBoundingClientRect();
      if (!b.width || (!seen(a, box) && !seen(b, after))) continue;
      const dx = right ? a.right - b.right : a.left - b.left, dy = a.top - b.top;
      const distance = Math.hypot(dx, dy);
      if (distance < 1) continue;
      // Added to any other glide it's in (a tab closing above it, a workspace's), not in place of it.
      part.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }],
                   { id: "aether-pin", duration: glideTime(distance), easing: SPRING, composite: "add" });
    }
    for (const [tab, { pinned, moved, seen: wasSeen, from }] of was) {
      if ((moved && tab.pinned === pinned) || !tab.isConnected || tab.hidden) continue; // not moved after all
      const to = measure(tab);
      if (wasSeen && inSight(tab) && from.glass && to.glass) travel(tab, from, to, tab.pinned);
      else if (inSight(tab)) tab.animate([{ opacity: 0 }, { opacity: 1 }], { id: "aether-pin", duration: 260, easing: "ease-out" });
    }
    return result;
  }

  for (const [name, many] of [["pinTab", false], ["unpinTab", false], ["pinMultiSelectedTabs", true], ["unpinMultiSelectedTabs", true]]) {
    const firefox = gBrowser[name];
    if (typeof firefox !== "function") continue;
    const pins = !name.startsWith("un");
    gBrowser[name] = function (...args) {
      // Only tabs it changes (Firefox's session restore asks for every tab, pinned or not).
      const moving = (many ? this.selectedTabs : [args[0]]).filter(tab => tab && tab.pinned !== pins && tab !== win.FirefoxViewHandler?.tab);
      return moving.length ? move(moving, () => firefox.apply(this, args)) : firefox.apply(this, args);
    };
  }
  // A session restored makes and pins its tabs as it goes: no movement for that.
  for (const name of ["createTabsForSessionRestore", "createTabsFromSessionData"]) {
    const restore = gBrowser[name];
    if (typeof restore !== "function") continue;
    gBrowser[name] = function (...args) {
      quiet++;
      try {
        return restore.apply(this, args);
      } finally {
        quiet--;
      }
    };
  }
  // A tab closed, or put away with its workspace, mid-way: its stand-in goes with it.
  for (const type of ["TabClose", "TabHide"]) tabs.addEventListener(type, event => trips.get(event.target)?.cancel());
}
