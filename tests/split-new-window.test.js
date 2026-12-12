// timeout: 60
// A split view moved to a new window ("Move to New Window") keeps its layout and the panes' order.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const t = ["about:robots", "about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
gBrowser.addTabSplitView(t);
gBrowser.selectedTab = t[0];
await wait(800);
window.aetherSplitView.choose("main-top");
await wait(600);
window.aetherSplitView.swap(t[0], t[2]);
await wait(500);
const order = window.aetherSplitView.ordered(t[0].splitview).map(x => x.linkedBrowser.currentURI.spec).join();
const w = gBrowser.replaceTabsWithWindow(t[0]);
await new Promise(r => w.addEventListener("load", r, { once: true }));
await wait(3000);
const moved = w.document.querySelector("tab-split-view-wrapper");
const out = {
  layout: moved?.getAttribute("aether-layout") === "main-top" && w.document.getElementById("tabbrowser-tabpanels").getAttribute("aether-layout") === "main-top",
  order: !!moved && w.aetherSplitView.ordered(moved).map(x => x.linkedBrowser.currentURI.spec).join() === order,
};
w.close();
return { ok: Object.values(out).every(Boolean), ...out };
