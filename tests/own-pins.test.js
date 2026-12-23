// timeout: 60
// Astrelle Settings and Extensions are pinned from the start, waiting unloaded; opening Settings from
// anywhere goes to its pin; one closed or unpinned stays away; lost with a window that closes with
// another open, they come to that one; and closing the last tab of yours still does what's chosen.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async what => { for (let i = 0; i < 100 && !what(); i++) await wait(80); return Boolean(what()); };
const REMOVED = "aether.pins.removed", LAST = "browser.tabs.closeWindowWithLastTab";
const pins = (w = window) => w.gBrowser.tabs.filter(t => t.pinned && !t.closing).map(t => t.linkedBrowser.currentURI.spec.split("#")[0]);
const both = w => pins(w).toSorted().reverse().join() === "about:preferences,about:addons";
const out = {};
const mine = gBrowser.selectedTab;
Services.prefs.setStringPref(REMOVED, "");
window.aetherOwnPins.ensure();
out.pinned = both();
out.asleep = gBrowser.tabs.filter(t => t.pinned).every(t => !t.linkedPanel && t.label && t.getAttribute("image"));
out.stayedPut = gBrowser.selectedTab === mine;
window.aetherOwnPins.ensure();
out.once = both();
// Settings, from its menus: the pin, at Astrelle's section.
const { openSettings } = ChromeUtils.importESModule("chrome://aether/content/scripts/about-aether.mjs", { global: "current" });
gBrowser.selectedTab = gBrowser.addTrustedTab("about:mozilla");
const count = gBrowser.tabs.length;
openSettings(window, "look");
out.toThePin = gBrowser.selectedTab === gBrowser.tabs[0] && gBrowser.tabs.length === count;
const frame = () => gBrowser.selectedBrowser.contentDocument?.getElementById("aether-settings");
out.astrellePart = await until(() => frame() && !frame().hidden && frame().contentDocument?.querySelector("#look:not([hidden])"));
gBrowser.selectedTab = gBrowser.tabs[1];
out.yourExtensions = await until(() => gBrowser.selectedBrowser.contentDocument?.querySelector('addon-list'));
// The last tab of yours, kept open: a new tab in its place, not one of the pins.
for (const t of gBrowser.tabs.filter(t => !t.pinned && t !== mine)) gBrowser.removeTab(t);
Services.prefs.setBoolPref(LAST, false);
gBrowser.selectedTab = mine;
gBrowser.removeTab(mine);
await wait(500);
const left = gBrowser.tabs.filter(t => !t.pinned && !t.closing);
out.freshTab = left.length === 1 && gBrowser.selectedTab === left[0] && both();
// Another window: none of its own. One moved there isn't taken for removed; closing that window's last
// tab closes it, and the one it had comes back here.
const other = window.OpenBrowserWindow();
await until(() => other.aetherOwnPins && other.gBrowserInit?.delayedStartupFinished);
await wait(500);
out.firstOnly = pins(other).length === 0;
other.gBrowser.adoptTab(gBrowser.tabs[0], { tabIndex: 0 });
await wait(500);
out.moveIsNotRemoval = Services.prefs.getStringPref(REMOVED) === "" && pins().join() === "about:addons" && pins(other).join() === "about:preferences";
Services.prefs.setBoolPref(LAST, true);
const its = other.gBrowser.tabs.find(t => !t.pinned);
other.gBrowser.selectedTab = its;
other.gBrowser.removeTab(its);
out.closes = await until(() => other.closed);
out.cameBack = await until(() => both());
// Taken away: they stay away.
gBrowser.removeTab(gBrowser.tabs[0]);
gBrowser.unpinTab(gBrowser.tabs[0]);
await wait(500);
window.aetherOwnPins.ensure();
out.stayAway = pins().length === 0 && Services.prefs.getStringPref(REMOVED).split(",").length === 2;
Services.prefs.clearUserPref(LAST);
return { ok: Object.values(out).every(Boolean), ...out, now: pins() };
