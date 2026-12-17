// Dragging tabs: where they're let go of, smoother, and into and out of split views
// (scripts/split-view.mjs).
//
// Smoother: on Linux Firefox drags a small window with a picture of the page under the pointer,
// which trails behind it on Wayland; here there's no picture: the tab itself moves with the pointer
// in the list, as Firefox moves it. And the tab highlight's slide to a tab you've just clicked
// (scripts/tab-lens.mjs) stops when you start dragging it, instead of sliding on behind it.
//
// Split views, one row in the list each (scripts/split-view.mjs): dragged by one of its pages'
// icons, that page, and dropped outside it, it leaves it (the others stay together); by the rest of
// the row (or Shift-dragged), the whole split view, as Firefox does, and over the pinned tabs, it's
// pinned. A tab dropped onto a split view's row (or a pinned one's tile) joins it as one more pane,
// up to four. Tab groups are Firefox's own: a tab dragged into one joins it, and out of it, leaves
// it.

const { AppConstants } = ChromeUtils.importESModule("resource://gre/modules/AppConstants.sys.mjs");

const TAB_DROP_TYPE = "application/x-moz-tabbrowser-tab";
const MOST = 4;

export function init(win) {
  const { gBrowser } = win;
  const tabs = gBrowser.tabContainer;
  const doc = win.document;

  // Firefox keeps a dragged tab between the top of the list and its "+ New Tab" (the list's end);
  // Astrelle can have that at the top (scripts/new-tab-position.mjs), and a dragged tab was then
  // held up at the top, over the pinned tabs, and pinned when let go. While it works out where a
  // dragged tab goes, it's given an end of the list at the end: a marker of no size after it.
  const end = doc.createXULElement("box");
  end.id = "aether-tabs-end";
  tabs.arrowScrollbox.after(end);
  // (Where Firefox works out a dragged tab's place: moving a tab, moving a pinned one, and making
  // room for it as it's lifted.)
  const dnd = tabs.tabDragAndDrop;
  for (const name of ["_animateTabMove", "_animateExpandedPinnedTabMove", "_updateTabStylesOnDrag"]) {
    const firefoxWay = dnd[name];
    if (typeof firefoxWay !== "function") continue;
    dnd[name] = function (...args) {
      if (!doc.documentElement.hasAttribute("aether-newtabs-top")) return firefoxWay.apply(this, args);
      const real = doc.getElementById;
      doc.getElementById = function (id) {
        return id === "tabbrowser-arrowscrollbox-periphery" ? end : real.call(this, id);
      };
      try {
        return firefoxWay.apply(this, args);
      } finally {
        doc.getElementById = real;
      }
    };
  }

  // What's under the pointer, as an element (a drag can start on a tab's text).
  const at = event => {
    const node = event.target;
    return node?.nodeType === 1 ? node : node?.parentElement ?? null;
  };
  const dragged = event => {
    const dt = event.dataTransfer;
    return dt?.mozTypesAt(0)[0] === TAB_DROP_TYPE ? dt.mozGetDataAt(TAB_DROP_TYPE, 0) : null;
  };
  // The split view a drop over this point would join: over the middle of its row (above or below
  // that is a move between tabs, as always).
  const splitUnder = event => {
    // (A pinned split view's tile, anywhere on it, stands for it.)
    const tile = at(event)?.closest(".aether-pinned-split");
    if (tile) return tile.aetherSplit?.isConnected && tile.aetherSplit.tabs.length < MOST ? tile.aetherSplit : null;
    const sv = at(event)?.closest("tab-split-view-wrapper");
    if (!sv || sv.hasAttribute("aether-pinned") || sv.tabs.length >= MOST) return null;
    const box = sv.getBoundingClientRect();
    const y = (event.clientY - box.top) / box.height, x = (event.clientX - box.left) / box.width;
    const inside = tabs.verticalMode ? y > 0.25 && y < 0.75 : x > 0.2 && x < 0.8;
    return inside ? sv : null;
  };
  // Takes a tab out of its split view, leaving the others together (two left: a split view still;
  // one: a tab on its own).
  const leave = tab => {
    const sv = tab.splitview;
    if (!sv) return;
    const rest = sv.tabs.filter(t => t !== tab);
    sv.unsplitTabs("menu_separate");
    // (Not a split view made anew: its panes' bars don't show themselves, scripts/split-view.mjs.)
    if (rest.length >= 2) gBrowser.addTabSplitView(rest, { insertBefore: rest[0], aetherQuiet: true });
  };

  // Starting: a page's icon on a split view's row is that page; and the highlight stopped, no picture.
  tabs.addEventListener("dragstart", event => {
    const tab = at(event)?.closest("tab");
    if (!tab || tab.pinned || !tab.splitview || event.shiftKey || tabs._isCustomizing) return;
    event.stopPropagation();
    tabs.tabDragAndDrop.startTabDrag(event, tab);
  }, true);
  let blank = null; // a picture of nothing
  tabs.addEventListener("dragstart", event => {
    const tab = dragged(event);
    if (!tab) return;
    for (const animation of tab.querySelector(".tab-background")?.getAnimations() ?? []) animation.finish();
    // On Linux, no picture under the pointer: the tab itself moves with it in the list.
    if (AppConstants.platform === "linux" && (tab.localName === "tab" || tab.localName === "tab-split-view-wrapper")) {
      blank ??= Object.assign(doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas"), { width: 1, height: 1 });
      event.dataTransfer.setDragImage(blank, 0, 0);
    }
  });

  // Over a split view's row: it lights up, ready to take the tab.
  let lit = null;
  // (A pinned one's tile lights up instead.)
  const shown = sv => (sv?.hasAttribute("aether-pinned") ? doc.querySelector(".aether-pinned-split") && [...doc.querySelectorAll(".aether-pinned-split")].find(t => t.aetherSplit === sv) : sv);
  const light = sv => {
    if (lit === sv) return;
    shown(lit)?.removeAttribute("aether-drop-into");
    lit = sv;
    shown(lit)?.setAttribute("aether-drop-into", "");
  };
  tabs.addEventListener("dragover", event => {
    const tab = dragged(event);
    const sv = tab && tab.localName === "tab" && !tab.pinned ? splitUnder(event) : null;
    light(sv && tab.splitview !== sv ? sv : null);
    if (lit) {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      tabs.tabDragAndDrop._tabDropIndicator && (tabs.tabDragAndDrop._tabDropIndicator.hidden = true);
    }
  }, true);
  tabs.addEventListener("dragleave", event => {
    if (!tabs.contains(event.relatedTarget)) light(null);
  }, true);
  tabs.addEventListener("dragend", () => light(null), true);

  tabs.addEventListener("drop", event => {
    const tab = dragged(event);
    // A whole split view let go of over the pinned tabs: pinned, as a tab there is.
    if (tab?.localName === "tab-split-view-wrapper" && at(event)?.closest("#pinned-tabs-container, #aether-pinned-splits, #pinned-drop-indicator")) {
      event.preventDefault();
      event.stopPropagation();
      light(null);
      tabs.tabDragAndDrop.finishAnimateTabMove?.();
      if (tab.tabs[0]) gBrowser.pinTab(tab.tabs[0]);
      return;
    }
    if (!tab || tab.localName !== "tab") return light(null);
    const into = lit;
    light(null);
    if (into && tab.splitview !== into) {
      // Into that split view, as one more pane.
      event.preventDefault();
      event.stopPropagation();
      // (Firefox tidies up after the drag when it ends, as after any drop.)
      leave(tab);
      win.aetherSplitView?.addToSplit(into, tab);
      return;
    }
    // Out of its split view: dropped anywhere but on it, it leaves it and goes where it's dropped,
    // before or after what's under the pointer (put there here: Firefox would place it by the
    // list as it was, with the split view whole).
    const sv = tab.splitview;
    if (!sv || at(event)?.closest("tab-split-view-wrapper") === sv || !gBrowser.tabs.includes(tab)) return;
    event.preventDefault();
    event.stopPropagation();
    // Where the pointer is among the tabs as they are (Firefox moved them aside as it was dragged:
    // they're put back first), worked out before it leaves its split view and the list changes.
    tabs.tabDragAndDrop.finishAnimateTabMove?.();
    const spot = spotAt(event, tab);
    leave(tab);
    moveTo(tab, spot);
    gBrowser.selectedTab = tab;
  }, true);

  // A pinned tab dragged into the list is unpinned by Firefox, and put first in it: here, where
  // it's let go of.
  let lifted = null; // the tab being dragged, and whether it was pinned
  tabs.addEventListener("dragstart", event => {
    const tab = dragged(event);
    lifted = tab?.localName === "tab" ? { tab, pinned: tab.pinned } : null;
  });
  tabs.addEventListener("drop", event => {
    const was = lifted;
    lifted = null;
    if (was?.pinned && !was.tab.pinned && was.tab === dragged(event) && gBrowser.tabs.includes(was.tab)) {
      moveTo(was.tab, spotAt(event, was.tab));
    }
  });

  // Where a tab let go of at the pointer goes: before or after what's there (a tab, a split view,
  // a group's first tab); below the last tab, after it.
  function spotAt(event, tab) {
    const over = doc.elementFromPoint(event.clientX, event.clientY)?.closest("tab-split-view-wrapper, tab, .tab-group-label-container");
    let target = over?.closest("tab-split-view-wrapper") ?? over;
    if (target?.classList.contains("tab-group-label-container")) target = target.closest("tab-group")?.tabs[0];
    if (target === tab || target === tab.splitview || target?.pinned) target = null;
    const box = target?.getBoundingClientRect();
    const after = !box || (tabs.verticalMode ? event.clientY > box.top + box.height / 2 : event.clientX > box.left + box.width / 2);
    return { target, after };
  }
  function moveTo(tab, { target, after }) {
    if (!target?.isConnected) {
      const last = gBrowser.visibleTabs.filter(t => !t.pinned && t !== tab).at(-1);
      if (last) gBrowser.moveTabsAfter([tab], last.splitview ?? last);
    } else if (after) {
      gBrowser.moveTabsAfter([tab], target);
    } else {
      gBrowser.moveTabsBefore([tab], target);
    }
  }
}
