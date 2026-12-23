// Astrelle Settings and Extensions, pinned from the start: the two pages you'd otherwise look for in
// a menu. They're ordinary pinned tabs (Firefox's own Settings, at Astrelle's section, and its Add-ons
// page), and wait unloaded until they're opened. Closed or unpinned by you, they stay away
// (aether.pins.removed); lost any other way (Firefox drops a window's pinned tabs when it closes with
// another one open), they're back. The first window has them, not private ones.
//
// With them there a window is never out of tabs, so closing the last of yours does here what "When
// the last tab closes" says (Settings), as it does without them.

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");
const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
import { tr } from "./l10n.mjs";

const KEY = "aether-own-pin"; // a tab's: which of these it is
const REMOVED = "aether.pins.removed";
const CATEGORY = "extensions.ui.lastCategory", DISCOVER = "addons://discover/";
const PINS = {
  settings: { url: "about:preferences#astrelle", icon: "chrome://global/skin/icons/settings.svg", title: () => tr("astrelle-settings") },
  extensions: { url: "about:addons", icon: "chrome://mozapps/skin/extensions/extension.svg", title: () => new Localization(["toolkit/about/aboutAddons.ftl"], true).formatValueSync("addons-page-title") ?? "" },
};

const removed = () => new Set(Services.prefs.getStringPref(REMOVED, "").split(",").filter(Boolean));
const setRemoved = (name, gone) => {
  const names = removed();
  if (gone) names.add(name);
  else names.delete(name);
  Services.prefs.setStringPref(REMOVED, [...names].join(","));
};
const nameOf = tab => SessionStore.getCustomTabValue(tab, KEY) || null;
export const isOwnPin = tab => tab.pinned && nameOf(tab) in PINS;

const suits = win => !win.closed && win.toolbar.visible && win.gBrowser && !PrivateBrowsingUtils.isWindowPrivate(win);

// Pins what's missing: not what you took away, nor what's pinned already, by you too.
function ensure(win) {
  const pinned = [...Services.wm.getEnumerator("navigator:browser")].flatMap(w => w.gBrowser?.tabs.filter(tab => tab.pinned && !tab.closing) ?? []);
  const page = url => url.split(/[?#]/)[0];
  for (const [name, { url, icon, title }] of Object.entries(PINS)) {
    if (removed().has(name)) continue;
    if (pinned.some(tab => nameOf(tab) === name || page(tab.linkedBrowser.currentURI.spec) === page(url))) continue;
    const tab = win.gBrowser.addTrustedTab(url, { inBackground: true, skipAnimation: true, createLazyBrowser: true, lazyTabTitle: title() });
    win.gBrowser.pinTab(tab); // (asked for as it's made, an unloaded tab loses it again)
    win.gBrowser.setIcon(tab, icon);
    SessionStore.setCustomTabValue(tab, KEY, name);
    // The page opens where it was last: at your extensions, then, rather than at Mozilla's
    // recommendations, which it fetches.
    if (name === "extensions" && Services.prefs.getStringPref(CATEGORY, DISCOVER) === DISCOVER) Services.prefs.setStringPref(CATEGORY, "addons://list/extension");
  }
}

let started = false;

export function init(win) {
  if (!suits(win)) return;
  const { gBrowser } = win;
  if (!started) {
    started = true;
    // Once the last session's tabs are back, theirs among them.
    SessionStore.promiseAllWindowsRestored.then(() => suits(win) && ensure(win)).catch(error => console.error("Astrelle: pins", error));
  }

  win.aetherOwnPins = { ensure: () => ensure(win) };

  const tabs = gBrowser.tabContainer;
  tabs.addEventListener("TabClose", ({ target, detail }) => isOwnPin(target) && !detail?.adoptedBy && setRemoved(nameOf(target), true));
  tabs.addEventListener("TabUnpinned", ({ target }) => nameOf(target) in PINS && setRemoved(nameOf(target), true));
  tabs.addEventListener("TabPinned", ({ target }) => nameOf(target) in PINS && setRemoved(nameOf(target), false));

  // This window closing with them, another takes them.
  win.addEventListener("unload", () => {
    if (Services.startup.shuttingDown || !gBrowser.tabs.some(isOwnPin)) return;
    const other = [...Services.wm.getEnumerator("navigator:browser")].find(w => w !== win && suits(w));
    other?.setTimeout(() => !Services.startup.shuttingDown && suits(other) && ensure(other), 500);
  }, { once: true });

  const remove = gBrowser.removeTab;
  gBrowser.removeTab = function (tab, ...rest) {
    // (Only the tab you're on: "Switch to tab" from an empty one goes to a tab, then drops that one.)
    const lastOfYours = tab?.selected && !tab.closing && !tab.pinned && this.tabs.every(t => t === tab || t.closing || isOwnPin(t)) && this.tabs.some(isOwnPin);
    if (lastOfYours) {
      if (Services.prefs.getBoolPref("browser.tabs.closeWindowWithLastTab")) return win.BrowserCommands.tryToCloseWindow();
      win.BrowserCommands.openTab();
    }
    return remove.call(this, tab, ...rest);
  };
}
