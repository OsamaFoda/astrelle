// Opening a tab is a movement too, the reverse of closing one (scripts/tab-close.mjs): in the
// sidebar the new tab fades in, drifting in from the sidebar's edge to its place, while what's
// under it (tabs, group names, "+ New Tab") glides down to make room, on the tab highlight's
// spring. With tabs on top it fades in and rises a little as Firefox widens it. All of it moving
// and fading, on the graphics card. Not for pinned tabs, a session being restored, the window
// starting, several tabs opening at once, or with reduced motion.
//
// A tab group closing or opening in the sidebar the same way: Firefox hides or shows its tabs at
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
