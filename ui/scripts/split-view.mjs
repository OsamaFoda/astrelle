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
import { moveAndStretch, startWhenDrawn } from "./motion.mjs";
import { CALM, TRAVEL, alike, paneStage, pushed } from "./pane-stage.mjs";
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
// A split view's last page, till Firefox has done away with the split view.
const ALONE = { id: "alone", count: 1, areas: '"a"' };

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
    const on = gBrowser.selectedTab, back = on?.splitview === sv ? on : lastIn.get(sv);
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
    // (Its rise added to any glide it's in, as a page joins.)
    if (face.aetherShown && face.aetherShown !== shown && !reducedMotion.matches) {
      const timing = { duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" };
      startWhenDrawn(
        name.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, id: "aether-split-name" }),
        name.animate([{ translate: "0 3px" }, { translate: "0 0" }], { ...timing, composite: "add" }),
      );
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
  // A split view made or separated, a tab joining one or taken out: the rows glide from where they
  // were, and a tab's icon, the one thing there is of it both in a row of its own and in its split
  // view's, goes along from the one to the other; so does its name, where both have it. Where it all
  // was is looked up before Firefox changes anything. (Looked up as Astrelle arranged it, after,
  // everything was in its new place already, and jumped there.)
  let listWas = null; // {rows, pages}, before the change under way
  // (Where something starts, and its middle down: on top, a split view's row isn't as tall as a tab,
  // nor is a page's icon where it has none.)
  const spotOf = r => ({ x: r.left, y: r.top + r.height / 2 });
  // Where a page is in the list: its row there, its icon and its name (if the row has it).
  const pageIn = tab => {
    const row = tab.splitview ?? tab;
    if (!tab.isConnected || tab.closing || !row.checkVisibility()) return null;
    const one = row !== tab, name = one ? row.querySelector(".aether-split-name") : tab.querySelector(".tab-label-container");
    const icon = tab.querySelector(".tab-icon-stack");
    if (!icon || !name) return null;
    const at = el => spotOf(el.getBoundingClientRect());
    return { row, at: at(row), icon: at(icon), name: !one || shownIn(row) === tab ? at(name) : null, moves: { icon: one ? tab : icon, name } };
  };
  // (Tabs opened just now, for the split view, haven't been seen in the list: it's looked at without
  // them. They come in where they are, scripts/tab-open.mjs.)
  const unseen = new Set();
  gBrowser.tabContainer.addEventListener("TabOpen", ({ target: tab }) => {
    unseen.add(tab);
    win.requestAnimationFrame(() => win.setTimeout(() => unseen.delete(tab), 0));
  }, true);
  const listAboutToChange = tabs => {
    if (flying || restoring || reducedMotion.matches || !win.gBrowserInit?.delayedStartupFinished) return;
    const without = [...unseen].filter(tab => tab.isConnected && !tab.splitview);
    for (const tab of without) tab.style.display = "none";
    listWas ??= { rows: new Map([...listNow()].map(([el, r]) => [el, spotOf(r)])), pages: new Map() };
    for (const tab of tabs) if (!listWas.pages.has(tab)) listWas.pages.set(tab, unseen.has(tab) ? null : pageIn(tab));
    for (const tab of without) tab.style.removeProperty("display");
  };
  const glideChange = ({ rows, pages }) => {
    // (All of it measured before any of it moves.)
    const now = new Map([...pages.keys()].map(tab => [tab, pageIn(tab)]));
    // (A row that's new, a split view's or a tab's own again, comes from the one its page was in.)
    for (const named of [true, false]) {
      for (const [tab, page] of now) {
        if (page && pages.get(tab) && !rows.has(page.row) && (page.name || !named)) rows.set(page.row, pages.get(tab).at);
      }
    }
    const from = new Map();
    for (const [el, was] of rows) {
      if (!el.isConnected || !el.checkVisibility() || (el.localName === "tab" && el.splitview)) continue;
      const { x, y } = spotOf(el.getBoundingClientRect());
      from.set(el, [was.x - x, was.y - y]);
    }
    // (With its pages on their way too, the list goes as they do, and sets off with them.)
    const timing = stage.going ? { duration: TRAVEL, easing: CALM } : { duration: 340, easing: SPRING };
    const glide = (el, dx, dy) => {
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) stage.along(el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { ...timing, composite: "add", fill: "backwards" }));
    };
    for (const [el, [dx, dy]] of from) glide(el, dx, dy);
    for (const [tab, page] of now) {
      const before = pages.get(tab);
      if (!page || !before) continue;
      // (Less what its row does.)
      const [rx, ry] = from.get(page.row) ?? [0, 0];
      glide(page.moves.icon, before.icon.x - page.icon.x - rx, before.icon.y - page.icon.y - ry);
      if (!page.name) continue;
      if (before.name) glide(page.moves.name, before.name.x - page.name.x - rx, before.name.y - page.name.y - ry);
      else page.moves.name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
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
  // Its panes: one closing has left it already (its tab goes a moment later, scripts/tab-close.mjs).
  const openIn = sv => ordered(sv).filter(tab => !tab.closing);
  const panelOf = tab => doc.getElementById(tab.linkedPanel);
  const layoutOf = sv => {
    const n = openIn(sv).length;
    if (n === 1) return ALONE;
    const chosen = LAYOUTS.find(l => l.id === sv.getAttribute("aether-layout") && l.count === n);
    return chosen ?? LAYOUTS.find(l => l.count === n) ?? null;
  };
  const tabpanels = doc.getElementById("tabbrowser-tabpanels");
  const going = panel => panel?.classList.contains("aether-going"); // (dissolving away, scripts/tab-open.mjs)
  // Each split view's tabs, and the panes of the one showing, take their place in its layout.
  const arrange = () => {
    // (The list's rows glide as it changes, unless a split view is flying to or from its tile, which
    // glides them itself.)
    // (With no split views at all, little to do: the list's rows aren't measured on every tab switch.)
    const anySplit = !!doc.querySelector("tab-split-view-wrapper, .aether-pinned-split, #tabbrowser-tabpanels[aether-layout]");
    const was = listWas;
    listWas = null;
    const rowsBefore = was || !anySplit || flying || restoring || reducedMotion.matches ? null : listNow();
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
      sv.style.setProperty("--aether-split-count", openIn(sv).length);
      for (const tab of sv.tabs) if (tab.closing) doc.getElementById(tab.linkedPanel)?.removeAttribute("aether-pane");
      openIn(sv).forEach((tab, i) => {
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
      tabbox.style.setProperty("--aether-split-areas", layout.areas);
      shareOut(sizesOf(active, layout));
    } else {
      tabpanels.removeAttribute("aether-layout");
      for (const name of ["--aether-split-areas", "--aether-split-cols", "--aether-split-rows"]) tabbox.style.removeProperty(name);
    }
    shade(layout ? openIn(active).length : 0);
    movePanes();
    gutters(active, layout);
    if (was && !flying) glideChange(was);
    else if (rowsBefore) glideList(rowsBefore);
  };
  // Where the pages on show are on the page area, in px, as styles/aether.css lays them out: the split
  // view's panes (at the sizes given, while a divider is dragged), or the page you're on.
  const GAP = 8;
  const placesNow = () => {
    const { width, height } = tabpanels.getBoundingClientRect();
    const whole = { x: 0, y: 0, w: width, h: height };
    const sv = gBrowser.selectedTab?.splitview, layout = sv && layoutOf(sv);
    if (!layout) return new Map([[gBrowser.selectedTab, whole]]);
    const cells = grid(layout), sizes = sizesOf(sv, layout);
    const tracks = (parts, length) => {
      const unit = (length - GAP * (parts.length - 1)) / parts.reduce((a, b) => a + b, 0);
      let at = 0;
      return parts.map(part => {
        const track = [at, at + part * unit];
        at = track[1] + GAP;
        return track;
      });
    };
    const cols = tracks(sizes.cols, width), rows = tracks(sizes.rows, height);
    const rtl = win.getComputedStyle(tabpanels).direction === "rtl";
    return new Map(openIn(sv).map((tab, i) => {
      const at = cells.flatMap((row, r) => row.flatMap((letter, c) => (letter === PANES[i] ? [[r, c]] : [])));
      const [[r1, c1], [r2, c2]] = [at[0], at.at(-1)];
      const [x, right, y, bottom] = [cols[c1][0], cols[c2][1], rows[r1][0], rows[r2][1]];
      return [tab, { x: rtl ? width - right : x, y, w: right - x, h: bottom - y }];
    }));
  };
  // The pages on show changed: a split view made, a page joining it or leaving it, another layout, two
  // panes swapped. They go to their new places as pictures of them (scripts/pane-stage.mjs), all on
  // one calm spring, set off together: a page joining comes in from the edge it's at, pushing those
  // already there into their smaller places; one leaving sinks away where it is, as those that stay
  // take its room over it. A change while they're on their way
  // takes them on from where they are, at the speed they have.
  const stage = paneStage(win);
  let panes = new Map(); // tab -> its place, as they were last
  let picked = null; // the tab you were on then
  let asked = null; // {was, picked} before a change whose pictures are still on their way
  // (Ended before it set off, the page area resized: the next one sets off from where they are by then.)
  const stopped = () => {
    asked = null;
    stage.end();
  };
  const moves = () => !reducedMotion.matches && !restoring && win.gBrowserInit?.delayedStartupFinished && !doc.documentElement.hasAttribute("inDOMFullscreen");
  const same = (a, b) => a.size === b.size && [...a].every(([tab, place]) => b.has(tab) && alike(place, b.get(tab)));
  // About to change, before Firefox has made anything of it: the pages on show stay as they are till
  // there are pictures of them. (Laid out anew first, your page was seen for a frame or more at its
  // new size beside an empty pane, then went back to set off from its old one.)
  const aboutToChange = () => {
    if (!moves()) return;
    if (!panes.has(gBrowser.selectedTab) || panes.size < 2) panes = placesNow();
    for (const [tab, place] of panes) stage.hold(tab, place);
  };
  const movePanes = async () => {
    // (No split view now or just before: nothing to move, nothing to measure.)
    if (!gBrowser.selectedTab?.splitview && panes.size < 2 && !stage.busy) {
      panes = new Map();
      picked = gBrowser.selectedTab;
      return;
    }
    const now = placesNow(), before = panes, last = picked;
    panes = now;
    picked = gBrowser.selectedTab;
    stage.light(now.size > 1 ? picked : null);
    // A page that has left is put in the background once it's out of sight, as any tab you leave is
    // (Firefox left it running, as if on screen).
    const left = [...before.keys()].filter(tab => !now.has(tab));
    if (left.length) stage.over().then(() => {
      for (const tab of left) {
        const browser = tab.isConnected && !tab.closing && tab.linkedBrowser;
        if (browser && !going(doc.getElementById(tab.linkedPanel))) browser.docShellIsActive = gBrowser.shouldActivateDocShell(browser);
      }
    });
    // As they were: what was held for a change that came to nothing is let go of. On their way there
    // already, they go on.
    if (same(before, now)) return void (stage.busy && !stage.going && stage.end());
    const from = asked ?? { was: before.size || !now.has(last) ? before : new Map([[last, wholeArea()]]), picked: last };
    const { was } = from;
    // (Other pages altogether: you've gone to another tab, scripts/tab-open.mjs.)
    if (!moves() || same(was, now) || ![...now.keys()].some(tab => was.has(tab))) {
      asked = null;
      stage.end();
      win.dispatchEvent(new win.CustomEvent("AstrelleSplitPanesMoved"));
      return;
    }
    asked = from;
    const lit = tab => was.size > 1 && tab === from.picked; // (in its ring, as they set off)
    const trips = [];
    for (const [tab, to] of now) {
      const level = tab.selected ? 3 : 2;
      // (One back before it had gone comes back from there.)
      if (was.has(tab) || stage.on(tab)) {
        trips.push({ tab, from: was.get(tab) ?? to, to, level, lit: lit(tab) });
        continue;
      }
      const off = pushed(to, now, was), pushes = off && !off.still;
      trips.push({ tab, from: pushes ? off : to, to, joins: true, role: pushes ? "joins" : "rises", level: pushes ? 4 : 0, lit: tab === picked });
    }
    for (const [tab, place] of was) {
      if (now.has(tab)) continue;
      trips.push({ tab, from: place, to: place, leaves: true, level: 0, lit: lit(tab) });
    }
    // (A change nothing told of beforehand: held now, before it's drawn.)
    for (const { tab, from: place, joins } of trips) if (!joins) stage.hold(tab, place);
    await stage.go(trips, () => (asked = null));
  };
  const wholeArea = () => {
    const { width, height } = tabpanels.getBoundingClientRect();
    return { x: 0, y: 0, w: width, h: height };
  };
  // (Another tab, not of the split view you were on, chosen on their way: they're there at once.)
  win.addEventListener("TabSelect", event => {
    if (stage.busy && !panes.has(event.target) && ![...panes.keys()].some(tab => tab.splitview && tab.splitview === event.target.splitview)) {
      asked = null;
      stage.end();
    }
  }, true);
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
  // The panes change places (swapped, reversed, laid out anew): arrange then takes them there.
  const rearrange = (sv, change) => {
    if (sv === gBrowser.selectedTab?.splitview) aboutToChange();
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
  let quietAt = null; // where the mouse was as the bars were last sent away
  // Where on the screen, in the window's own pixels: a page in this process tells of it in its own,
  // which are bigger or smaller when it's zoomed. (Not the event itself, which goes with its page.)
  const placeOf = ({ screenX, screenY, view }) => {
    const by = view && view !== win ? view.devicePixelRatio / win.devicePixelRatio : 1;
    return { screenX: screenX * by, screenY: screenY * by };
  };
  const setNear = bar => {
    if (bar === nearBar) return;
    nearBar?.removeAttribute("aether-near");
    nearBar = bar;
    nearBar?.setAttribute("aether-near", "");
  };
  tabpanels.addEventListener("mousemove", event => {
    if (pressed && !(event.buttons & 1)) press(null); // (let go of out of sight)
    if (!gBrowser.selectedTab?.splitview) return;
    nearAt = placeOf(event);
    if (nearFrame) return;
    nearFrame = win.requestAnimationFrame(() => {
      nearFrame = 0;
      const e = nearAt;
      if (quietAt && Math.hypot(e.screenX - quietAt[0], e.screenY - quietAt[1]) < 10) return;
      quietAt = null;
      // (By the screen: a page in this process tells of the mouse in its own terms.)
      const panel = [...tabpanels.querySelectorAll(":scope > .split-view-panel-active")].find(p => {
        const r = p.getBoundingClientRect();
        return e.screenX >= p.screenX && e.screenX < p.screenX + r.width && e.screenY >= p.screenY && e.screenY < p.screenY + r.height;
      });
      const bar = panel?.querySelector(".aether-pane-bar");
      if (!bar) return setNear(null);
      // (Round the bar's middle, which isn't the pane's with the developer tools open beside its page.)
      const whole = panel.getBoundingClientRect(), row = bar.getBoundingClientRect(), reach = Math.max(row.width / 2 + 8, whole.width * 0.2);
      const middle = panel.screenX + row.left + row.width / 2 - whole.left;
      setNear(e.screenY - panel.screenY < 40 && Math.abs(e.screenX - middle) < reach ? bar : null);
    });
  }, true);
  // The bars go, even from under the mouse, and stay away till it's moved on (not just nudged, by the
  // hand on its wheel): once a bar's button has done its thing, and as you scroll or type in a page.
  const allBars = doc.getElementsByClassName("aether-pane-bar");
  const quiet = at => {
    quietAt = at && [at.screenX, at.screenY];
    setNear(null);
    for (const bar of allBars) bar.removeAttribute("aether-hint");
  };
  tabpanels.addEventListener("wheel", event => allBars.length && quiet(placeOf(event)), { capture: true, passive: true });
  tabpanels.addEventListener("keydown", event => allBars.length && !event.target.closest?.(".aether-pane-bar") && quiet(nearAt), true);
  // Pressed with the mouse, what's Astrelle's own among the panes (their bars, the dividers) leaves the
  // keyboard's focus in the page, as Firefox's own toolbar buttons do. (Not in the address bar, which
  // would stay out over the page, nor on one of them the keyboard had gone to.)
  const keepFocus = event => {
    event.preventDefault();
    if (win.gURLBar.focused || doc.activeElement?.closest(".aether-pane-bar, .aether-split-gutter")) gBrowser.selectedBrowser.focus();
  };
  // (Nor does another mouse button: Firefox focuses what it's clicked on, without telling the bar.)
  tabpanels.addEventListener("click", event => event.button && event.target.closest?.(".aether-pane-bar") && event.stopPropagation(), true);
  // The button of a bar pressed: its look, its bar open meanwhile. (Its press prevented, it isn't
  // :active.)
  let pressed = null;
  const press = button => {
    pressed?.removeAttribute("aether-pressed");
    pressed = button;
    pressed?.setAttribute("aether-pressed", "");
  };
  for (const type of ["mouseup", "pointercancel"]) win.addEventListener(type, () => press(null), true);
  // (A page in this process tells of the mouse leaving it for the bar that opened over it as if it had
  // left altogether.)
  tabpanels.addEventListener("mouseout", event => {
    if (event.target.ownerDocument === doc && !tabpanels.contains(event.relatedTarget)) {
      win.cancelAnimationFrame(nearFrame); // (still to look at where the mouse was)
      nearFrame = 0;
      setNear(null);
    }
  }, true);

  // Whether compact mode's sidebar or toolbar is out over a pane's bar.
  const covered = bar => {
    const root = doc.documentElement;
    if (!root.hasAttribute("aether-compact") || !root.hasAttribute("aether-over")) return false;
    const over = doc.getElementById(root.hasAttribute("aether-vertical") ? "sidebar-container" : "navigator-toolbox").getBoundingClientRect();
    const at = bar.getBoundingClientRect();
    return over.right > at.left && over.left < at.right && over.bottom > at.top && over.top < at.bottom;
  };
  // A pane's bar opens for a moment, to be seen. (Not under compact mode's own, whose glass its
  // buttons showed through: once that one's gone, and only while it is.)
  const hint = (bar, tries = 40) => {
    if (!bar.isConnected || !tries) return;
    if (covered(bar)) return void win.setTimeout(hint, 250, bar, tries - 1);
    bar.setAttribute("aether-hint", "");
    const start = win.performance.now();
    const look = () => {
      if (win.performance.now() - start < 1800 && !covered(bar)) win.setTimeout(look, 100);
      else bar.removeAttribute("aether-hint");
    };
    look();
  };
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
      // (A split view just made: once its panes are in place.)
      if (newSplits.has(active)) stage.over().then(() => hint(bar));
    }
    newSplits.delete(active);
  };
  const Splits = win.customElements.get("tab-split-view-wrapper").prototype;
  Splits.aetherFirefoxAddTabs ??= Splits.addTabs;
  Splits.aetherFirefoxUnsplit ??= Splits.unsplitTabs;
  Splits.addTabs = function (tabs, options) {
    if (!options?.isSessionRestore) {
      listAboutToChange([...this.tabs, ...tabs]);
      if ([...this.tabs, ...tabs].includes(gBrowser.selectedTab)) aboutToChange();
    }
    return this.aetherFirefoxAddTabs(tabs, options);
  };
  Splits.unsplitTabs = function (...args) {
    listAboutToChange(this.tabs);
    if (this === gBrowser.selectedTab?.splitview) aboutToChange();
    return this.aetherFirefoxUnsplit(...args);
  };
  gBrowser.tabContainer.addEventListener("TabClose", event => {
    if (!event.target.splitview || event.target.splitview !== gBrowser.selectedTab?.splitview) return;
    aboutToChange();
    arrangeSoon();
  }, true);
  const newSplits = new WeakSet();
  const firefoxSplit = gBrowser.addTabSplitView;
  gBrowser.addTabSplitView = function (...args) {
    listAboutToChange(args[0] ?? []);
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
    // Its buttons don't take the focus when they're pressed, and their clicks aren't Firefox's clicks
    // in a pane, which focus what's clicked. (The bar stayed open after, till you clicked in the page,
    // and the keys went to it: an arrow moved the pane again rather than scroll its page.)
    bar.addEventListener("mousedown", event => {
      keepFocus(event);
      if (event.button === 0) press(event.target.closest("button"));
    });
    bar.addEventListener("click", event => event.stopPropagation());
    const grip = button("aether-pane-grip", "astrelle-split-pane-move");
    grip.addEventListener("click", event => {
      if (!tab.selected) gBrowser.selectedTab = tab;
      if (!event.detail) grip.focus(); // (by keyboard: the arrows are still its own)
    });
    const layoutButton = button("aether-pane-layout", "astrelle-split-pane-layout");
    layoutButton.addEventListener("click", () => {
      if (!tab.selected) gBrowser.selectedTab = tab;
      pick(layoutButton);
    });
    button("aether-pane-add", "astrelle-split-pane-add").addEventListener("click", event => {
      quiet(placeOf(event));
      if (tab.splitview) addPane(tab.splitview);
    });
    button("aether-pane-close", "astrelle-split-pane-close").addEventListener("click", event => {
      quiet(placeOf(event));
      if (bar.contains(doc.activeElement)) gBrowser.selectedBrowser.focus();
      gBrowser.removeTab(tab, { animate: true });
    });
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
      if (event.button === 0) press(search);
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
    // Dragged by its grip, the page is picked up and goes where the pointer does; over another pane, the
    // two change places, that one gliding out from under it. Let go of, it lands in its place; Esc puts
    // it all back.
    grip.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);
      const sv = tab.splitview, order = ordered(sv), area = tabpanels.getBoundingClientRect(), panel = panelOf(tab);
      const from = [event.clientX, event.clientY];
      let picked = false, waiting = false, last = event, target = null;
      const under = e => [...placesNow()].find(([, p]) => {
        const x = e.clientX - area.left, y = e.clientY - area.top;
        return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
      })?.[0];
      // (With no animations, the pane it would change places with is outlined, till it's let go of.)
      const aim = next => {
        if (next === target) return;
        target && panelOf(target)?.removeAttribute("aether-pane-target");
        target = next;
        target && panelOf(target)?.setAttribute("aether-pane-target", "");
      };
      const look = () => {
        const next = under(last);
        if (picked === "plain") aim(next === tab ? null : next);
        else if (stage.holding && next && next !== tab) swap(tab, next);
      };
      const over = e => {
        last = e;
        const by = [e.clientX - from[0], e.clientY - from[1]];
        if (!picked) {
          if (Math.hypot(...by) < 4) return;
          picked = moves() ? "up" : "plain";
          if (picked === "plain") panel.setAttribute("aether-pane-moving", "");
          else waiting = stage.pick(tab, placesNow(), [from[0] - area.left, from[1] - area.top]).then(up => {
            waiting = false;
            if (!last || (!up && stage.busy)) return;
            // (A page too busy to have its picture taken stays where it is till it's let go of.)
            if (!up) {
              picked = "plain";
              panel.setAttribute("aether-pane-moving", "");
            }
            look();
          });
        }
        stage.carry(...by);
        look();
      };
      const done = e => {
        if (!last) return;
        const next = e.type === "pointerup" && picked && under(e), held = stage.holding;
        for (const [type, on] of [["pointermove", over], ["pointerup", done], ["pointercancel", done], ["lostpointercapture", done]]) grip.removeEventListener(type, on);
        win.removeEventListener("keydown", onKey, true);
        last = null;
        aim(null);
        panel.removeAttribute("aether-pane-moving");
        if (!picked) return;
        if (e.type === "pointerup") quiet(placeOf(e));
        if (waiting) stopped();
        // (Let go of before it was off the page.)
        if (!held && next && next !== tab) return swap(tab, next);
        if (held) stage.drop([...placesNow()].map(([each, to]) => ({ tab: each, from: to, to, level: 2, lit: each === gBrowser.selectedTab })));
      };
      const onKey = e => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        if (stage.holding && tab.splitview === sv) rearrange(sv, () => setOrder(order.filter(each => each.splitview === sv)));
        done(e);
      };
      for (const [type, on] of [["pointermove", over], ["pointerup", done], ["pointercancel", done], ["lostpointercapture", done]]) grip.addEventListener(type, on);
      win.addEventListener("keydown", onKey, true);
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
  let taken = null; // the split view whose divider is held, and the sizes it's being given
  const sizesOf = (sv, layout) => {
    if (taken?.sv === sv && taken.sizes.layout === layout.id) return taken.sizes;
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
  // The layout's columns and rows, sharing its room as those sizes say.
  const shareOut = ({ cols, rows }) => {
    for (const [name, parts] of [["cols", cols], ["rows", rows]]) tabbox.style.setProperty(`--aether-split-${name}`, parts.map(f => `minmax(0, ${f}fr)`).join(" "));
  };
  // The panes' shadows, under all of them (styles/aether.css).
  const shades = doc.createElement("div");
  shades.id = "aether-split-shades";
  tabpanels.before(shades);
  const shade = count => {
    while (shades.childElementCount > count) shades.lastElementChild.remove();
    while (shades.childElementCount < count) shades.append(Object.assign(doc.createElement("div"), { style: `grid-area: ${PANES[shades.childElementCount]}` }));
  };
  // The dividers: one for each stretch of gap between two different panes, in the page's box (so
  // they move with the page), over the gap. The same ones for as long as the split view and its layout
  // are: made anew each time, one let go of blinked, and one focused lost the focus.
  let divided = null; // the split view and the layout they're for
  const gutters = (sv, layout) => {
    if (!sv || !layout || doc.documentElement.hasAttribute("inDOMFullscreen")) sv = null;
    if (divided?.sv !== sv || divided?.layout !== layout) {
      if (taken) saveSizes(taken.sv, taken.sizes);
      taken = null;
      for (const el of dividers()) el.remove();
      divided = { sv, layout };
      if (sv) divide(sv, layout);
    }
    if (sv) putGutters(placesNow());
  };
  const dividers = () => tabbox.querySelectorAll(":scope > .aether-split-gutter");
  // Each in the middle of its gap, for as long as it has a pane on both sides. (Where the panes rest, not
  // where they're seen on their way there.)
  const putGutters = places => {
    const box = tabbox.getBoundingClientRect(), area = tabpanels.getBoundingClientRect(), order = openIn(divided.sv);
    for (const el of dividers()) {
      const [a, b] = el.aetherBetween.map(pane => places.get(order[PANES.indexOf(pane)]));
      if (!a || !b) continue;
      const col = el.dataset.axis === "col";
      const [at, long, side, wide] = col ? ["x", "w", "y", "h"] : ["y", "h", "x", "w"];
      // (Right to left, the second one is on the left.)
      const [first, second] = a[at] < b[at] ? [a, b] : [b, a];
      const middle = (first[at] + first[long] + second[at]) / 2;
      const from = Math.max(a[side], b[side]), to = Math.min(a[side] + a[wide], b[side] + b[wide]);
      const [x, y, w, h] = col ? [middle - GAP / 2, from, GAP, to - from] : [from, middle - GAP / 2, to - from, GAP];
      Object.assign(el.style, { left: `${area.left - box.left + x}px`, top: `${area.top - box.top + y}px`, width: `${w}px`, height: `${h}px` });
    }
  };
  const divide = (sv, layout) => {
    const cells = grid(layout);
    const add = (axis, index, a, b) => {
      const el = doc.createElement("div");
      el.className = "aether-split-gutter";
      el.dataset.axis = axis;
      el.dataset.index = index;
      el.aetherBetween = [a, b];
      el.addEventListener("pointerdown", event => resize(event, el, sv, layout, axis, index));
      el.addEventListener("mousedown", keepFocus);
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
        const pair = tracks[index] + tracks[index + 1], move = pair * 0.05 * step * (axis === "col" && rightToLeft() ? -1 : 1);
        const first = Math.min(Math.max(tracks[index] + move, pair / 6), pair - pair / 6);
        tracks[index + 1] = pair - first;
        tracks[index] = first;
        saveSizes(sv, sizes);
        stopped();
        panes = placesNow();
        arrange();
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
  const rightToLeft = () => win.getComputedStyle(doc.documentElement).direction === "rtl";
  // Dragging a divider: it goes with the pointer (as do the others its panes end at), and the two tracks
  // either side of it share their room as it says, none smaller than a sixth of it. Once a frame, all
  // of it at once.
  const resize = (event, el, sv, layout, axis, index) => {
    if (event.button !== 0) return;
    event.preventDefault();
    stopped();
    el.setPointerCapture(event.pointerId);
    el.setAttribute("dragging", "");
    const sizes = sizesOf(sv, layout);
    taken = { sv, sizes };
    const tracks = axis === "col" ? sizes.cols : sizes.rows;
    const area = tabpanels.getBoundingClientRect();
    const unit = ((axis === "col" ? area.width : area.height) - GAP * (tracks.length - 1)) / tracks.reduce((a, b) => a + b, 0);
    const pair = (tracks[index] + tracks[index + 1]) * unit;
    const along = axis === "row" ? e => e.clientY : rightToLeft() ? e => -e.clientX : e => e.clientX;
    // (Held where you took it: it doesn't jump to have its middle there.)
    const start = along(event) - tracks[index] * unit;
    let last = null, frame = 0;
    const follow = () => {
      win.cancelAnimationFrame(frame);
      frame = 0;
      if (!last || !el.isConnected || gBrowser.selectedTab?.splitview !== sv) return;
      const first = Math.min(Math.max(along(last) - start, pair / 6), pair - pair / 6);
      last = null;
      tracks[index] = first / unit;
      tracks[index + 1] = (pair - first) / unit;
      putGutters(panes = placesNow());
      shareOut(sizes);
    };
    const move = e => {
      if (!(e.buttons & 1)) return done(); // (let go of out of sight)
      last = e;
      frame ||= win.requestAnimationFrame(follow);
    };
    const ends = ["pointerup", "pointercancel", "lostpointercapture"];
    const done = () => {
      follow();
      el.removeEventListener("pointermove", move);
      for (const type of ends) el.removeEventListener(type, done);
      el.removeAttribute("dragging");
      saveSizes(sv, sizes);
      taken = null;
      panes = placesNow(); // (resized by hand, they're there already)
      arrange();
    };
    el.addEventListener("pointermove", move);
    for (const type of ends) el.addEventListener(type, done);
  };
  // The page's area resized (the window, the sidebar dragged wider, tabs moved on top, compact
  // mode): the dividers follow the panes, a frame later (once they've been laid out).
  let regutter = 0, areaWas = null;
  new win.ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (areaWas && (Math.abs(areaWas.width - width) > 1 || Math.abs(areaWas.height - height) > 1)) stopped();
    areaWas = { width, height };
    win.cancelAnimationFrame(regutter);
    regutter = win.requestAnimationFrame(() => {
      const sv = gBrowser.selectedTab?.splitview;
      if (!sv) return;
      if (!stage.busy) panes = placesNow();
      gutters(sv, layoutOf(sv));
    });
  }).observe(tabpanels);

  const setLayout = (sv, id) => rearrange(sv, () => {
    sv.setAttribute("aether-layout", id);
    for (const tab of sv.tabs) SessionStore.setCustomTabValue(tab, KEY, id);
  });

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
    // (And a moment more: a press on one of its buttons closes the layouts first, then gets there.)
    picker.addEventListener("popuphidden", () => win.setTimeout(() => {
      if (picker.state !== "closed") return;
      bar?.removeAttribute("aether-picking");
      quiet(nearAt);
    }, 0), { once: true });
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
  win.aetherSplitView = { toggle: () => toggle(win), pick, choose, layoutOf, isPinnedSplit, swap, addPane, addToSplit, ordered, rearrange, setOrder, stage };

  update();
}
