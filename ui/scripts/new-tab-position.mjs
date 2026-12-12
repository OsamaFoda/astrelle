import { tr } from "./l10n.mjs";
import { shortcutsOf } from "./commands.mjs";
// With vertical tabs, a new tab (Ctrl+T, the + button) goes to the top of the list, just below
// pinned tabs, like Zen, and the "+ New Tab" button sits there too (styles/aether.css,
// :root[aether-newtabs-top]). (There was a choice of the end of the list, aether.newTabsAt; its
// animations went wrong, so it's gone, and a profile that had it is moved to the top.) With top
// tabs new tabs always go at the end (browser.tabs.insertAfterCurrent is off in aether.cfg). Tabs
// opened from links are left where Firefox puts them.

const VERTICAL_TABS = "sidebar.verticalTabs";

const atTop = () => Services.prefs.getBoolPref(VERTICAL_TABS, false);

// Where "+ New Tab" is, as soon as the window has loaded, before it's first drawn (boot.sys.mjs).
export function early(win) {
  const update = () => win.document.documentElement.toggleAttribute("aether-newtabs-top", atTop());
  Services.prefs.addObserver(VERTICAL_TABS, update);
  win.addEventListener("unload", () => Services.prefs.removeObserver(VERTICAL_TABS, update), { once: true });
  update();
}

export function init(win) {
  const { gBrowser, BrowserCommands } = win;
  Services.prefs.clearUserPref("aether.newTabsAt");

  // In the sidebar, the far end of "+ New Tab" (the right, or the left in right-to-left
  // languages) opens a private window instead (Firefox keeps private tabs in windows of their
  // own). Its icon and highlight are in styles/aether.css.
  const PRIVATE_WIDTH = 40;
  for (const id of ["tabs-newtab-button", "vertical-tabs-newtab-button"]) {
    const button = win.document.getElementById(id);
    if (!button) continue;
    const tooltip = button.getAttribute("tooltiptext");
    const onPrivate = event => {
      if (!Services.prefs.getBoolPref(VERTICAL_TABS, false)) return false;
      const { left, right } = button.getBoundingClientRect();
      return win.getComputedStyle(button).direction === "rtl" ? event.clientX < left + PRIVATE_WIDTH : event.clientX > right - PRIVATE_WIDTH;
    };
    button.addEventListener("mousemove", event => {
      const hover = onPrivate(event);
      button.toggleAttribute("aether-private-hover", hover);
      if (hover) button.setAttribute("tooltiptext", tr("astrelle-new-private-window-tooltip", { keys: shortcutsOf({ key: "key_privatebrowsing" }, win.document)[0] ?? "" }));
      else if (tooltip) button.setAttribute("tooltiptext", tooltip);
      else button.removeAttribute("tooltiptext");
    });
    button.addEventListener("mouseleave", () => button.removeAttribute("aether-private-hover"));
    // Caught on the way down, at the window: with containers on, Firefox's own click listener on
    // the button (its press-and-hold menu) was added first and would open a tab as well.
    win.addEventListener("click", event => {
      if (event.button !== 0 || !button.contains(event.target) || !onPrivate(event)) return;
      event.preventDefault();
      event.stopPropagation();
      win.OpenBrowserWindow({ private: true });
    }, true);
  }

  const firefoxOpenTab = BrowserCommands.openTab;
  BrowserCommands.openTab = function (options) {
    let opened = null;
    const onOpen = event => { opened ??= event.target; };
    gBrowser.tabContainer.addEventListener("TabOpen", onOpen);
    try {
      return firefoxOpenTab.call(this, options);
    } finally {
      gBrowser.tabContainer.removeEventListener("TabOpen", onOpen);
      if (opened && !opened.pinned && atTop()) {
        gBrowser.moveTabTo(opened, { tabIndex: gBrowser.pinnedTabCount, forceUngrouped: true });
      }
    }
  };
}
