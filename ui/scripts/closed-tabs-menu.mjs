// Recently closed tabs, from the "+ New Tab" button: right-click it, or press and hold it, for the
// list (Firefox's own, as in History › Recently Closed Tabs); choosing one brings it back. With
// containers on, pressing and holding is Firefox's menu of containers, so that's left to it.
import { tr } from "./l10n.mjs";

const { RecentlyClosedTabsAndWindowsMenuUtils } = ChromeUtils.importESModule("resource:///modules/sessionstore/RecentlyClosedTabsAndWindowsMenuUtils.sys.mjs");

const HOLD = 500; // ms

export function init(win) {
  const doc = win.document;
  const popup = doc.createXULElement("menupopup");
  popup.id = "aether-closed-tabs-menu";
  doc.getElementById("mainPopupSet")?.append(popup);

  const show = (x, y) => {
    popup.replaceChildren();
    const fragment = RecentlyClosedTabsAndWindowsMenuUtils.getTabsFragment(win, "menuitem");
    if (fragment.childElementCount) popup.append(fragment);
    else {
      const none = doc.createXULElement("menuitem");
      none.setAttribute("label", tr("astrelle-no-closed-tabs"));
      none.setAttribute("disabled", "true");
      popup.append(none);
    }
    popup.openPopupAtScreen(x, y, true);
  };

  let held = null; // the button just held, whose click (the release) opens no new tab
  popup.addEventListener("popuphidden", () => win.setTimeout(() => (held = null), 0)); // released over the list
  for (const id of ["tabs-newtab-button", "vertical-tabs-newtab-button"]) {
    const button = doc.getElementById(id);
    if (!button) continue;
    button.addEventListener("contextmenu", event => {
      event.preventDefault();
      event.stopPropagation();
      show(event.screenX, event.screenY);
    }, true);
    let timer = 0;
    button.addEventListener("mousedown", event => {
      if (event.button !== 0 || Services.prefs.getBoolPref("privacy.userContext.enabled", false)) return;
      const { screenX, screenY } = event;
      timer = win.setTimeout(() => { held = button; show(screenX, screenY); }, HOLD);
    });
    button.addEventListener("mouseleave", () => win.clearTimeout(timer));
    button.addEventListener("mouseup", () => {
      win.clearTimeout(timer);
      win.setTimeout(() => (held = null), 0); // after this release's click, if any
    });
  }
  // The click that ends a press-and-hold opens no new tab.
  win.addEventListener("click", event => {
    if (!held?.contains(event.target)) return;
    held = null;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
