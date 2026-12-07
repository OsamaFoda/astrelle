// timeout: 60
// A split view's new pane is typed into where it is: its own search box has the focus, not the
// address bar (in the sidebar), and it suggests pages from your history as you type, picked with
// the arrow keys and Enter.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("browser.search.suggest.enabled", false); // no search engine asked in a test
const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");
await PlacesUtils.history.insert({ url: "http://astrelle-history.test/robots", title: "Robots of the world", visits: [{ date: new Date() }] });
try {
  const { PlacesFrecencyRecalculator } = ChromeUtils.importESModule("resource://gre/modules/PlacesFrecencyRecalculator.sys.mjs");
  await PlacesFrecencyRecalculator.recalculateAnyOutdatedFrecencies?.();
} catch {}
await wait(800);
const out = {};
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(500);
window.aetherSplitView.choose("side");
await wait(2000);
const pane = gBrowser.selectedTab;
const doc = pane.linkedBrowser.contentDocument;
const query = doc?.getElementById("query");
out.inSplit = !!pane.splitview;
out.pageHasFocus = !!query && doc.activeElement === query;
out.addressBarNot = !gURLBar.focused;
query.value = "robots";
query.dispatchEvent(new doc.defaultView.Event("input"));
await wait(1200);
const list = doc.getElementById("suggestions");
out.suggests = !list.hidden && [...list.children].some(li => li.dataset.url === "http://astrelle-history.test/robots");
query.dispatchEvent(new doc.defaultView.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
out.picked = list.children[0]?.getAttribute("aria-selected") === "true";
query.dispatchEvent(new doc.defaultView.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
out.closes = list.hidden;
Services.prefs.clearUserPref("browser.search.suggest.enabled");
await PlacesUtils.history.remove("http://astrelle-history.test/robots");
return { ok: Object.values(out).every(Boolean), ...out };
