// Dragging tabs, smoother and into and out of split views (scripts/split-view.mjs).
//
// Smoother: on Linux Firefox drags a small window with a picture of the page under the pointer,
// which trails behind it on Wayland; here the tab itself is the picture, drawn once, which the
// desktop moves with the pointer. And the tab highlight's slide to a tab you've just clicked
// (scripts/tab-lens.mjs) stops when you start dragging it, instead of sliding on behind it.
//
// Split views: a tab dragged from a split view is that tab, not the whole split view, and dropped
// outside it, it leaves it (the others stay together); a tab dropped onto a split view's row
// joins it as one more pane, up to four. Tab groups are Firefox's own: a tab dragged into one
// joins it, and out of it, leaves it. Shift-drag moves a whole split view, as Firefox does.

const { AppConstants } = ChromeUtils.importESModule("resource://gre/modules/AppConstants.sys.mjs");

const TAB_DROP_TYPE = "application/x-moz-tabbrowser-tab";
const MOST = 4;

export function init(win) {
  const { gBrowser } = win;
  const tabs = gBrowser.tabContainer;
  const doc = win.document;

  const dragged = event => {
    const dt = event.dataTransfer;
    return dt?.mozTypesAt(0)[0] === TAB_DROP_TYPE ? dt.mozGetDataAt(TAB_DROP_TYPE, 0) : null;
  };
  // The split view a drop over this point would join: over the middle of its row (above or below
  // that is a move between tabs, as always).
  const splitUnder = event => {
    const sv = event.target.closest?.("tab-split-view-wrapper");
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
    if (rest.length >= 2) gBrowser.addTabSplitView(rest, { insertBefore: rest[0] });
  };

  // Starting: one tab of a split view, the tab itself as the picture, the highlight stopped.
  tabs.addEventListener("dragstart", event => {
    const tab = event.target.closest?.("tab");
    if (!tab || tab.pinned || !tab.splitview || event.shiftKey || tabs._isCustomizing) return;
    event.stopPropagation();
    tabs.tabDragAndDrop.startTabDrag(event, tab);
  }, true);
  tabs.addEventListener("dragstart", event => {
    const tab = dragged(event);
    if (!tab) return;
    for (const animation of tab.querySelector(".tab-background")?.getAnimations() ?? []) animation.finish();
    if (AppConstants.platform === "linux" && tab.localName === "tab") {
      const box = tab.getBoundingClientRect();
      event.dataTransfer.setDragImage(tab, event.clientX - box.left, event.clientY - box.top);
    }
  });

  // Over a split view's row: it lights up, ready to take the tab.
  let lit = null;
  const light = sv => {
    if (lit === sv) return;
    lit?.removeAttribute("aether-drop-into");
    lit = sv;
    lit?.setAttribute("aether-drop-into", "");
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
    if (!tab || tab.localName !== "tab") return light(null);
    const into = lit;
    light(null);
    if (into && tab.splitview !== into) {
      // Into that split view, as one more pane.
      event.preventDefault();
      event.stopPropagation();
      // (Firefox tidies up after the drag when it ends, as after any drop.)
      leave(tab);
      into.addTabs([tab]);
      into.removeAttribute("aether-layout"); // the usual layout for that many panes
      gBrowser.selectedTab = tab;
      return;
    }
    // Out of its split view: dropped anywhere but on it, it leaves it, then goes where it's dropped.
    const sv = tab.splitview;
    if (sv && !event.target.closest?.("tab-split-view-wrapper")?.isSameNode(sv)) leave(tab);
  }, true);
}
