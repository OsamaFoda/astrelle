// Astrelle's toolbar layout, set once per profile (and updated whenever LAYOUT goes up): back,
// forward, reload and home, the address bar, workspaces, then the add-ons menu, Split View and
// Compact Mode. Add-ons' own buttons are all in the add-ons menu (the puzzle piece), not strewn
// along the toolbar or the sidebar's foot: added ones too, wherever they ask to go. "Pin to
// toolbar" in that menu still puts one on the toolbar, as in Firefox.
// In the sidebar that's a row of buttons over the address bar (styles/aether.css); with top tabs,
// one row. Firefox's sidebar button goes, as Compact Mode does its job (scripts/compact-mode.mjs),
// and so do Firefox View and the tab list, which the sidebar already shows.
// Runs after the other scripts so their buttons exist.

const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");

const PREF = "aether.toolbarLayout";
const LAYOUT = 4; // 2: the home button; 3: Sip's button out of the add-ons menu; 4: every add-on's in it
const ORDER = ["back-button", "forward-button", "stop-reload-button", "home-button", "vertical-spacer", "urlbar-container",
  "aether-workspaces", "unified-extensions-button", "aether-split-view", "aether-compact-mode"];
const REMOVE = ["sidebar-button", "firefox-view-button", "alltabs-button"];
// What each layout changes on a toolbar that has the one before, so that a new layout leaves the
// rest the way you arranged it.
const CHANGES = {
  2: () => {
    if (CustomizableUI.getPlacementOfWidget("home-button")) return;
    const spacer = CustomizableUI.getPlacementOfWidget("vertical-spacer");
    CustomizableUI.addWidgetToArea("home-button", CustomizableUI.AREA_NAVBAR, spacer?.area === CustomizableUI.AREA_NAVBAR ? spacer.position : undefined);
  },
  3: () => {}, // (Sip's button on the toolbar: undone by 4)
  4: () => addonsInMenu(),
};
// What Firefox's own toolbar has that a new Astrelle profile's doesn't (its vertical-tabs toolbar
// starts without them), for Restore Defaults to take out again.
const FIREFOX_ONLY = ["downloads-button", "fxa-toolbar-menu-button"];

// Every add-on button on the toolbar, into the add-ons menu.
function addonsInMenu() {
  for (const id of CustomizableUI.getWidgetIdsInArea(CustomizableUI.AREA_NAVBAR)) {
    if (id.endsWith("-browser-action")) CustomizableUI.addWidgetToArea(id, CustomizableUI.AREA_ADDONS);
  }
}

// An add-on installed from now on that puts its button on the toolbar has it in the menu instead,
// once, as it arrives (its button is made just after it's installed); pinning it afterwards, and
// where an add-on you have is when it updates, is up to you. (The button's id is Firefox's: the add-on's, made safe, then "-browser-action".)
let watchingInstalls = false;
function addonsArriveInMenu() {
  if (watchingInstalls) return;
  watchingInstalls = true;
  const arriving = new Set();
  // Once, as it arrives, wherever it lands: a button that arrived in the menu and is then put on
  // the toolbar (Show Sip in the toolbar) was put there, and stays.
  const place = id => {
    const area = arriving.has(id) && CustomizableUI.getPlacementOfWidget(id)?.area;
    if (!area) return;
    arriving.delete(id);
    if (area === CustomizableUI.AREA_NAVBAR) CustomizableUI.addWidgetToArea(id, CustomizableUI.AREA_ADDONS);
  };
  AddonManager.addAddonListener({
    onInstalling(addon) {
      const id = `${addon.id.toLowerCase().replace(/[^a-z0-9_-]/g, "_")}-browser-action`;
      // (Not an update: an add-on you have already has its place, wherever you put it.)
      if (!CustomizableUI.getPlacementOfWidget(id)) arriving.add(id);
    },
  });
  CustomizableUI.addListener({ onWidgetAfterCreation: place, onWidgetAdded: place });
}

export function init(win) {
  keyboardThroughContents(win);
  addonsArriveInMenu();

  // Customize Toolbar's Restore Defaults puts back Firefox's toolbar (and its top tabs), so on
  // leaving Customize, a reset that's still there (not undone, nothing changed since) becomes
  // Astrelle's own.
  win.gNavToolbox.addEventListener("aftercustomization", () => {
    if (!CustomizableUI.canUndoReset) return;
    for (const id of CustomizableUI.getWidgetIdsInArea(CustomizableUI.AREA_NAVBAR)) {
      if (FIREFOX_ONLY.includes(id) || CustomizableUI.isSpecialWidget(id)) CustomizableUI.removeWidgetFromArea(id);
    }
    applyLayout();
    // After Firefox has had its say about the sidebar button going (it turns vertical tabs off).
    win.setTimeout(() => Services.prefs.clearUserPref("sidebar.verticalTabs"));
  });

  const layout = Services.prefs.getIntPref(PREF, 0);
  if (layout >= LAYOUT) return;
  Services.prefs.setIntPref(PREF, LAYOUT);
  if (!layout) {
    applyLayout();
    return;
  }
  for (let next = layout + 1; next <= LAYOUT; next++) CHANGES[next]?.();
}

// The keyboard's way along a toolbar (Tab between groups, arrows between buttons) skips anything
// in an element that isn't visible, and the sidebar's layout makes the toolbar's button box
// display: contents (styles/aether.css), which counts as not visible: in the sidebar, back,
// reload, the address bar's icons, workspaces, add-ons, Split View and Compact Mode couldn't be
// reached. Firefox's walk (browser-toolbarKeyNav.js) now looks inside such a box instead.
function keyboardThroughContents(win) {
  const navigator = win.ToolbarKeyboardNavigator;
  if (!navigator?._getWalker || navigator.aetherContents) return;
  navigator.aetherContents = true;
  const firefoxWalker = navigator._getWalker;
  navigator._getWalker = function (root) {
    if (root.aetherWalker) return root.aetherWalker;
    const firefox = firefoxWalker.call(this, root);
    const accept = typeof firefox.filter === "function" ? firefox.filter : node => firefox.filter.acceptNode(node);
    root.aetherWalker = root._toolbarKeyNavWalker = win.document.createTreeWalker(root, win.NodeFilter.SHOW_ELEMENT, node =>
      node.checkVisibility({ checkVisibilityCSS: true, flush: false }) || win.getComputedStyle(node).display !== "contents"
        ? accept(node) : win.NodeFilter.FILTER_SKIP);
    return root.aetherWalker;
  };
}

function applyLayout() {
  for (const id of REMOVE) {
    if (CustomizableUI.getPlacementOfWidget(id)) CustomizableUI.removeWidgetFromArea(id);
  }
  // Add-on buttons the toolbar already has (like uBlock Origin's) go into the add-ons menu.
  addonsInMenu();
  ORDER.forEach((id, position) => CustomizableUI.addWidgetToArea(id, CustomizableUI.AREA_NAVBAR, position));
}
