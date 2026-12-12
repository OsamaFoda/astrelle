// Makes ui/newtab/newtab.html the page for new tabs and new windows, and tells each window it's
// a starting page, so the address bar stays empty and ready to type in. Going to a new tab you
// opened earlier (a click on it, Ctrl+Tab) puts you in the address bar too, as opening one does:
// a new tab is for going somewhere. (It floats over the page: scripts/floating-urlbar.mjs.)

const NEW_TAB = "chrome://aether/content/newtab/newtab.html";

export function init(win) {
  const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
  if (AboutNewTab.newTabURL !== NEW_TAB) AboutNewTab.newTabURL = NEW_TAB;
  if (!win.gInitialPages.includes(NEW_TAB)) win.gInitialPages.push(NEW_TAB);
  win.gBrowser.tabContainer.addEventListener("TabSelect", event => {
    const browser = win.gBrowser.selectedBrowser;
    // (Not a pane of a split view clicked in: that click is for the page, ui/newtab/newtab.mjs.)
    const clickedIn = event.target.aetherClickedIn;
    event.target.aetherClickedIn = false;
    if (browser.currentURI?.spec !== NEW_TAB || browser.userTypedValue || clickedIn) return;
    // After Firefox has settled the tab it's moved to.
    win.setTimeout(() => {
      if (win.gBrowser.selectedBrowser === browser && !win.gURLBar.focused) win.gURLBar.select();
    }, 0);
  });
}
