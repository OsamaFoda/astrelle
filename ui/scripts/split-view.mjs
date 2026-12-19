// A "Split View" toolbar button for Firefox's own split view: click it to pick how the page is
// split (two side by side or one above the other, three side by side, one large with two beside
// it or below it, four in a grid), or to separate the tabs again. Ctrl+Alt+S (⌘⌥S; its shortcut
// is the command list's, scripts/commands.mjs) puts a second tab beside the current one, or
// separates them. Firefox only offers two side by side, from the tab right-click menu. The new
// tabs are Astrelle's New Tab page, rather than Firefox's own page for it, which doesn't look like
// Astrelle (the address bar still finds your open tabs).
//
// Firefox shows any number of a split view's pages at once, in a row; Astrelle lays them out
// (a grid on the page area, styles/aether.css), and the split view's tabs in the sidebar are laid
// out the same way, a small map of the page. The layout is kept with the tabs, across restarts.
//
// Pinning a tab of a split view pins the split view: Firefox won't keep pinned tabs together (a
// pinned tab leaves its split view), so it stays a split view, shown as a tile in a row of its own
// right after the pinned tabs (the split view itself leaves the tab list), in every workspace
// (scripts/workspaces.mjs), kept so across restarts. Unpinning one of its tabs unpins it; if it
// comes apart (closed down to one pane, or separated), what's left stays pinned, as pinned tabs.
//
// The panes: each has a bar at its top edge (move, layouts, +, ✕), the gaps between them are
// dividers to resize them, and every change of them glides. A pane closed and reopened goes back
// into its split view.

const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
const { PictureInPicture } = ChromeUtils.importESModule("resource://gre/modules/PictureInPicture.sys.mjs");
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
import { tr } from "./l10n.mjs";
import { SPRING, spring } from "./tab-lens.mjs";
import { moveAndStretch, startWhenDrawn, whenStill } from "./motion.mjs";
import { commandById, shortcutsOf } from "./commands.mjs";

const WIDGET = "aether-split-view";

// The layouts, as grid areas: the panes, in the split view's order, are a, b, c, d.
export const LAYOUTS = [
  { id: "side", count: 2, areas: '"a b"' },
  { id: "stacked", count: 2, areas: '"a" "b"' },
  { id: "three", count: 3, areas: '"a b c"' },
  { id: "main-side", count: 3, areas: '"a b" "a c"' },
  { id: "main-top", count: 3, areas: '"a a" "b c"' },
  { id: "grid", count: 4, areas: '"a b" "c d"' },
];
const PANES = ["a", "b", "c", "d"];

function toggle(win) {
  if (win.gBrowser.selectedTab?.splitview) win.BrowserCommands.separateTabSplitView();
  else win.BrowserCommands.addTabSplitView();
}

const tooltip = tr("astrelle-split-view-tooltip", { keys: shortcutsOf(commandById("split-view"))[0] });
try {
  CustomizableUI.createWidget({
    id: WIDGET,
    label: tr("astrelle-split-view"),
    tooltiptext: tooltip,
    defaultArea: CustomizableUI.AREA_NAVBAR,
    overflows: false, // always visible, never tucked into the » menu
    onCreated(node) {
      node.setAttribute("overflows", "false");
    },
    onCommand(event) {
      const win = event.target.ownerDocument.defaultView;
      win.aetherSplitView.pick(event.target);
    },
  });
} catch {
  // Already created this session.
}

