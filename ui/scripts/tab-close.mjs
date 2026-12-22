// Closing the tab you're on takes you back to the tab you used before it, instead of Firefox's
// choice (the tab that opened it, or the next one in the list); a pane of a split view, to another
// pane of it. An explicit successor set by a
// Firefox feature or an add-on still wins, and if no other tab has ever been used, Firefox
// chooses as usual.
//
// And closing a tab in the sidebar is a movement, as it is with tabs on top: Firefox takes a tab
// there away at once, and the tabs under it jumped up. Now the tab fades out, drifting toward the
// sidebar's edge, while the tabs under it glide up into its place on the tab highlight's spring;
// as they arrive, Firefox takes it away (it waits for a closing tab the same way with tabs on
// top), so nothing jumps. All of it moving and fading, on the graphics card. Not for pinned tabs,
// more than three closing at a time, or with reduced motion: as Firefox, at once.

import { SPRING } from "./tab-lens.mjs";

export function init(win) {
  const gBrowser = win.gBrowser;
  const firefoxChoice = gBrowser._findTabToBlurTo;

  gBrowser._findTabToBlurTo = function (aTab, aExcludeTabs = []) {
    if (!aTab.selected || (aTab.successor && !aExcludeTabs.includes(aTab.successor))) {
      return firefoxChoice.call(this, aTab, aExcludeTabs);
    }
    const exclude = new Set(aExcludeTabs).add(aTab);
    if (win.FirefoxViewHandler?.tab) exclude.add(win.FirefoxViewHandler.tab);

    // When you last looked at a tab: not lastAccessed, which a tab opened in the background gets
    // too. Firefox gives the tabs you haven't looked at yet its start time; they count as unused.
    const lastSeen = tab => tab.lastSeenActive === this.tabContainer.startupTime ? 0 : tab.lastSeenActive;
    // A pane of a split view closing: another pane of it (the one you were on last), as the split
    // view stays on screen.
    const panes = aTab.splitview?.tabs.filter(tab => !exclude.has(tab) && !tab.closing) ?? [];
    if (panes.length) return panes.reduce((a, b) => (lastSeen(b) > lastSeen(a) ? b : a));
    let previous = null;
    for (const tab of this.visibleTabs) {
      if (exclude.has(tab) || tab.closing) continue;
      if (!previous || lastSeen(tab) > lastSeen(previous)) previous = tab;
    }
    return previous && lastSeen(previous) > 0 ? previous : firefoxChoice.call(this, aTab, aExcludeTabs);
  };

  const tabs = gBrowser.tabContainer;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const firefoxRemove = gBrowser.removeTab;
  const firefoxEnd = gBrowser._endRemoveTab;
  const closing = new Map(); // tab → its animations, while it goes

  // Whether a tab's closing was asked to move (a click on its ✕, Ctrl+W), as Firefox asks it.
  gBrowser.removeTab = function (tab, options = {}) {
    if (tab) tab.aetherCloseMoves = options.animate === true;
    const done = firefoxRemove.call(this, tab, options);
    // (With tabs on top Firefox takes a closing tab away once it has shrunk to nothing, which a split
    // view's, an icon in its row, never does: it stayed there for good. It goes as in the sidebar.)
    if (tab?.closing && tab.isConnected && tab.splitview && !tabs.verticalMode && !closing.has(tab)) this._endRemoveTab(tab);
    return done;
  };

  gBrowser._endRemoveTab = function (tab, ...rest) {
    // Asked again (to close at once, or the window's closing): it goes now.
    if (closing.has(tab)) {
      for (const animation of closing.get(tab)) animation.cancel();
      closing.delete(tab);
      return firefoxEnd.call(this, tab, ...rest);
    }
    // (Not when it's the last tab, closing the window or making way for a new one.)
    const [closesWindow, opensTab] = tab?._endRemoveArgs ?? [];
    const moves = tab?.aetherCloseMoves && (tabs.verticalMode || tab.splitview) && !reducedMotion.matches && !tab.pinned
      && !closesWindow && !opensTab && tab.isConnected && tab.checkVisibility() && closing.size < 3;
    if (!moves) return firefoxEnd.call(this, tab, ...rest);
    // (A pane of a split view: its row stays, and what's after its icon there closes up.)
    const animations = tab.splitview ? [...going(tab, false), ...closingUp(tab)] : going(tab);
    closing.set(tab, animations);
    win.setTimeout(() => {
      if (!closing.has(tab)) return; // gone already
      closing.delete(tab);
      // The tabs under it take its place in the list as their glide ends: the same spot.
      firefoxEnd.call(gBrowser, tab, ...rest);
      for (const animation of animations) animation.cancel();
    }, DURATION);
    return undefined;
  };

  // A row of the list going: it fades out, drifting toward the sidebar's edge, while what's under it
  // (tabs, group names, split views as one) glides up to where it starts. Its animations.
  const DURATION = 340;
  function going(row, makeWay = true) {
    const rect = row.getBoundingClientRect();
    const under = !makeWay ? [] : [...new Set([...tabs.querySelectorAll(".tabbrowser-tab:not([pinned]), .tab-group-label-container")]
      .map(el => el.closest("tab-split-view-wrapper") ?? el))]
      .filter(el => el !== row && !closing.has(el) && el.checkVisibility() && el.getBoundingClientRect().top >= rect.bottom - 1);
    const distance = under.length ? Math.min(...under.map(el => el.getBoundingClientRect().top)) - rect.top : 0;
    return [
      row.animate([{ opacity: 0, translate: `${-14 * (win.RTL_UI ? -1 : 1)}px 0`, scale: "0.96" }],
        { duration: 180, easing: "ease-in", fill: "forwards" }),
      // Added to any other glide they're in (a pinned tab's, a workspace's), not in place of it.
      ...under.map(el => el.animate([{ translate: `0 ${-distance}px` }], { duration: DURATION, easing: SPRING, fill: "forwards", composite: "add" })),
    ];
  }

  // In a split view's row, the icons and the name after a closing page's icon glide to where it was.
  function closingUp(tab) {
    const at = tab.getBoundingClientRect(), rtl = win.RTL_UI;
    const after = [...tab.splitview.querySelectorAll(":scope > .tabbrowser-tab, .aether-split-name")]
      .filter(el => el !== tab && !closing.has(el) && el.checkVisibility())
      .map(el => [el, el.getBoundingClientRect()])
      .filter(([, r]) => (rtl ? r.right <= at.left + 1 : r.left >= at.right - 1));
    if (!after.length) return [];
    const by = rtl ? at.right - Math.max(...after.map(([, r]) => r.right)) : at.left - Math.min(...after.map(([, r]) => r.left));
    return after.map(([el]) => el.animate([{ translate: `${by}px 0` }], { duration: DURATION, easing: SPRING, fill: "forwards", composite: "add" }));
  }

  // A split view's row closing whole (its ✕, a middle click: scripts/split-view.mjs) goes the same
  // way, as one; as what's under it arrives, `close` closes its pages, at once.
  win.aetherCloseRow = (row, close) => {
    if (!tabs.verticalMode || reducedMotion.matches || !row.checkVisibility() || closing.size >= 3) return close();
    const animations = going(row);
    win.setTimeout(() => {
      close();
      for (const animation of animations) animation.cancel();
    }, DURATION);
  };
}
