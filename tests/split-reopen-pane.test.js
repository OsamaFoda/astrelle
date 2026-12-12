// timeout: 60
// A pane closed and reopened (Ctrl+Shift+T) goes back into its split view, in its place and the
// layout it had; a tab that left its split view some other way stays on its own when reopened.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
const t = ["about:robots", "about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
const sv = gBrowser.addTabSplitView(t);
gBrowser.selectedTab = t[0];
await wait(500);
S.choose("main-side");
await wait(600);
S.swap(t[0], t[1]);
await wait(500);
const order = S.ordered(sv).map(x => x.linkedBrowser.currentURI.spec).join();
const out = {};
gBrowser.removeTab(t[1]);
await wait(800);
const back = SessionStore.undoCloseTab(window, 0);
await wait(1500);
out.backIn = back.splitview === sv && sv.tabs.length === 3;
out.layout = sv.getAttribute("aether-layout") === "main-side";
out.place = S.ordered(sv).map(x => x.linkedBrowser.currentURI.spec).join() === order;
// Separated, then closed and reopened: on its own.
sv.unsplitTabs("menu_separate");
await wait(800);
gBrowser.removeTab(back);
await wait(600);
const again = SessionStore.undoCloseTab(window, 0);
await wait(1500);
out.aloneAfterSeparating = !again.splitview;
return { ok: Object.values(out).every(Boolean), ...out };