export function init(win) {
  const { gBrowser } = win;
  const doc = win.document;

  // Firefox's command (browser-commands.js), opening the New Tab page instead of about:opentabs.
  win.BrowserCommands.addTabSplitView = () => {
    const tab = gBrowser.selectedTab;
    if (!tab || tab.hidden || tab.pinned || tab.splitview) return;
    const newTab = gBrowser.addTrustedTab(win.BROWSER_NEW_TAB_URL);
    gBrowser.addTabSplitView([tab, newTab], { insertBefore: tab, trigger: "keyboard_shortcut" });
    typeIn(newTab);
  };

  // Light the button up while the current tab is in a split view.
  const update = () => {
    doc.getElementById(WIDGET)?.toggleAttribute("checked", Boolean(gBrowser.selectedTab?.splitview));
  };
  // The strip split view puts under a pane, showing its address, is left off Astrelle's own pages,
  // as Firefox leaves it off its own page for picking the second tab (styles/aether.css),
  // rather than reading "chrome resource".
  const ownPage = /^(about:(newtab|home|aether)|chrome:\/\/aether\/)/;
  const tidyFooters = () => {
    for (const footer of doc.querySelectorAll("split-view-footer")) {
      const uri = footer.parentNode.querySelector("browser")?.currentURI?.spec ?? "";
      footer.toggleAttribute("aether-own-page", ownPage.test(uri));
    }
  };
  gBrowser.addTabsProgressListener({ onLocationChange: () => win.setTimeout(tidyFooters, 0) });

  // ----- Pinned split views --------------------------------------------------------------------
  const PINNED = "aether-split-pinned"; // kept with the tabs (SessionStore)
  const isPinnedSplit = tab => !!tab && !!SessionStore.getCustomTabValue(tab, PINNED);
  const markPinned = sv => {
    const pinned = sv.tabs.length > 0 && sv.tabs.every(isPinnedSplit);
    sv.toggleAttribute("aether-pinned", pinned);
    for (const tab of sv.tabs) tab.toggleAttribute("aether-pinned", pinned);
  };

  // Its tile, right after the pinned tabs, the size of one: the split view's tabs' icons packed
  // in, a ring round the pane you're on; lit while you're on it (styles/aether.css). A click goes
  // to it (the pane you were last on); its
  // menu unpins it, separates its tabs or closes them; dragged, it goes elsewhere in the row, or,
  // let go of over the tab list, is unpinned there. The split view itself leaves the tab list
  // (styles/aether.css).
  const lastIn = new WeakMap(); // split view -> the tab you were last on in it
  const tiles = new Map(); // split view -> its tile
  let tileMenu = null;
  const menuFor = sv => {
    if (!tileMenu) {
      tileMenu = doc.createXULElement("menupopup");
      tileMenu.id = "aether-pinned-split-menu";
      const item = (l10n, text, action) => {
        const mi = doc.createXULElement("menuitem");
        if (l10n) doc.l10n.setAttributes(mi, l10n);
        else mi.setAttribute("label", text);
        mi.addEventListener("command", () => tileMenu.aetherSplit?.isConnected && action(tileMenu.aetherSplit));
        tileMenu.append(mi);
      };
      item("unpin-tab", null, unpinSplit);
      item(null, tr("astrelle-split-separate"), sv => sv.unsplitTabs("menu_separate"));
      item(null, tr("astrelle-split-close"), sv => gBrowser.removeTabs(sv.tabs));
      doc.getElementById("mainPopupSet").append(tileMenu);
    }
    tileMenu.aetherSplit = sv;
    return tileMenu;
  };
  const drawTile = (tile, sv) => {
    const tabsNow = ordered(sv);
    const icons = [...tile.querySelectorAll(".aether-pinned-split-pane")];
    if (icons.length !== tabsNow.length) {
      tile.replaceChildren(...tabsNow.map(() => {
        const pane = doc.createElement("span");
        pane.className = "aether-pinned-split-pane";
        pane.append(doc.createElement("img"));
        return pane;
      }));
    }
    tabsNow.forEach((tab, i) => {
      const pane = tile.children[i];
      const src = tab.getAttribute("image") || "chrome://global/skin/icons/defaultFavicon.svg";
      if (pane.firstChild.getAttribute("src") !== src) pane.firstChild.setAttribute("src", src);
      pane.toggleAttribute("selected", tab.selected);
    });
    tile.setAttribute("aether-panes", tabsNow.length);
    tile.toggleAttribute("selected", sv.tabs.some(t => t.selected));
    tile.title = sv.tabs.map(t => t.label).join("  |  ");
    tile.setAttribute("aria-label", tile.title);
  };
  const tilesNow = () => {
    // A row of their own, right after the pinned tabs (in it, Firefox would count them as tabs).
    const pinned = doc.getElementById("pinned-tabs-container");
    let pinnedBox = doc.getElementById("aether-pinned-splits");
    if (!pinnedBox && pinned) {
      pinnedBox = doc.createElement("div");
      pinnedBox.id = "aether-pinned-splits";
    }
    if (pinnedBox && pinned && pinnedBox.previousElementSibling !== pinned) pinned.after(pinnedBox);
    const want = [...doc.querySelectorAll("tab-split-view-wrapper[aether-pinned]")];
    for (const [sv, tile] of tiles) {
      if (!want.includes(sv)) {
        tiles.delete(sv);
        // Unpinned: it shrinks away (unless its split view flies from it back to the list).
        if (reducedMotion.matches || flying === sv) tile.remove();
        else tile.animate([{ opacity: 1, scale: "1" }, { opacity: 0, scale: "0.6" }], { duration: 200, easing: "ease-in" })
          .finished.finally(() => tile.remove());
      }
    }
    if (!pinnedBox) return;
    for (const sv of want) {
      let tile = tiles.get(sv);
      if (!tile) {
        tile = doc.createElement("button");
        tile.className = "aether-pinned-split";
        tile.aetherSplit = sv;
        tile.addEventListener("click", () => {
          if (tile.aetherDragged) return void (tile.aetherDragged = false);
          const back = lastIn.get(sv);
          gBrowser.selectedTab = back?.splitview === sv ? back : ordered(sv)[0];
        });
        tile.addEventListener("pointerdown", event => dragTile(event, tile, sv));
        tile.addEventListener("contextmenu", event => {
          event.preventDefault();
          menuFor(sv).openPopupAtScreen(event.screenX, event.screenY, true, event);
        });
        tiles.set(sv, tile);
      }
      const isNew = tile.parentNode !== pinnedBox;
      if (isNew) pinnedBox.append(tile);
      drawTile(tile, sv);
      // Pinned: it springs in, its icons a moment after one another.
      if (isNew && !reducedMotion.matches && !restoring && flying !== sv) {
        tile.animate([{ opacity: 0, scale: "0.6" }, { opacity: 1, scale: "1" }], { duration: 420, easing: SPRING });
        [...tile.children].forEach((pane, i) => pane.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }],
          { duration: 300, delay: 80 + i * 50, easing: SPRING, fill: "backwards" }));
      }
    }
    if (pinnedBox) pinnedBox.hidden = !want.length;
    // In the order of their split views in the list (reordered, they follow).
    const order = want.map(sv => tiles.get(sv)).filter(Boolean);
    if (pinnedBox && order.some((tile, i) => [...pinnedBox.children].filter(el => tiles.has(el.aetherSplit))[i] !== tile)) {
      for (const tile of order) pinnedBox.append(tile);
    }
  };
  win.addEventListener("TabSelect", event => {
    if (event.target.splitview) lastIn.set(event.target.splitview, event.target);
  }, true);
  // Leaving a split view for a page on its own, Firefox put the split view's pages away at once but
  // shows the new page only once it's ready, a frame or more later: in between, no page at all, a
  // blank flash. They stay until it's shown over them (scripts/tab-open.mjs), then go. Back in the
  // split view meanwhile, they just stay.
  const deck = gBrowser.tabpanels;
  const suspendPanels = deck?.suspendSplitViewPanels;
  if (suspendPanels) {
    let pending = null;
    const ready = () => pending && doc.getElementById(gBrowser.selectedTab?.linkedPanel)?.classList.contains("deck-selected")
      && !pending.away.some(tab => doc.getElementById(tab.linkedPanel)?.classList.contains("aether-going"));
    const putAway = (now = false) => {
      if (!pending || (!now && !ready())) return;
      const { away, watch, late } = pending;
      pending = null;
      watch.disconnect();
      win.clearTimeout(late);
      const still = away.filter(tab => tab.isConnected && !(tab.splitview && tab.splitview === gBrowser.activeSplitView));
      if (still.length) suspendPanels.call(deck, still);
    };
    deck.suspendSplitViewPanels = function (away) {
      putAway(true);
      const watch = new win.MutationObserver(() => putAway());
      for (const tab of [gBrowser.selectedTab, ...away]) {
        const panel = doc.getElementById(tab?.linkedPanel);
        if (panel) watch.observe(panel, { attributes: true, attributeFilter: ["class"] });
      }
      pending = { away, watch, late: win.setTimeout(() => putAway(true), 1500) };
      putAway();
    };
  }
  // A dissolve over: the pages it kept are put away now, as they would have been.
  win.addEventListener("AstrelleDissolved", () => win.setTimeout(() => (update(), tidyFooters()), 0));
  // A tile dragged along its row goes before or after the one it's let go of over, as pinned tabs
  // do (its split view moves in the list, and the tiles follow, gliding).
  const dragTile = (event, tile, sv) => {
    if (event.button !== 0) return;
    const x0 = event.clientX, y0 = event.clientY;
    let moving = false;
    const others = () => [...tile.parentNode.children].filter(el => el !== tile && el.classList.contains("aether-pinned-split"));
    const move = e => {
      const dx = e.clientX - x0, dy = e.clientY - y0;
      // (A drag once the mouse has gone 10 px: a click on a tile whose hand slipped a little is a click.)
      if (!moving && Math.hypot(dx, dy) < 10) return;
      if (!moving) {
        moving = true;
        tile.setPointerCapture(e.pointerId);
        tile.setAttribute("dragging", "");
      }
      tile.style.translate = `${dx}px ${dy}px`;
    };
    const done = e => {
      win.removeEventListener("pointermove", move, true);
      win.removeEventListener("pointerup", done, true);
      if (!moving) return;
      // (The click that ends a drag isn't one; one that doesn't come leaves the next be.)
      tile.aetherDragged = true;
      win.setTimeout(() => (tile.aetherDragged = false), 0);
      tile.removeAttribute("dragging");
      tile.style.removeProperty("translate");
      // Let go of over the tab list: unpinned, there (as a pinned tab dragged into the list is).
      const list = gBrowser.tabContainer.arrowScrollbox.getBoundingClientRect();
      if (e.clientX >= list.left && e.clientX <= list.right && e.clientY >= list.top && e.clientY <= list.bottom) {
        const over = doc.elementFromPoint(e.clientX, e.clientY)?.closest("tab-split-view-wrapper, tab, .tab-group-label-container");
        let place = over?.closest("tab-split-view-wrapper") ?? over;
        if (place?.classList.contains("tab-group-label-container")) place = place.closest("tab-group")?.tabs[0];
        unpinSplit(sv);
        if (place && place !== sv && !place.pinned) {
          const r = place.getBoundingClientRect();
          const after = gBrowser.tabContainer.verticalMode ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
          if (after) gBrowser.moveTabsAfter([sv], place);
          else gBrowser.moveTabsBefore([sv], place);
        }
        return;
      }
      // The tile it was let go of over (or nearest to): before it if over its first half.
      const target = others().map(el => [el, el.getBoundingClientRect()])
        .sort((a, b) => Math.hypot(a[1].left + a[1].width / 2 - e.clientX, a[1].top + a[1].height / 2 - e.clientY)
          - Math.hypot(b[1].left + b[1].width / 2 - e.clientX, b[1].top + b[1].height / 2 - e.clientY))[0];
      if (!target) return;
      const [el, r] = target;
      const targetSplit = [...tiles].find(([, t]) => t === el)?.[0];
      if (!targetSplit) return;
      const before = listNow();
      const ahead = win.RTL_UI ? e.clientX > r.left + r.width / 2 : e.clientX < r.left + r.width / 2;
      if (ahead) gBrowser.moveTabsBefore([sv], targetSplit);
      else gBrowser.moveTabsAfter([sv], targetSplit);
      tilesNow();
      if (!reducedMotion.matches) glideList(before);
    };
    win.addEventListener("pointermove", move, true);
    win.addEventListener("pointerup", done, true);
  };
  gBrowser.tabContainer.addEventListener("TabAttrModified", event => {
    const sv = event.target.splitview;
    if (sv && tiles.has(sv)) drawTile(tiles.get(sv), sv);
  });
  gBrowser.tabContainer.addEventListener("TabPinned", () => win.setTimeout(tilesNow, 0));

  // ----- A split view in the list: one row -----------------------------------------------------
  // Its pages' icons in a row (each its tab's own), then the name of the page you're on in it, or
  // were last on, and a ✕ that closes it (styles/aether.css). A click anywhere on it goes to it, to
  // that page (its pages' sound buttons stay theirs); a middle click closes it; its menu is that
  // page's tab menu. Dragged, it moves as one, or by a page's icon, that page out of it
  // (scripts/tab-drag.mjs). In the sidebar and on top.
  const shownIn = sv => {
    const back = lastIn.get(sv);
    return back?.splitview === sv ? back : ordered(sv)[0];
  };
  const drawRow = sv => {
    if (!sv.isConnected || sv.hasAttribute("aether-pinned") || !sv.tabs.length) return;
    let face = sv.querySelector(":scope > .aether-split-face");
    if (!face) {
      face = doc.createElement("div");
      face.className = "aether-split-face";
      const name = doc.createElement("span");
      name.className = "aether-split-name";
      const close = doc.createElement("button");
      close.className = "aether-split-close";
      close.title = tr("astrelle-split-close");
      close.append(Object.assign(doc.createElement("img"), { src: "resource://content-accessible/close-12.svg", alt: "" }));
      face.append(name, close);
      // (In a tab group, the group's line runs by it, as by a tab: styles/aether.css.)
      const line = doc.createElement("div");
      line.className = "aether-split-group-line";
      sv.append(line);
      // Its menu: Firefox's tab menu, for the page it names (Firefox finds the tab from the part of
      // the row it opened on).
      for (const part of [face, name, close]) Object.defineProperty(part, "tab", { get: () => shownIn(sv) });
      // Pointed at, it's as if the page it names were: its preview, as over a tab (Firefox's).
      let pointed = null;
      face.addEventListener("mouseenter", () => {
        pointed = shownIn(sv);
        if (!pointed?.visible || typeof pointed._mouseenter !== "function") return void (pointed = null);
        gBrowser.warmupTab(pointed);
        pointed._mouseenter();
      });
      face.addEventListener("mouseleave", () => {
        pointed?._mouseleave();
        pointed = null;
      });
      face.addEventListener("contextmenu", event => {
        event.preventDefault();
        event.stopPropagation();
        doc.getElementById("tabContextMenu")?.openPopupAtScreen(event.screenX, event.screenY, true, event);
      });
      sv.append(face);
    }
    sv.setAttribute("aether-one", "");
    const shown = shownIn(sv);
    const name = face.firstChild;
    if (name.textContent !== shown.label) name.textContent = shown.label;
    // Another of its pages named (not a page's own name changing as it loads): the name comes in.
    if (face.aetherShown && face.aetherShown !== shown && !reducedMotion.matches) {
      startWhenDrawn(name.animate([{ opacity: 0, translate: "0 3px" }, { opacity: 1, translate: "0 0" }], { id: "aether-split-name", duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" }));
    }
    face.aetherShown = shown;
    // (Its pages' names, when there's no preview to show.)
    face.title = Services.prefs.getBoolPref("browser.tabs.hoverPreview.enabled", false) ? "" : ordered(sv).map(t => t.label).join("  |  ");
  };
  const rowsNow = () => {
    for (const sv of doc.querySelectorAll("tab-split-view-wrapper:not([aether-pinned])")) drawRow(sv);
  };
  const rowAt = target => {
    const sv = target?.closest?.("tab-split-view-wrapper[aether-one]");
    return sv && !sv.hasAttribute("aether-pinned") ? sv : null;
  };
  gBrowser.tabContainer.addEventListener("mousedown", event => {
    const sv = rowAt(event.target);
    // (With Shift or Ctrl, choosing tabs, or Alt, as Firefox has it.)
    if (!sv || event.button !== 0 || event.shiftKey || event.altKey || event.getModifierState("Accel")) return;
    if (event.target.closest(".tab-icon-overlay, .tab-audio-button, .aether-split-close")) return;
    event.stopPropagation();
    if (gBrowser.selectedTab?.splitview !== sv) gBrowser.selectedTab = shownIn(sv);
  }, true);
  gBrowser.tabContainer.addEventListener("click", event => {
    const sv = rowAt(event.target);
    if (!sv || !(event.button === 1 || (event.button === 0 && event.target.closest(".aether-split-close")))) return;
    event.stopPropagation();
    event.preventDefault();
    if (sv.hasAttribute("aether-row-going")) return;
    sv.setAttribute("aether-row-going", "");
    // (Its pages close at once, as the row's gone: scripts/tab-close.mjs. One asking first whether
    // to leave it, and told no, keeps the row.)
    const close = () => {
      gBrowser.removeTabs(sv.tabs.filter(tab => !tab.closing), { animate: false, isUserTriggered: true });
      if (sv.isConnected) sv.removeAttribute("aether-row-going");
    };
    if (win.aetherCloseRow) win.aetherCloseRow(sv, close);
    else close();
  }, true);
  win.addEventListener("TabSelect", event => {
    const sv = event.target.splitview;
    if (sv) drawRow(sv);
  }, true);
  gBrowser.tabContainer.addEventListener("TabAttrModified", event => {
    const sv = event.target.splitview;
    if (sv) drawRow(sv);
  });
  // First in the list of tabs that aren't pinned, after any other pinned split views.
  const toTop = sv => {
    const target = [...gBrowser.tabs].find(t => !t.pinned && !isPinnedSplit(t) && !t.hidden);
    const element = target?.splitview ?? target;
    if (element && element !== sv) gBrowser.moveTabsBefore([sv], element);
  };
  // A pinned split view changed (a pane added, or fewer kept): still pinned, its new tabs too.
  const keepPinned = sv => {
    for (const tab of sv.tabs) SessionStore.setCustomTabValue(tab, PINNED, "1");
    markPinned(sv);
  };
  // Pinning or unpinning is one movement, as for a tab (scripts/tab-pin.mjs): the split view flies
  // between its row in the list and its tile, stretching from the one's shape to the other's, while
  // the tabs under its row glide up into its place (or down out of its way). On the tab
  // highlight's spring; moving and stretching only, on the graphics card.
  let flying = null; // the split view whose tile comes or goes by flying (tilesNow leaves it be)
  // Where the list's rows are, to glide each from where it was to where it is.
  const listNow = () => new Map([...gBrowser.tabContainer.querySelectorAll(
    ".tabbrowser-tab, .tab-group-label-container, tab-split-view-wrapper, #tabs-newtab-button, #vertical-tabs-newtab-button, .aether-pinned-split")]
    .filter(el => el.checkVisibility() && !(el.localName === "tab" && el.closest("tab-split-view-wrapper")))
    .map(el => [el, el.getBoundingClientRect()]));
  const glideList = (before, except) => {
    for (const [el, was] of before) {
      if (el === except || !el.isConnected || !el.checkVisibility()) continue;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left, dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 340, easing: SPRING, composite: "add" });
    }
  };
  const fly = (el, from, duration = 460) => {
    const to = el.getBoundingClientRect();
    if (!from?.width || !to.width) return;
    el.animate([{ transform: moveAndStretch(el, from.left - to.left, from.top - to.top, from.width / to.width, from.height / to.height) },
                { transform: "none" }], { duration, easing: SPRING });
  };
  const pinSplit = sv => {
    if (sv.tabs.every(isPinnedSplit)) return;
    const moves = !reducedMotion.matches && sv.checkVisibility();
    const from = moves ? sv.getBoundingClientRect() : null;
    const before = moves ? listNow() : null;
    for (const tab of sv.tabs) SessionStore.setCustomTabValue(tab, PINNED, "1");
    markPinned(sv);
    toTop(sv);
    win.aetherWorkspaces?.apply();
    flying = moves ? sv : null;
    arrange();
    flying = null;
    if (!moves) return;
    const tile = tiles.get(sv);
    if (tile) fly(tile, from);
    glideList(before, tile);
  };
  const unpinSplit = sv => {
    const tile = tiles.get(sv);
    const moves = !reducedMotion.matches && !!tile?.checkVisibility();
    const from = moves ? tile.getBoundingClientRect() : null;
    const before = moves ? listNow() : null;
    for (const tab of sv.tabs) {
      SessionStore.deleteCustomTabValue(tab, PINNED);
      win.aetherWorkspaces?.adopt(tab);
    }
    markPinned(sv);
    win.aetherWorkspaces?.apply();
    flying = moves ? sv : null;
    arrange();
    flying = null;
    if (!moves || !sv.checkVisibility()) return;
    fly(sv, from);
    glideList(before, sv);
  };
  const firefoxPin = gBrowser.pinTab;
  gBrowser.pinTab = function (tab, ...rest) {
    if (tab?.splitview && !tab.pinned) return pinSplit(tab.splitview);
    return firefoxPin.call(this, tab, ...rest);
  };
  // (Not as Firefox restores a tab, its page made at last, after a restart or as it's gone to: it
  // unpins every tab saved not pinned, as a pinned split view's tabs are, which isn't asking to
  // unpin it. It came out of its tile into the list as you went to it.)
  const firefoxUnpin = gBrowser.unpinTab;
  gBrowser.unpinTab = function (tab, ...rest) {
    if (tab?.splitview && isPinnedSplit(tab) && !SessionStore.isTabRestoring(tab)) return unpinSplit(tab.splitview);
    return firefoxUnpin.call(this, tab, ...rest);
  };
  // Its tabs' menu offers to unpin it, not to pin it.
  doc.getElementById("tabContextMenu")?.addEventListener("popupshowing", event => {
    if (event.target.id !== "tabContextMenu") return;
    const tab = win.TabContextMenu.contextTab;
    if (!isPinnedSplit(tab) || !tab.splitview) return;
    const multi = gBrowser.multiselected;
    doc.getElementById("context_pinTab").hidden = true;
    doc.getElementById("context_pinSelectedTabs").hidden = true;
    doc.getElementById("context_unpinTab").hidden = multi;
    doc.getElementById("context_unpinSelectedTabs").hidden = !multi;
  });
  // Firefox's split view commands, for split views of three and four: "Open in Split View" for up to
  // four tabs picked together, not just two; "Close Tabs" rather than "Close Both Tabs" in the menu
  // under a pane; and Alt-click on a tab (Firefox's way of opening it in a split view beside the
  // one you're on) adds it to the split view you're on, as one more pane.
  doc.getElementById("tabContextMenu")?.addEventListener("popupshowing", event => {
    if (event.target.id !== "tabContextMenu") return;
    const item = doc.getElementById("context_moveTabToSplitView");
    const picked = win.TabContextMenu.contextTabs ?? [];
    if (item && !item.hidden && picked.length >= 3 && picked.length <= 4
        && !picked.some(t => t.pinned || t.splitview || t.hasAttribute("customizemode"))) item.disabled = false;
  });
  doc.getElementById("split-view-menu")?.addEventListener("popupshowing", event => {
    const close = event.target.querySelector("[command='splitViewCmd_closeTabs']");
    if (!close) return;
    close.aetherL10n ??= close.getAttribute("data-l10n-id");
    if ((gBrowser.selectedTab?.splitview?.tabs.length ?? 2) > 2) {
      close.removeAttribute("data-l10n-id");
      close.setAttribute("label", tr("astrelle-split-close"));
    } else if (close.aetherL10n && !close.hasAttribute("data-l10n-id")) {
      doc.l10n.setAttributes(close, close.aetherL10n);
    }
  });
  gBrowser.tabContainer.addEventListener("click", event => {
    const tab = event.target.closest?.("tab");
    const sv = gBrowser.selectedTab?.splitview;
    if (!event.altKey || event.button !== 0 || !tab || !sv || tab.selected || tab.pinned || tab.splitview
        || sv.tabs.length >= 4 || event.target.closest?.(".tab-close-button, .tab-audio-button, .tab-icon-overlay")) return;
    event.stopPropagation();
    event.preventDefault();
    addToSplit(sv, tab);
  }, true);
  // A tab added to a split view as one more pane (Alt-click, a link, a tab dropped on it): pinned
  // if it is, in the usual layout for that many panes, and the one you're on.
  const addToSplit = (sv, tab) => {
    if (!sv?.isConnected || sv.tabs.length >= 4 || tab.pinned || tab.splitview === sv) return;
    const wasPinned = isPinnedSplit(sv.tabs[0]);
    sv.addTabs([tab]);
    if (wasPinned) keepPinned(sv);
    sv.removeAttribute("aether-layout");
    for (const t of sv.tabs) SessionStore.deleteCustomTabValue(t, KEY);
    arrange();
    gBrowser.selectedTab = tab;
  };

  // A page's "Open Link in Split View" (its right-click menu), on a split view of fewer than four:
  // the link opens as one more pane of it (Firefox offers it only outside split views).
  const linkMenu = doc.getElementById("contentAreaContextMenu");
  const roomFor = () => {
    const sv = gBrowser.selectedTab?.splitview;
    return sv && sv.tabs.length < 4 && !gBrowser.selectedTab.hidden ? sv : null;
  };
  linkMenu?.addEventListener("popupshowing", event => {
    const item = doc.getElementById("context-openlinkinsplitview");
    const menu = win.gContextMenu;
    if (event.target !== linkMenu || !item || !menu) return;
    if (menu.onLink && !menu.onMailtoLink && !menu.onTelLink && roomFor()) item.hidden = false;
  });
  linkMenu?.addEventListener("command", event => {
    const sv = roomFor();
    const menu = win.gContextMenu;
    if (event.target.id !== "context-openlinkinsplitview" || !sv || !menu) return;
    event.stopPropagation();
    const from = gBrowser.selectedTab;
    const params = {
      userContextId: from.userContextId,
      ...menu._getGlobalHistoryOptions?.(),
      inBackground: false,
      resolveOnNewTabCreated: browser => {
        const tab = gBrowser.getTabForBrowser(browser);
        if (tab) addToSplit(sv, tab);
      },
    };
    win.openLinkIn(menu.linkURL, "tab", menu._openLinkInParameters(params));
  }, true);

  // A pinned split view come apart (its panes closed down to one, or separated): what's left of it
  // stays pinned, as pinned tabs.
  const tidyPinned = () => {
    for (const tab of gBrowser.tabs) {
      if (!tab.splitview && isPinnedSplit(tab)) {
        SessionStore.deleteCustomTabValue(tab, PINNED);
        tab.removeAttribute("aether-pinned");
        if (!tab.closing) firefoxPin.call(gBrowser, tab);
      }
    }
    for (const sv of doc.querySelectorAll("tab-split-view-wrapper")) markPinned(sv);
  };
  // (Restored after a restart, its tabs are pinned before they're a split view again: not tidied
  // away until the session is in.)
  let restoring = true;
  SessionStore.promiseAllWindowsRestored?.then(() => win.setTimeout(() => (restoring = false, tidyPinned()), 500));

  for (const type of ["SplitViewCreated", "SplitViewRemoved", "SplitViewTabChange", "SSTabRestored"]) {
    win.addEventListener(type, () => win.setTimeout(() => (restoring ? doc.querySelectorAll("tab-split-view-wrapper").forEach(markPinned) : tidyPinned()), 0), true);
  }

  for (const type of ["TabSelect", "SplitViewCreated", "SplitViewRemoved", "TabSplitViewActivate", "TabSplitViewDeactivate"]) {
    win.addEventListener(type, () => win.setTimeout(() => (update(), tidyFooters()), 0), true);
  }

  // ----- Layouts ------------------------------------------------------------------------------
  const KEY = "aether-split-layout"; // kept with the tabs (SessionStore)
  const layoutOf = sv => {
    const n = sv.tabs.length;
    const chosen = LAYOUTS.find(l => l.id === sv.getAttribute("aether-layout") && l.count === n);
    return chosen ?? LAYOUTS.find(l => l.count === n) ?? null;
  };
  const tabpanels = doc.getElementById("tabbrowser-tabpanels");
  // Each split view's tabs, and the panes of the one showing, take their place in its layout.
  const arrange = () => {
    // (A split view made or separated, or a tab joining or leaving one, a row more or fewer in the
    // list: the rows under it glide, unless it's flying to or from its tile, which glides them itself.)
    // (With no split views at all, little to do: the list's rows aren't measured on every tab switch.)
    const anySplit = !!doc.querySelector("tab-split-view-wrapper, .aether-pinned-split, #tabbrowser-tabpanels[aether-layout]");
    const rowsBefore = !anySplit || flying || restoring || reducedMotion.matches ? null : listNow();
    for (const el of doc.querySelectorAll("[aether-pane]")) {
      if (el.closest?.("tab-split-view-wrapper") || el.classList.contains("split-view-panel")) continue;
      el.removeAttribute("aether-pane");
      if (gBrowser.isTab(el)) {
        SessionStore.deleteCustomTabValue(el, SLOT);
        SessionStore.deleteCustomTabValue(el, SPLIT_ID);
      }
    }
    for (const sv of doc.querySelectorAll("tab-split-view-wrapper")) {
      markPinned(sv);
      if (!sv.hasAttribute("aether-layout")) {
        const saved = sv.tabs[0] && SessionStore.getCustomTabValue(sv.tabs[0], KEY);
        if (saved) sv.setAttribute("aether-layout", saved);
      }
      sv.style.setProperty("--aether-split-count", sv.tabs.length);
      ordered(sv).forEach((tab, i) => {
        tab.setAttribute("aether-pane", PANES[i]);
        doc.getElementById(tab.linkedPanel)?.setAttribute("aether-pane", PANES[i]);
        // (Which split view it's a pane of, kept with it: closed and reopened, it goes back.)
        if (SessionStore.getCustomTabValue(tab, SPLIT_ID) !== String(sv.splitViewId)) SessionStore.setCustomTabValue(tab, SPLIT_ID, String(sv.splitViewId));
      });
    }
    bars();
    tilesNow();
    rowsNow();
    const active = gBrowser.selectedTab?.splitview;
    const layout = active && layoutOf(active);
    // Only the panes of the split view you're on show: one left showing from another (or from a
    // split view since rebuilt) goes, and one of this split view's missing comes (with Firefox's
    // own handling of a click in it).
    // (Pages dissolving away as you switch, scripts/tab-open.mjs, stay as they are till they've gone.)
    const showing = new Set(active?.tabs ?? []);
    const going = panel => panel?.classList.contains("aether-going");
    for (const panel of tabpanels.querySelectorAll(":scope > .split-view-panel-active")) {
      const tab = gBrowser.getTabForBrowser(panel.querySelector("browser"));
      if (!showing.has(tab) && !going(panel)) panel.classList.remove("split-view-panel-active");
    }
    if (active && active.tabs.some(tab => !doc.getElementById(tab.linkedPanel)?.classList.contains("split-view-panel-active"))) {
      gBrowser.showSplitViewPanels(active.tabs);
    }
    // And the pages of a split view you've left are put in the background, as any tab you leave
    // is (Firefox left them running as if on screen: their timers and drawing at full speed, and
    // a video there couldn't go to the video dock). Coming back, Firefox brings them back.
    for (const tab of anySplit ? gBrowser.tabs : []) {
      const browser = tab.linkedBrowser;
      if (!tab.splitview || showing.has(tab) || tab.selected || !browser?.docShellIsActive || going(doc.getElementById(tab.linkedPanel))) continue;
      if (PictureInPicture.isOriginatingBrowser(browser) || gBrowser._printPreviewBrowsers?.has(browser)) continue;
      browser.docShellIsActive = false;
    }
    // Two side by side too, on the same grid, with a divider of Astrelle's own: Firefox's own, after
    // the middle one of three closed, put the other two in the order it had them in, not where they
    // were (it never thought of a split view of three).
    if (layout) {
      tabpanels.setAttribute("aether-layout", layout.id);
      tabpanels.style.setProperty("--aether-split-areas", layout.areas);
      const { cols, rows } = sizesOf(active, layout);
      tabpanels.style.setProperty("--aether-split-cols", cols.map(f => `minmax(0, ${f}fr)`).join(" "));
      tabpanels.style.setProperty("--aether-split-rows", rows.map(f => `minmax(0, ${f}fr)`).join(" "));
    } else {
      tabpanels.removeAttribute("aether-layout");
      for (const name of ["--aether-split-areas", "--aether-split-cols", "--aether-split-rows"]) tabpanels.style.removeProperty(name);
    }
    glidePanes(active);
    gutters(active, layout);
    if (rowsBefore) glideList(rowsBefore);
  };
  // The panes of the split view you're on changed (another layout, one more, one fewer, two
  // swapped; split just now, or separated). Panes swapped or laid out anew glide (and stretch) from
  // where they were to where they are, on a calm spring, once their pages show their new size; a
  // change while they're still gliding takes them on from where they are, at the speed they have.
  // A page joining slides in from the edge of the page area it's at, pushing the pages already there
  // into their smaller places as it comes (split just now, yours from the whole area): all of them
  // together, on the same spring, so their edges go as one, once their pages show their new sizes
  // (stretched to where they are on the way). One leaving (separated, or taken out) slides out to
  // its edge, off the pages that stay. Moving and stretching only, on the graphics card.
  let lastPanes = { sv: null, rects: new Map(), tab: null };
  const GLIDE = "aether-pane-glide";
  // The pages' spring: settled (within 2%) after SETTLE ms, never passing its place. (On the tab
  // highlight's livelier one, a whole page swung past its place and back, 7 px as two swapped, and
  // looked as if it shook as it settled.) And as an easing (a page sliding in, over 460 ms), what's
  // left of its way fading out over its last quarter, so it lands exactly in place.
  const SETTLE = 330, DAMPING = 0.97, GLIDE_TIME = Math.round(SETTLE * 1.4);
  const CALM = (() => {
    const way = spring(0, 0, 1, DAMPING, SETTLE);
    return `linear(${Array.from({ length: 41 }, (_, i) => {
      const t = i / 40, u = Math.max(0, (t - 0.75) / 0.25);
      return +(1 + (way(t * GLIDE_TIME)[0] - 1) * (1 - u * u * (3 - 2 * u))).toFixed(4);
    }).join(", ")})`;
  })();
  const leaving = new Map(); // panel -> its slide out
  // Out of sight past the page area's edge, from a pane at `rect` (as parts of the area): to the side
  // it's at in its split view (across first: the left one to the left), else the nearest edge.
  // (Seen over the page area only, below, it passes under the sidebar's or the toolbar's edge.)
  const away = (rect, area) => {
    const gaps = { left: rect.left, right: 1 - rect.left - rect.width, top: rect.top, bottom: 1 - rect.top - rect.height };
    const across = { left: "right", right: "left", top: "bottom", bottom: "top" };
    const side = ["left", "right", "top", "bottom"].find(s => gaps[s] < 0.01 && gaps[across[s]] > 0.01)
      ?? Object.keys(gaps).reduce((a, b) => (gaps[b] < gaps[a] ? b : a));
    const margin = 24; // its shadow too
    return {
      right: [(1 - rect.left) * area.width + margin, 0], left: [-(rect.left + rect.width) * area.width - margin, 0],
      bottom: [0, (1 - rect.top) * area.height + margin], top: [0, -(rect.top + rect.height) * area.height - margin],
    }[side];
  };
  // (Seen over the page area only while one slides: not over the sidebar or the toolbar.)
  let sliding = 0;
  const slid = animation => {
    if (!sliding++) tabpanels.setAttribute("aether-panes-sliding", "");
    animation.finished.catch(() => {}).finally(() => !--sliding && tabpanels.removeAttribute("aether-panes-sliding"));
    return animation;
  };
  // In once its page has drawn (a page just opening, once it's loaded that far; 200 ms at most):
  // before, it was a page's empty frame sliding in, unseen till it was nearly there. (With
  // `together`, started with the panes it pushes aside.)
  const slideIn = (panel, rect, area, together = null) => {
    const [dx, dy] = away(rect, area);
    const slide = slid(panel.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { id: GLIDE, duration: GLIDE_TIME, easing: CALM }));
    slide.pause();
    if (together) return void together.push(slide);
    (win.aetherWhenDrawn?.([panel.querySelector("browser")], 200) ?? Promise.resolve()).then(() => win.requestAnimationFrame(() => {
      if (slide.playState === "paused") slide.startTime = win.document.timeline.currentTime;
    }));
  };
  // Back as it was: in its place in the deck, hidden (not the page on show), and no longer drawn.
  const leftNow = panel => {
    const slide = leaving.get(panel);
    if (!slide) return;
    leaving.delete(panel);
    slide.cancel();
    panel.classList.remove("aether-leaving");
    for (const name of ["position", "left", "top", "width", "height", "z-index", "margin"]) panel.style.removeProperty(name);
    const tab = gBrowser.getTabForBrowser(panel.querySelector("browser"));
    if (tab && !tab.selected && !tab.splitview) tab.linkedBrowser.docShellIsActive = gBrowser.shouldActivateDocShell(tab.linkedBrowser);
  };
  win.addEventListener("TabSelect", () => [...leaving.keys()].forEach(leftNow), true);
  const slideOut = (tab, rect, area) => {
    const panel = doc.getElementById(tab.linkedPanel);
    if (!panel || tab.selected || tab.splitview) return;
    leftNow(panel);
    // (Still drawn, where it was and its size, over the page that stays.)
    panel.classList.add("aether-leaving");
    const want = { left: area.left + rect.left * area.width, top: area.top + rect.top * area.height };
    Object.assign(panel.style, { position: "absolute", left: "0px", top: "0px", width: `${rect.width * area.width}px`, height: `${rect.height * area.height}px`, zIndex: "2", margin: "0" });
    const placed = panel.getBoundingClientRect();
    Object.assign(panel.style, { left: `${want.left - placed.left}px`, top: `${want.top - placed.top}px` });
    tab.linkedBrowser.docShellIsActive = true;
    const [dx, dy] = away(rect, area);
    // (Off at once, gathering speed as it goes: easing out of a standstill as slowly as things
    // leaving usually do, it sat there a moment first.)
    const slide = slid(panel.animate([{ translate: "0 0" }, { translate: `${dx}px ${dy}px` }], { id: GLIDE, duration: 380, easing: "cubic-bezier(0.35, 0, 0.65, 1)", fill: "forwards" }));
    leaving.set(panel, slide);
    slide.finished.then(() => whenStill(win)).then(() => leftNow(panel), () => {});
  };
  const glidePanes = sv => {
    const selected = gBrowser.selectedTab;
    // (No split view now or just before: nothing to glide, nothing to measure.)
    if (!sv && !lastPanes.sv) {
      lastPanes = { sv: null, rects: new Map(), tab: selected };
      return;
    }
    const area = tabpanels.getBoundingClientRect();
    if (!area.width || !area.height) return;
    // (Places as parts of the page's area: the page moving as a whole, as compact mode's sidebar
    // pushes it aside, or the window resized, isn't a pane moving.)
    const part = r => ({ left: (r.left - area.left) / area.width, top: (r.top - area.top) / area.height,
                         width: r.width / area.width, height: r.height / area.height });
    // Where a pane rests (any glide set aside).
    const measure = panel => {
      if (!panel.getAnimations().some(running => running.id === GLIDE)) return part(panel.getBoundingClientRect());
      panel.style.setProperty("transform", "none", "important");
      panel.style.setProperty("translate", "none", "important");
      const rests = part(panel.getBoundingClientRect());
      panel.style.removeProperty("transform");
      panel.style.removeProperty("translate");
      return rests;
    };
    const same = (a, b) => Math.abs(a.left - b.left) < 0.002 && Math.abs(a.top - b.top) < 0.002
      && Math.abs(a.width - b.width) < 0.002 && Math.abs(a.height - b.height) < 0.002;
    const KEYS = ["left", "top", "width", "height"];
    // Where a pane's glide has it now and how fast it's taking it there (parts of the area, a ms),
    // if it's on one: from the glide's own way. (Not as laid out now: in its new place, with its
    // glide's movement from the old one, it's nowhere it was ever seen.)
    const moment = win.performance.now();
    const gliding = panel => {
      const way = panel.aetherGlide;
      if (!way || way.animation.playState !== "running" || way.animation.startTime === null) return null;
      const t = moment - way.animation.startTime;
      if (t >= way.duration) return null;
      const a = way.at(Math.max(t - 1, 0)), b = way.at(t + 1), per = t + 1 - Math.max(t - 1, 0);
      return { box: way.at(t), speed: Object.fromEntries(KEYS.map(k => [k, (b[k] - a[k]) / per])) };
    };
    const glide = (panel, from, to, speed = null, together = null) => {
      for (const running of panel.getAnimations()) if (running.id === GLIDE) running.cancel();
      if (!to.width || !to.height || (same(from, to) && !speed)) return;
      const ways = KEYS.map(k => spring(from[k], speed?.[k] ?? 0, to[k], DAMPING, SETTLE));
      const duration = GLIDE_TIME, fade = duration / 4;
      // (What's left of its way faded out over its last quarter: it lands without a snap.)
      const at = t => {
        if (t >= duration) return to;
        const box = Object.fromEntries(KEYS.map((k, i) => [k, ways[i](t)[0]]));
        const u = (t - (duration - fade)) / fade;
        if (u <= 0) return box;
        const keep = 1 - u * u * (3 - 2 * u);
        return Object.fromEntries(KEYS.map(k => [k, to[k] + (box[k] - to[k]) * keep]));
      };
      // About the pane's own transform-origin (an animation of nothing but the transform runs on
      // the graphics card); a frame of its way every 8 ms.
      const [ox, oy] = win.getComputedStyle(panel).transformOrigin.split(" ").map(parseFloat);
      const steps = Math.round(duration / 8), keyframes = [];
      for (let i = 0; i <= steps; i++) {
        const box = at((duration * i) / steps);
        const sx = box.width / to.width, sy = box.height / to.height;
        const dx = (box.left - to.left) * area.width + (sx - 1) * ox, dy = (box.top - to.top) * area.height + (sy - 1) * oy;
        keyframes.push(i === steps ? { transform: "none", offset: 1 }
          : { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`, offset: i / steps });
      }
      const animation = panel.animate(keyframes, { id: GLIDE, duration });
      panel.aetherGlide = { animation, at, duration };
      // On its way already: it goes on at once, from that moment (stopping, it would stumble).
      // Else it waits for its page to show its new size (it's the page as it was, cut and
      // stretched, till then), as the other panes do; then whole from its first frame.
      if (speed) return void (animation.startTime = moment);
      animation.pause();
      if (together) return void together.push(animation);
      const browsers = (sv?.tabs ?? []).map(tab => tab.linkedBrowser);
      (win.aetherWhenDrawn?.(browsers) ?? Promise.resolve()).then(() => win.requestAnimationFrame(() => {
        if (animation.playState === "paused") animation.startTime = win.document.timeline.currentTime;
      }));
    };
    const moving = !reducedMotion.matches && !doc.documentElement.hasAttribute("inDOMFullscreen");
    const panels = sv ? sv.tabs.map(tab => [tab, doc.getElementById(tab.linkedPanel)]).filter(([, p]) => p) : [];
    const now = new Map();
    // Split just now, from the tab you were on: its page was the whole area.
    const fresh = sv && !lastPanes.sv && lastPanes.tab && sv.tabs.includes(lastPanes.tab);
    const together = []; // a page joining, and those it pushes aside: started as one
    for (const [tab, panel] of panels) {
      leftNow(panel);
      const rests = measure(panel);
      now.set(tab, rests);
      if (!moving) continue;
      if (fresh) {
        if (tab !== lastPanes.tab) slideIn(panel, rests, area, together);
        else glide(panel, { left: 0, top: 0, width: 1, height: 1 }, rests, null, together);
        continue;
      }
      if (lastPanes.sv !== sv) continue;
      const was = lastPanes.rects.get(tab);
      if (!was) slideIn(panel, rests, area, together);
      // From where it was; or, still gliding, from where it is on its way, at its speed.
      else {
        const now = gliding(panel);
        if (now || !same(was, rests)) glide(panel, now?.box ?? was, rests, now?.speed, together);
      }
    }
    // Once the split view's pages show their new sizes (a joining page's loaded that far; 200 ms
    // at most), all of them off at once.
    if (together.length) {
      (win.aetherWhenDrawn?.(sv.tabs.map(tab => tab.linkedBrowser), 200) ?? Promise.resolve()).then(() => win.requestAnimationFrame(() => {
        const at = win.document.timeline.currentTime;
        for (const animation of together) if (animation.playState === "paused") animation.startTime = at;
      }));
    }
    // Pages that were in it and aren't now (separated, or taken out): out to their edges. (Not
    // when you've gone to another tab: they go as the page you leave does, scripts/tab-open.mjs.)
    if (moving && lastPanes.sv && (lastPanes.sv === sv || (!sv && lastPanes.rects.has(selected)))) {
      // (Where they were in the page area as it was: out of a split view, it's a few px bigger.)
      for (const [tab, rect] of lastPanes.rects) {
        if (!now.has(tab) && tab.isConnected) slideOut(tab, rect, lastPanes.area ?? area);
      }
    }
    // (Moved, they've moved under the compact sidebar's glass too, scripts/hover-glass.mjs: said
    // now, and again once they've stopped, to be measured where they rest.)
    const moved = sv !== lastPanes.sv || now.size !== lastPanes.rects.size
      || [...now].some(([tab, r]) => !lastPanes.rects.has(tab) || !same(r, lastPanes.rects.get(tab)));
    lastPanes = { sv, rects: now, tab: sv ? null : selected, area };
    if (moved) {
      win.dispatchEvent(new win.CustomEvent("AstrelleSplitPanesMoved"));
      whenStill(win).then(() => win.dispatchEvent(new win.CustomEvent("AstrelleSplitPanesMoved")));
    }
  };
  // The panes' order: as the tabs are, unless panes were swapped (a pane's place kept with its tab),
  // and kept as one of them goes: the others stay where they were, in the same order.
  const SLOT = "aether-split-slot";
  const SPLIT_ID = "aether-split-of";
  // A pane closed and reopened (Ctrl+Shift+T): back in its split view, if it's still here with
  // room, in its place and the layout it had there.
  gBrowser.tabContainer.addEventListener("SSTabRestored", event => {
    const tab = event.target;
    const id = !restoring && !tab.splitview && SessionStore.getCustomTabValue(tab, SPLIT_ID);
    if (!id) return;
    const sv = [...doc.querySelectorAll("tab-split-view-wrapper")].find(w => String(w.splitViewId) === id);
    if (!sv || sv.tabs.length >= 4) return SessionStore.deleteCustomTabValue(tab, SPLIT_ID);
    const layout = SessionStore.getCustomTabValue(tab, KEY);
    addToSplit(sv, tab);
    if (LAYOUTS.some(l => l.id === layout && l.count === sv.tabs.length)) setLayout(sv, layout);
  });
  const ordered = sv => {
    const tabs = sv.tabs;
    const place = (tab, i) => {
      const slot = parseInt(SessionStore.getCustomTabValue(tab, SLOT));
      return Number.isFinite(slot) ? slot : 100 + i;
    };
    return tabs.map((tab, i) => [tab, place(tab, i)]).sort((x, y) => x[1] - y[1]).map(([tab]) => tab);
  };
  // The panes change places (swapped, reversed). (arrange then glides them there: glidePanes.)
  const rearrange = (sv, change) => {
    change();
    arrange();
  };
  const setOrder = order => order.forEach((tab, k) => SessionStore.setCustomTabValue(tab, SLOT, String(k)));
  // Two panes trade places.
  const swap = (from, to) => {
    const sv = from.splitview;
    if (!sv || to.splitview !== sv || from === to) return;
    rearrange(sv, () => {
      const order = ordered(sv);
      const i = order.indexOf(from), j = order.indexOf(to);
      [order[i], order[j]] = [order[j], order[i]];
      setOrder(order);
    });
  };
  // Firefox's "Reverse" (its tab menu, the menu under a pane): all the panes, in the other order
  // (Firefox's swaps the first two), gliding there.
  const Wrapper = win.customElements.get("tab-split-view-wrapper");
  Wrapper.prototype.aetherFirefoxReverse ??= Wrapper.prototype.reverseTabs;
  const firefoxReverse = Wrapper.prototype.aetherFirefoxReverse;
  if (Wrapper.prototype.reverseTabs === firefoxReverse) {
    Wrapper.prototype.reverseTabs = function (...args) {
      // (Each window has its own kind of split view: this one's.)
      const reverse = () => setOrder(ordered(this).reverse());
      return rearrange(this, reverse);
    };
  }
  // One more pane (a New Tab page, ready to type in), up to four.
  const addPane = sv => {
    if (sv.tabs.length >= 4) return;
    const fresh = gBrowser.addTrustedTab(win.BROWSER_NEW_TAB_URL);
    addToSplit(sv, fresh);
    typeIn(fresh);
  };

  // Each pane's bar, at its top edge: drag its grip onto another pane to swap them, its layout
  // button for the layouts (the toolbar button's picker), + for one more pane, ✕ to close this one.
  // Unseen until the mouse comes near it.
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  // The mouse near the top edge of a pane, round its middle (seen on its way to the page): that
  // pane's bar opens. Looked at once a frame, and only with a split view on screen.
  let nearBar = null, nearAt = null, nearFrame = 0;
  const setNear = bar => {
    if (bar === nearBar) return;
    nearBar?.removeAttribute("aether-near");
    nearBar = bar;
    nearBar?.setAttribute("aether-near", "");
  };
  tabpanels.addEventListener("mousemove", event => {
    if (!gBrowser.selectedTab?.splitview) return;
    nearAt = event;
    if (nearFrame) return;
    nearFrame = win.requestAnimationFrame(() => {
      nearFrame = 0;
      const e = nearAt;
      // (By the screen: a page in this process tells of the mouse in its own terms.)
      const panel = [...tabpanels.querySelectorAll(":scope > .split-view-panel-active")].find(p => {
        const r = p.getBoundingClientRect();
        return e.screenX >= p.screenX && e.screenX < p.screenX + r.width && e.screenY >= p.screenY && e.screenY < p.screenY + r.height;
      });
      const bar = panel?.querySelector(".aether-pane-bar");
      if (!bar) return setNear(null);
      const width = panel.getBoundingClientRect().width;
      setNear(e.screenY - panel.screenY < 40 && Math.abs(e.screenX - (panel.screenX + width / 2)) < Math.max(90, width * 0.2) ? bar : null);
    });
  }, true);
  tabpanels.addEventListener("mouseout", event => {
    if (!tabpanels.contains(event.relatedTarget)) setNear(null);
  }, true);

  const bars = () => {
    const active = gBrowser.selectedTab?.splitview;
    for (const bar of doc.querySelectorAll(".aether-pane-bar")) {
      if (!active || !active.tabs.includes(bar.aetherTab)) bar.remove();
    }
    if (!active) return;
    for (const tab of active.tabs) {
      const stack = doc.getElementById(tab.linkedPanel)?.querySelector(".browserStack");
      if (!stack) continue;
      let bar = stack.querySelector(":scope > .aether-pane-bar");
      if (!bar) {
        bar = makeBar(tab);
        stack.append(bar);
      }
      bar.querySelector(".aether-pane-add").hidden = active.tabs.length >= 4;
      // A split view just made: its bars open for a moment, to be seen.
      if (newSplits.has(active)) {
        bar.setAttribute("aether-hint", "");
        win.setTimeout(() => bar.removeAttribute("aether-hint"), 1800);
      }
    }
    newSplits.delete(active);
  };
  const newSplits = new WeakSet();
  const firefoxSplit = gBrowser.addTabSplitView;
  gBrowser.addTabSplitView = function (...args) {
    const sv = firefoxSplit.apply(this, args);
    if (sv && !restoring && !args[1]?.aetherQuiet) newSplits.add(sv);
    return sv;
  };
  const makeBar = tab => {
    const bar = doc.createElement("div");
    bar.className = "aether-pane-bar";
    bar.aetherTab = tab;
    const button = (className, label) => {
      const b = doc.createElement("button");
      b.className = className;
      b.title = tr(label);
      b.setAttribute("aria-label", b.title);
      bar.append(b);
      return b;
    };
    const grip = button("aether-pane-grip", "astrelle-split-pane-move");
    const layoutButton = button("aether-pane-layout", "astrelle-split-pane-layout");
    layoutButton.addEventListener("click", () => {
      if (!tab.selected) gBrowser.selectedTab = tab;
      pick(layoutButton);
    });
    button("aether-pane-add", "astrelle-split-pane-add").addEventListener("click", () => tab.splitview && addPane(tab.splitview));
    button("aether-pane-close", "astrelle-split-pane-close").addEventListener("click", () => gBrowser.removeTab(tab, { animate: true }));
    // Search in this pane, first in its bar (away from ✕): the pane is made the tab you're on, and
    // the address bar floats out of this button for it (scripts/floating-urlbar.mjs).
    const search = button("aether-pane-search", "astrelle-split-pane-search");
    search.textContent = tr("astrelle-split-pane-search-label");
    bar.prepend(search);
    // It never takes the focus itself (a click on it had the focus come back to it from the
    // address bar, which then went back to its place), nor does the pane's own click see it.
    search.addEventListener("mousedown", event => {
      event.preventDefault();
      event.stopPropagation();
    });
    search.addEventListener("click", event => {
      event.stopPropagation();
      if (!tab.selected) gBrowser.selectedTab = tab;
      // Once Firefox has put the focus in the pane it switched to, which would take it back.
      win.setTimeout(() => doc.getElementById("urlbar")?.dispatchEvent(new win.CustomEvent("AetherSearchFrom", { detail: search })), 0);
    });
    // By keyboard (the grip focused): an arrow swaps it with the pane that way.
    grip.addEventListener("keydown", event => {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      const sv = tab.splitview;
      if (!dir || !sv) return;
      event.preventDefault();
      const rect = t => doc.getElementById(t.linkedPanel).getBoundingClientRect();
      const from = rect(tab), cx = from.left + from.width / 2, cy = from.top + from.height / 2;
      const flip = win.getComputedStyle(doc.documentElement).direction === "rtl" && dir[0] ? -1 : 1;
      const [dx, dy] = [dir[0] * flip, dir[1]];
      const next = sv.tabs.filter(t => t !== tab).map(t => [t, rect(t)])
        .filter(([, r]) => (dx ? Math.sign(r.left + r.width / 2 - cx) === dx && r.top < from.bottom && r.bottom > from.top
                              : Math.sign(r.top + r.height / 2 - cy) === dy && r.left < from.right && r.right > from.left))
        .sort((a, b) => Math.hypot(a[1].left - from.left, a[1].top - from.top) - Math.hypot(b[1].left - from.left, b[1].top - from.top))[0];
      if (next) {
        swap(tab, next[0]);
        win.requestAnimationFrame(() => doc.getElementById(tab.linkedPanel)?.querySelector(".aether-pane-grip")?.focus());
      }
    });
    // Dragging the grip: the pane under the mouse lights up; let go over it, and they swap.
    grip.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);
      const panel = doc.getElementById(tab.linkedPanel);
      panel.setAttribute("aether-pane-moving", "");
      let target = null;
      const over = e => {
        const el = doc.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains("split-view-panel-active"));
        const next = el && el !== panel ? gBrowser.getTabForBrowser(el.querySelector("browser")) : null;
        if (next === target) return;
        target && doc.getElementById(target.linkedPanel)?.removeAttribute("aether-pane-target");
        target = next;
        target && doc.getElementById(target.linkedPanel)?.setAttribute("aether-pane-target", "");
      };
      const done = e => {
        grip.removeEventListener("pointermove", over);
        panel.removeAttribute("aether-pane-moving");
        target && doc.getElementById(target.linkedPanel)?.removeAttribute("aether-pane-target");
        if (e.type === "pointerup" && target) swap(tab, target);
      };
      grip.addEventListener("pointermove", over);
      grip.addEventListener("pointerup", done, { once: true });
      grip.addEventListener("pointercancel", done, { once: true });
    });
    return bar;
  };

  // ----- Resizing the panes --------------------------------------------------------------------
  // Between the panes of a layout (two side by side is Firefox's own, with its divider), the gaps
  // are dividers too: drag one, and the panes on either side of it share the room differently.
  // The sizes are kept with the split view's tabs (across restarts), until its layout or number of
  // panes changes.
  const SIZES = "aether-split-sizes";
  const grid = layout => layout.areas.match(/"[^"]*"/g).map(row => row.slice(1, -1).trim().split(/\s+/));
  const sizesOf = (sv, layout) => {
    const cells = grid(layout);
    const even = n => Array(n).fill(1);
    try {
      const saved = JSON.parse(SessionStore.getCustomTabValue(sv.tabs[0], SIZES) || "null");
      if (saved?.layout === layout.id && saved.cols?.length === cells[0].length && saved.rows?.length === cells.length) return saved;
    } catch {}
    return { layout: layout.id, cols: even(cells[0].length), rows: even(cells.length) };
  };
  const saveSizes = (sv, sizes) => {
    for (const tab of sv.tabs) SessionStore.setCustomTabValue(tab, SIZES, JSON.stringify(sizes));
  };
  const tabbox = doc.getElementById("tabbrowser-tabbox");
  // The dividers: one for each stretch of gap between two different panes, in the page's box (so
  // they move with the page), over the gap.
  const gutters = (sv, layout) => {
    for (const el of tabbox.querySelectorAll(":scope > .aether-split-gutter")) el.remove();
    if (!sv || !layout || doc.documentElement.hasAttribute("inDOMFullscreen")) return;
    const cells = grid(layout);
    const box = tabbox.getBoundingClientRect();
    // Where a pane rests (glidePanes has just measured it, as a part of the page's area), not where
    // it's seen mid-glide.
    const area = tabpanels.getBoundingClientRect();
    const paneRect = letter => {
      const part = lastPanes.sv === sv && lastPanes.rects.get(ordered(sv)[PANES.indexOf(letter)]);
      if (!part) return null;
      const left = area.left + part.left * area.width, top = area.top + part.top * area.height;
      return { left, top, right: left + part.width * area.width, bottom: top + part.height * area.height };
    };
    const add = (axis, index, a, b) => {
      const ra = paneRect(a), rb = paneRect(b);
      if (!ra || !rb) return;
      const el = doc.createElement("div");
      el.className = "aether-split-gutter";
      el.dataset.axis = axis;
      el.dataset.index = index;
      if (axis === "col") {
        const left = (ra.right + rb.left) / 2, top = Math.max(ra.top, rb.top), bottom = Math.min(ra.bottom, rb.bottom);
        Object.assign(el.style, { left: `${left - 4 - box.left}px`, top: `${top - box.top}px`, width: "8px", height: `${bottom - top}px` });
      } else {
        const top = (ra.bottom + rb.top) / 2, left = Math.max(ra.left, rb.left), right = Math.min(ra.right, rb.right);
        Object.assign(el.style, { top: `${top - 4 - box.top}px`, left: `${left - box.left}px`, height: "8px", width: `${right - left}px` });
      }
      el.addEventListener("pointerdown", event => resize(event, el, sv, layout, axis, index));
      // By keyboard: focused (Tab), the arrows move it a little.
      el.tabIndex = 0;
      el.setAttribute("role", "separator");
      el.setAttribute("aria-orientation", axis === "col" ? "vertical" : "horizontal");
      el.setAttribute("aria-label", tr("astrelle-split-pane-resize"));
      el.addEventListener("keydown", event => {
        const step = axis === "col" ? { ArrowLeft: -1, ArrowRight: 1 }[event.key] : { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const sizes = sizesOf(sv, layout);
        const tracks = axis === "col" ? sizes.cols : sizes.rows;
        const rtl = axis === "col" && win.getComputedStyle(doc.documentElement).direction === "rtl" ? -1 : 1;
        const pair = tracks[index] + tracks[index + 1], move = pair * 0.05 * step * rtl;
        const first = Math.min(Math.max(tracks[index] + move, pair / 6), pair - pair / 6);
        tracks[index + 1] = pair - first;
        tracks[index] = first;
        saveSizes(sv, sizes);
        lastPanes = { sv: null, rects: new Map(), tab: null };
        arrange();
        // (The same divider, made again, keeps the focus.)
        win.requestAnimationFrame(() => tabbox.querySelector(`:scope > .aether-split-gutter[data-axis="${axis}"][data-index="${index}"]`)?.focus());
      });
      tabbox.append(el);
    };
    for (let r = 0; r < cells.length; r++) {
      for (let c = 0; c + 1 < cells[r].length; c++) {
        if (cells[r][c] !== cells[r][c + 1] && (r === 0 || cells[r - 1][c] !== cells[r][c] || cells[r - 1][c + 1] !== cells[r][c + 1])) add("col", c, cells[r][c], cells[r][c + 1]);
      }
    }
    for (let r = 0; r + 1 < cells.length; r++) {
      for (let c = 0; c < cells[r].length; c++) {
        if (cells[r][c] !== cells[r + 1][c] && (c === 0 || cells[r][c - 1] !== cells[r][c] || cells[r + 1][c - 1] !== cells[r + 1][c])) add("row", r, cells[r][c], cells[r + 1][c]);
      }
    }
  };
  // Dragging a divider: the two tracks either side of it share their room as the pointer says,
  // none smaller than a sixth of it.
  const resize = (event, el, sv, layout, axis, index) => {
    if (event.button !== 0) return;
    event.preventDefault();
    el.setPointerCapture(event.pointerId);
    el.setAttribute("dragging", "");
    const sizes = sizesOf(sv, layout);
    const tracks = axis === "col" ? sizes.cols : sizes.rows;
    const area = tabpanels.getBoundingClientRect();
    const length = axis === "col" ? area.width : area.height;
    const gap = 8 * (tracks.length - 1);
    const unit = (length - gap) / tracks.reduce((a, b) => a + b, 0);
    const before = tracks.slice(0, index).reduce((a, b) => a + b, 0) * unit + 8 * index;
    const pair = (tracks[index] + tracks[index + 1]) * unit;
    const start = (axis === "col" ? area.left : area.top) + before;
    const move = e => {
      const at = (axis === "col" ? e.clientX : e.clientY) - start;
      const first = Math.min(Math.max(at - 4, pair / 6), pair - pair / 6);
      tracks[index] = first / unit;
      tracks[index + 1] = (pair - first) / unit;
      tabpanels.style.setProperty(axis === "col" ? "--aether-split-cols" : "--aether-split-rows", tracks.map(f => `minmax(0, ${f}fr)`).join(" "));
    };
    const done = () => {
      el.removeEventListener("pointermove", move);
      el.removeAttribute("dragging");
      saveSizes(sv, sizes);
      lastPanes = { sv: null, rects: new Map(), tab: null }; // (a pane resized by hand doesn't glide)
      arrange();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", done, { once: true });
    el.addEventListener("pointercancel", done, { once: true });
  };
  // The page's area resized (the window, the sidebar dragged wider, tabs moved on top, compact
  // mode): the dividers follow the panes, a frame later (once they've been laid out).
  let regutter = 0;
  new win.ResizeObserver(() => {
    win.cancelAnimationFrame(regutter);
    regutter = win.requestAnimationFrame(() => {
      const sv = gBrowser.selectedTab?.splitview;
      if (sv) gutters(sv, layoutOf(sv));
    });
  }).observe(tabpanels);

  const setLayout = (sv, id) => {
    sv.setAttribute("aether-layout", id);
    for (const tab of sv.tabs) SessionStore.setCustomTabValue(tab, KEY, id);
    arrange();
  };

  // A layout picked: the current tab split that way, with new tabs for the panes it needs (or,
  // split already, its tabs added to, or the last ones let go of).
  const choose = id => {
    const layout = LAYOUTS.find(l => l.id === id);
    const tab = gBrowser.selectedTab;
    if (!layout || !tab || tab.hidden || tab.pinned) return;
    const wasPinned = isPinnedSplit(tab);
    let sv = tab.splitview;
    const have = sv ? sv.tabs.length : 1;
    const fresh = [];
    for (let i = have; i < layout.count; i++) fresh.push(gBrowser.addTrustedTab(win.BROWSER_NEW_TAB_URL));
    if (!sv) {
      sv = gBrowser.addTabSplitView([tab, ...fresh], { insertBefore: tab, trigger: "keyboard_shortcut" });
    } else if (fresh.length) {
      sv.addTabs(fresh);
    } else if (have > layout.count) {
      // Fewer panes: which pages leave is yours to choose. They stay open, as tabs of their own.
      const was = sv;
      takeOut(was, have - layout.count, leaving => {
        const keep = was.tabs.filter(t => !leaving.includes(t) && t.isConnected);
        if (!keep.length) return;
        if (!keep.includes(gBrowser.selectedTab)) gBrowser.selectedTab = keep[0];
        was.unsplitTabs("menu_separate");
        const now = keep.length > 1 ? gBrowser.addTabSplitView(keep, { insertBefore: keep[0], trigger: "keyboard_shortcut", aetherQuiet: true }) : null;
        if (!now) return;
        if (wasPinned) keepPinned(now);
        setLayout(now, id);
      });
      return;
    }
    if (!sv) return;
    if (wasPinned) keepPinned(sv);
    setLayout(sv, id);
    if (fresh.length) typeIn(fresh[0]);
  };
  // Choosing the pages that leave a split view, for a layout with fewer panes: each pane shows
  // "Take this page out of Split View" over its page; a click picks it (again, unpicks it), and
  // once enough are picked, the layout is made of the rest. Esc, another tab chosen outside it, or
  // one of its tabs closing, and it's left as it was.
  let choosing = null;
  const takeOut = (sv, count, done) => {
    choosing?.cancel();
    const picked = new Set();
    const covers = sv.tabs.map(tab => {
      const stack = doc.getElementById(tab.linkedPanel)?.querySelector(".browserStack");
      if (!stack) return null;
      const cover = doc.createElement("button");
      cover.className = "aether-pane-take-out";
      const title = doc.createElement("span");
      title.className = "aether-pane-take-out-title";
      title.textContent = tr("astrelle-split-take-out");
      const left = doc.createElement("span");
      left.className = "aether-pane-take-out-left";
      cover.append(title, left);
      cover.addEventListener("click", event => {
        event.stopPropagation();
        if (picked.has(tab)) picked.delete(tab);
        else picked.add(tab);
        cover.toggleAttribute("aether-picked", picked.has(tab));
        if (picked.size >= count) finish();
        else update();
      });
      stack.append(cover);
      return cover;
    }).filter(Boolean);
    const update = () => {
      for (const cover of covers) cover.lastChild.textContent = tr("astrelle-split-take-out-left", { count: count - picked.size });
    };
    const onKey = event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      end();
    };
    const onSelect = () => !sv.tabs.includes(gBrowser.selectedTab) && end();
    const onClose = event => sv.tabs.includes(event.target) && end();
    const end = () => {
      for (const cover of covers) cover.remove();
      win.removeEventListener("keydown", onKey, true);
      gBrowser.tabContainer.removeEventListener("TabSelect", onSelect);
      gBrowser.tabContainer.removeEventListener("TabClose", onClose);
      choosing = null;
    };
    const finish = () => {
      end();
      done([...picked]);
    };
    win.addEventListener("keydown", onKey, true);
    gBrowser.tabContainer.addEventListener("TabSelect", onSelect);
    gBrowser.tabContainer.addEventListener("TabClose", onClose);
    update();
    covers[0]?.focus();
    choosing = { cancel: end };
  };
  // A new pane: selected, and ready to type in: the address bar, floating over it
  // (scripts/floating-urlbar.mjs), goes where you type in it.
  const typeIn = tab => {
    gBrowser.selectedTab = tab;
    win.setTimeout(() => tab.selected && win.gURLBar.select(), 0);
  };

  // The picker: the layouts as small maps of the page, the current one lit; and Separate.
  let picker = null;
  const makePicker = () => {
    picker = doc.createXULElement("panel");
    picker.id = "aether-split-picker";
    picker.setAttribute("type", "arrow");
    picker.setAttribute("role", "dialog");
    picker.setAttribute("aria-label", tr("astrelle-split-view"));
    const box = doc.createElement("div");
    box.className = "aether-split-picker";
    const grid = doc.createElement("div");
    grid.className = "aether-split-layouts";
    for (const layout of LAYOUTS) {
      const button = doc.createElement("button");
      button.className = "aether-split-layout";
      button.dataset.layout = layout.id;
      button.title = tr(`astrelle-split-layout-${layout.id}`);
      button.setAttribute("aria-label", button.title);
      const map = doc.createElement("span");
      map.className = "aether-split-map";
      map.style.gridTemplateAreas = layout.areas;
      for (let i = 0; i < layout.count; i++) {
        const pane = doc.createElement("span");
        pane.style.gridArea = PANES[i];
        map.append(pane);
      }
      button.append(map);
      button.addEventListener("click", () => {
        picker.hidePopup();
        choose(layout.id);
      });
      grid.append(button);
    }
    const separate = doc.createElement("button");
    separate.className = "aether-split-separate";
    separate.textContent = tr("astrelle-split-separate");
    separate.addEventListener("click", () => {
      picker.hidePopup();
      if (gBrowser.selectedTab?.splitview) win.BrowserCommands.separateTabSplitView();
    });
    box.append(grid, separate);
    picker.append(box);
    doc.getElementById("mainPopupSet").append(picker);
    // By keyboard: on the layout you have (or the first), the arrows going round the grid, Enter
    // picking (the buttons' own).
    picker.addEventListener("popupshown", () => (grid.querySelector("[checked]") ?? grid.querySelector("button:not(:disabled)"))?.focus());
    grid.addEventListener("keydown", event => {
      const buttons = [...grid.querySelectorAll("button")];
      const at = buttons.indexOf(doc.activeElement);
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[event.key];
      if (at < 0 || !step) return;
      event.preventDefault();
      const rtl = win.getComputedStyle(grid).direction === "rtl" && Math.abs(step) === 1 ? -1 : 1;
      buttons[(at + step * rtl + buttons.length) % buttons.length].focus();
    });
  };
  const pick = anchor => {
    if (!picker) makePicker();
    const sv = gBrowser.selectedTab?.splitview;
    const current = sv && layoutOf(sv)?.id;
    for (const button of picker.querySelectorAll(".aether-split-layout")) {
      button.toggleAttribute("checked", button.dataset.layout === current);
      button.disabled = !!gBrowser.selectedTab?.pinned;
    }
    picker.querySelector(".aether-split-separate").hidden = !sv;
    // (Opened from a pane's bar, the bar stays open meanwhile.)
    const bar = anchor?.closest?.(".aether-pane-bar");
    bar?.setAttribute("aether-picking", "");
    picker.addEventListener("popuphidden", () => bar?.removeAttribute("aether-picking"), { once: true });
    // From its button, or a pane's; with neither in sight (the keyboard, compact mode), in the
    // middle of the window, high up.
    const from = anchor?.isConnected && anchor.checkVisibility() ? anchor : doc.getElementById(WIDGET);
    if (from?.checkVisibility()) picker.openPopup(from, "bottomleft topleft");
    else picker.openPopupAtScreen(win.mozInnerScreenX + win.innerWidth / 2 - 110, win.mozInnerScreenY + win.innerHeight * 0.25, false);
  };

  // Once for all that happens at once (a session restored tells of each tab), as soon as it has,
  // and before the next frame is drawn: on a timer alone, it could come after it, the panes shown
  // laid out anew for frames before they set off from where they were (a split made: your page cut
  // off at its new size, by an empty pane).
  let arranging = false;
  const arrangeSoon = () => {
    if (arranging) return;
    arranging = true;
    const now = () => {
      if (!arranging) return;
      arranging = false;
      arrange();
    };
    win.setTimeout(now, 0);
    win.requestAnimationFrame(now);
  };
  for (const type of ["TabSelect", "SplitViewCreated", "SplitViewRemoved", "TabSplitViewActivate", "TabSplitViewDeactivate", "SplitViewTabChange", "SSTabRestored"]) {
    win.addEventListener(type, arrangeSoon, true);
  }
  // And once the window has its tabs (moved here as a split view, "Move to New Window", it has
  // them before any of this is told).
  arrangeSoon();
  if (!win.gBrowserInit?.delayedStartupFinished) {
    const started = (subject, topic) => {
      if (subject !== win) return;
      Services.obs.removeObserver(started, "browser-delayed-startup-finished");
      arrangeSoon();
    };
    Services.obs.addObserver(started, "browser-delayed-startup-finished");
  }

  // For the command list (scripts/commands.mjs), and the toolbar button.
  win.aetherSplitView = { toggle: () => toggle(win), pick, choose, layoutOf, isPinnedSplit, swap, addPane, addToSplit, ordered, rearrange, setOrder };

  update();
}
