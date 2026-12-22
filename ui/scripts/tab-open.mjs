// Opening a tab is a movement too, the reverse of closing one (scripts/tab-close.mjs): in the
// sidebar the new tab fades in, drifting in from the sidebar's edge to its place, while what's
// under it (tabs, group names, "+ New Tab") glides down to make room, on the tab highlight's
// spring. With tabs on top it fades in and rises a little as Firefox widens it. All of it moving
// and fading, on the graphics card. Not for pinned tabs, a session being restored, the window
// starting, several tabs opening at once, or with reduced motion.
//
// Switching tabs, the old page stays till the new one is ready (below). A tab group closing or opening in the sidebar the same way: Firefox hides or shows its tabs at
// once, and what's under it glides up or down into place (with tabs on top, Firefox narrows and
// widens them itself); an opened group's tabs fade in as the rest slides off them.

import { SPRING } from "./tab-lens.mjs";

// The pages left as you switch, kept under the new ones (below), go on being drawn till they've
// gone: Firefox stops drawing a tab's page the moment you leave it (a split view's, a print
// preview's and a picture-in-picture page it keeps drawing, by asking this).
const dissolving = new WeakSet();
// The new page comes in at once, whole: faded in, both pages were drawn anew on every frame of the
// fade, whole (on a screen of twice the density, five to twelve screens' worth of pixels a frame,
// for a fifth of a second), and the tab highlight on its way missed frames just then.
const UNSEEN = 1500; // ms at most a page switched to is held unseen (it's shown well before)
let kept = false;
function keepDrawing() {
  if (kept) return;
  kept = true;
  try {
    const { AsyncTabSwitcher } = ChromeUtils.importESModule("moz-src:///browser/components/tabbrowser/AsyncTabSwitcher.sys.mjs");
    const should = AsyncTabSwitcher.prototype.shouldDeactivateDocShell;
    AsyncTabSwitcher.prototype.shouldDeactivateDocShell = function (browser) {
      return !dissolving.has(browser) && should.call(this, browser);
    };
  } catch {} // (moved, in another Firefox: the old page goes at once, as before)
}
// In the page: says once it has drawn (the frame after the one it's in).
function pageSide() {
  addMessageListener("Astrelle:Drawn?", ({ data }) => {
    content.requestAnimationFrame(() => content.requestAnimationFrame(() => sendAsyncMessage("Astrelle:Drawn", data)));
  });
}
let listening = false;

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
        { duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", id: "aether-tab-open" });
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
      { duration: 280, delay: 40, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "backwards", id: "aether-tab-open" });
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

  // Switching tabs, the page you were on stays, under the new one, until that one has drawn, and
  // the new one then shows, at once (UNSEEN, above). Nothing moves, so two pages alike
  // (two new tabs) show no change at all (the new page used to come a little way from the side of
  // the list its tab was on: between two alike, a jump), and nothing is ever blank (Firefox shows
  // some pages before they've drawn, a split view's always, and the space was empty till they had).
  // To and from a split view (a pinned one's tile, say) the same, all its pages at once. Not between
  // the pages of one split view, nor for a tab closing or the window's own switches as it starts.
  // (From one split view to another, its pages can't stay: they'd share the row with the new ones.
  // The new ones come in by themselves.)
  const doc = win.document;
  keepDrawing();
  win.windowUtils.loadSheetUsingURIString("chrome://aether/content/styles/agent.css", win.windowUtils.AGENT_SHEET);
  if (!listening) {
    listening = true;
    Services.mm.loadFrameScript("data:application/javascript;charset=utf-8," + encodeURIComponent(`(${pageSide})();`), true);
  }
  const drawn = new Map();
  win.messageManager.addMessageListener("Astrelle:Drawn", ({ data }) => drawn.get(data)?.());
  const panelsOf = tab => (tab.splitview?.tabs ?? [tab]).map(t => doc.getElementById(t.linkedPanel)).filter(Boolean);
  let current = gBrowser.selectedTab, running = null, asks = 0;
  // Asks the page in `browser` to say once it has drawn (the frame after it's drawn in), and calls
  // `answered` then. A page still loading (a new tab's, opening) is asked once it has loaded: asked
  // before, the question went with the page that heard it, never answered, and what waited for it
  // waited the most it may (a second new tab's page came 0.4 s late). One drawn with the window
  // itself (Astrelle's own, a new tab's) has drawn the frame after it's loaded. The questions asked
  // are added to `asked`.
  const askDrawn = (browser, answered, asked = []) => {
    const tab = gBrowser.getTabForBrowser(browser);
    const ask = () => {
      if (!browser.isRemoteBrowser) return win.requestAnimationFrame(() => win.requestAnimationFrame(answered));
      const mm = browser.messageManager;
      if (!mm) return answered();
      const id = `${++asks}`;
      asked.push(id);
      drawn.set(id, () => {
        drawn.delete(id);
        answered();
      });
      mm.sendAsyncMessage("Astrelle:Drawn?", id);
    };
    if (!tab?.hasAttribute("busy")) return ask();
    const loaded = new win.MutationObserver(() => {
      if (tab.hasAttribute("busy")) return;
      loaded.disconnect();
      ask();
    });
    loaded.observe(tab, { attributes: true, attributeFilter: ["busy"] });
  };
  // Once each of `browsers` has drawn, `most` ms on at the latest: a split view's pages, laid out
  // anew, for pictures of them at their new sizes to be taken (scripts/pane-stage.mjs).
  win.aetherWhenDrawn = (browsers, most = 150) => new Promise(resolve => {
    const all = browsers.filter(Boolean);
    let waiting = all.length;
    const timer = win.setTimeout(resolve, most);
    for (const browser of all) {
      askDrawn(browser, () => {
        if (--waiting > 0) return;
        win.clearTimeout(timer);
        resolve();
      });
    }
    if (!waiting) resolve();
  });
  // The old pages go (and stop being drawn).
  const putAway = panels => {
    for (const panel of panels) {
      panel.classList.remove("aether-going");
      const browser = panel.querySelector("browser");
      if (!browser) continue;
      dissolving.delete(browser);
      browser.docShellIsActive = gBrowser.shouldActivateDocShell(browser);
    }
  };
  // Pages switched to, held unseen: panel → its hold.
  const holds = new Map();
  const hold = panel => {
    holds.get(panel)?.cancel();
    holds.set(panel, panel.animate({ opacity: [0, 0] }, UNSEEN));
  };
  // Let go of: shown, or hidden by Firefox as tabs you've left.
  const letGo = () => {
    for (const held of holds.values()) held.cancel();
    holds.clear();
  };
  // Done: the new pages are shown, whole, and the old ones put away, in the same frame. (Kept under
  // a new page shown, an old one was drawn again on every frame till it went: the new one's hold on
  // its opacity, kept till then, kept it from being seen as covering it.) Or (`keep`: switched
  // again before the new ones had come in) those are left out, still unseen till Firefox hides
  // them, and the old ones stay, still showing, for the next to come in over. (Done at once then, a
  // page that hadn't drawn yet, or hadn't its glass under compact mode's sidebar, was shown as it
  // was, again and again, opening tabs quickly.) The pages kept.
  const end = (keep = false) => {
    if (!running) return [];
    const { going, coming, asked, timer } = running;
    running = null;
    win.clearTimeout(timer);
    for (const id of asked) drawn.delete(id);
    for (const panel of coming) panel.classList.remove("aether-coming");
    if (keep) return going.filter(panel => panel.isConnected);
    letGo();
    putAway(going);
    win.dispatchEvent(new win.CustomEvent("AstrelleDissolved"));
    return [];
  };
  tabs.addEventListener("TabSelect", () => {
    const tab = gBrowser.selectedTab, was = current;
    current = tab;
    // (Switched again before the new pages had come in: from the pages still showing.)
    const showing = end(true);
    const stop = () => {
      letGo();
      putAway(showing);
      if (showing.length) win.dispatchEvent(new win.CustomEvent("AstrelleDissolved"));
    };
    if (!tab || tab === was || !was?.isConnected || was.closing || quiet || !win.gBrowserInit?.delayedStartupFinished) return stop();
    if (tab.splitview && tab.splitview === was.splitview) return stop();
    const going = showing.length ? showing : was.splitview && tab.splitview ? [] : panelsOf(was);
    const coming = panelsOf(tab);
    if (coming.some(panel => going.includes(panel))) return stop();
    // The new pages, unseen till they've all drawn (400 ms at most), then shown.
    for (const panel of coming) hold(panel);
    for (const panel of going) {
      panel.classList.add("aether-going");
      const browser = panel.querySelector("browser");
      if (browser) dissolving.add(browser);
    }
    for (const panel of coming) panel.classList.add("aether-coming");
    const mine = running = { going, coming, asked: [], timer: 0 };
    let waiting = coming.length;
    const go = async () => {
      if (running !== mine || mine.went) return;
      mine.went = true;
      win.clearTimeout(mine.timer);
      // (Under compact mode's sidebar, once each has its glass there too: scripts/hover-glass.mjs.)
      await win.aetherGlassDrawn?.(coming.map(panel => panel.querySelector("browser")).filter(Boolean));
      if (running === mine) end();
    };
    mine.timer = win.setTimeout(go, 400);
    for (const panel of coming) {
      const browser = panel.querySelector("browser");
      if (!browser) {
        waiting--;
        continue;
      }
      askDrawn(browser, () => --waiting <= 0 && go(), mine.asked);
    }
    if (waiting <= 0) go();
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
