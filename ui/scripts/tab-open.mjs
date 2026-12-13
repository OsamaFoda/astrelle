// Opening a tab is a movement too, the reverse of closing one (scripts/tab-close.mjs): in the
// sidebar the new tab fades in, drifting in from the sidebar's edge to its place, while what's
// under it (tabs, group names, "+ New Tab") glides down to make room, on the tab highlight's
// spring. With tabs on top it fades in and rises a little as Firefox widens it. All of it moving
// and fading, on the graphics card. Not for pinned tabs, a session being restored, the window
// starting, several tabs opening at once, or with reduced motion.
//
// Switching tabs, the page settles in (below). A tab group closing or opening in the sidebar the same way: Firefox hides or shows its tabs at
// once, and what's under it glides up or down into place (with tabs on top, Firefox narrows and
// widens them itself); an opened group's tabs fade in as the rest slides off them.

import { SPRING } from "./tab-lens.mjs";

export function init(win) {
  const gBrowser = win.gBrowser;
  const tabs = gBrowser.tabContainer;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");

  // A session restored makes its tabs as it goes: no movement for that.
  let quiet = 0;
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

  let burst = 0; // tabs opened in this moment: several at once (a folder of bookmarks) don't move
  tabs.addEventListener("TabOpen", event => {
    const tab = event.target;
    burst++;
    win.setTimeout(() => burst--, 150);
    if (quiet || burst > 2 || reducedMotion.matches || tab.pinned || !win.gBrowserInit?.delayedStartupFinished) return;
    if (!tabs.verticalMode) {
      tab.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }],
        { duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" });
      return;
    }
    // Measured just before the next frame is drawn: once Firefox has put it in its place in the
    // list (it says it opened before that), and still before anything is seen to jump.
    win.requestAnimationFrame(() => slideIn(tab));
  });

  function slideIn(tab) {
    if (!tab.isConnected) return;
    // Opened into a split view (a pane added): it fades in where it is; the split view's own shape
    // makes room for it, not the tabs under it.
    if (tab.splitview) {
      tab.animate([{ opacity: 0, scale: "0.96" }, { opacity: 1, scale: "1" }], { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" });
      return;
    }
    const rect = tab.getBoundingClientRect();
    // (Firefox may open it at no height and grow it: then its neighbour's is the height it takes.)
    const neighbour = tab.previousElementSibling ?? tab.nextElementSibling;
    const height = rect.height || neighbour?.getBoundingClientRect().height || 0;
    if (!height) return;
    const under = listedUnder(rect.top + rect.height - 1).filter(el => el !== tab);
    tab.animate([{ opacity: 0, translate: `${-14 * (win.RTL_UI ? -1 : 1)}px 0`, scale: "0.96" }, { opacity: 1, translate: "0 0", scale: "1" }],
      { duration: 280, delay: 40, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "backwards" });
    // Added to any other glide they're in (a pinned tab's, a workspace's), not in place of it.
    for (const el of under) el.animate([{ translate: `0 ${-height}px` }, { translate: "0 0" }], { duration: 340, easing: SPRING, composite: "add" });
  }

  // What the sidebar lists from a height down: tabs (a split view's as one), group names and
  // "+ New Tab".
  function listedUnder(top) {
    const newTab = win.document.getElementById("vertical-tabs-newtab-button");
    return [...new Set([...tabs.querySelectorAll(".tabbrowser-tab:not([pinned]), .tab-group-label-container"), newTab]
      .map(el => el?.closest("tab-split-view-wrapper") ?? el))]
      .filter(el => el && el.checkVisibility() && el.getBoundingClientRect().top >= top);
  }

  // Switching tabs: the page you switch to settles in, coming a little way from the side of the
  // list the tab is on (below, from below; above, from above) as it fades up, once Firefox shows
  // it; to a split view (a pinned one's tile, say), each of its pages, one after another. Not
  // between the pages of one split view, nor for the window's own switches as it starts.
  // (Which tab it comes from, as each is chosen; when, as Firefox shows it, which it doesn't
  // always say it has: between the pages of a split view, say. A moment later then.)
  let current = gBrowser.selectedTab, token = 0;
  tabs.addEventListener("TabSelect", () => {
    const tab = gBrowser.selectedTab, was = current;
    current = tab;
    if (!tab || tab === was || !was?.isConnected || quiet || reducedMotion.matches || !win.gBrowserInit?.delayedStartupFinished) return;
    if (tab.splitview && tab.splitview === was.splitview) return;
    const mine = ++token;
    const settle = () => {
      win.removeEventListener("TabSwitchDone", settle);
      if (mine !== token || !tab.selected) return;
      token++;
      const below = gBrowser.tabs.indexOf(tab) > gBrowser.tabs.indexOf(was);
      const [x, y] = tabs.verticalMode ? [0, below ? 14 : -14] : [(below ? 14 : -14) * (win.RTL_UI ? -1 : 1), 0];
      (tab.splitview?.tabs ?? [tab]).forEach((page, i) => win.document.getElementById(page.linkedPanel)?.animate(
        [{ opacity: 0.55, translate: `${x}px ${y}px` }, { opacity: 1, translate: "0 0" }],
        { duration: 260, delay: i * 45, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "backwards" }));
    };
    win.addEventListener("TabSwitchDone", settle);
    win.setTimeout(settle, 150);
  });

  const Group = win.customElements.get("tab-group");
  const collapsed = Group && Object.getOwnPropertyDescriptor(Group.prototype, "collapsed");
  if (!collapsed?.set) return;
  Object.defineProperty(Group.prototype, "collapsed", {
    ...collapsed,
    set(value) {
      const label = this.querySelector(".tab-group-label-container");
      if (!!value === this.collapsed || !tabs.verticalMode || reducedMotion.matches || !label?.checkVisibility()) {
        collapsed.set.call(this, value);
        return;
      }
      const from = new Map(listedUnder(label.getBoundingClientRect().bottom - 1)
        .filter(el => !this.contains(el)).map(el => [el, el.getBoundingClientRect().top]));
      const shown = new Set(this.tabs.filter(tab => tab.checkVisibility()));
      collapsed.set.call(this, value);
      for (const [el, top] of from) {
        const by = top - el.getBoundingClientRect().top;
        if (Math.abs(by) >= 1) el.animate([{ translate: `0 ${by}px` }, { translate: "0 0" }], { duration: 340, easing: SPRING, composite: "add" });
      }
      for (const tab of this.tabs) {
        if (!shown.has(tab) && tab.checkVisibility()) tab.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 60, easing: "ease-out", fill: "backwards" });
      }
    },
  });
}
