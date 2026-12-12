// timeout: 90
// Split views of three and four with Firefox's own split view commands: closing a pane goes to
// another pane of it; Reverse reverses all the panes; a page full screen in a pane is the whole
// window; "Open in Split View" works for three tabs picked together; the menu under a pane says
// "Close Tabs"; Alt-click on a tab adds it to the split view you're on.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
const out = {};
const [r, m, l, g, b] = ["about:robots", "about:mozilla", "about:license", "about:logo", "about:buildconfig"].map(u => gBrowser.addTrustedTab(u));
const other = gBrowser.addTrustedTab("about:blank");
await wait(800);
// Closing a pane of three: another pane, not the tab you were on before.
const sv = gBrowser.addTabSplitView([r, m, l]);
gBrowser.selectedTab = m; await wait(200);
gBrowser.selectedTab = other; await wait(200);
gBrowser.selectedTab = l; await wait(200);
gBrowser.removeTab(l);
await wait(600);
out.closeStays = gBrowser.selectedTab === m;
// Four, reversed: all of them.
gBrowser.addTabSplitView; sv.addTabs([g, b]);
await wait(800);
const before = S.ordered(sv);
sv.reverseTabs("menu");
await wait(500);
out.reversed = S.ordered(sv).join() === [...before].reverse().join();
// Full screen in the last pane: the whole window.
const last = S.ordered(sv).at(-1);
gBrowser.selectedTab = last; await wait(300);
document.documentElement.setAttribute("inDOMFullscreen", "true");
await wait(200);
const p = document.getElementById(last.linkedPanel).getBoundingClientRect(), tp = document.getElementById("tabbrowser-tabpanels").getBoundingClientRect();
out.fullscreen = Math.abs(p.left - tp.left) < 2 && Math.abs(p.top - tp.top) < 2 && Math.abs(p.width - tp.width) < 2;
document.documentElement.removeAttribute("inDOMFullscreen");
await wait(200);
// The menu under a pane: "Close Tabs".
const menu = document.getElementById("split-view-menu");
const shown = new Promise(res => menu.addEventListener("popupshown", res, { once: true }));
menu.openPopupAtScreen(200, 200, false);
await Promise.race([shown, wait(2000)]);
out.closeLabel = menu.querySelector("[command='splitViewCmd_closeTabs']").getAttribute("label") === "Close tabs";
menu.hidePopup();
await wait(300);
// Separate, then three picked together: Open in Split View.
sv.unsplitTabs("menu_separate");
await wait(600);
gBrowser.selectedTab = r;
gBrowser.addToMultiSelectedTabs(r);
gBrowser.addToMultiSelectedTabs(m);
gBrowser.addToMultiSelectedTabs(l.isConnected ? l : g);
const tabMenu = document.getElementById("tabContextMenu");
const tm = new Promise(res => tabMenu.addEventListener("popupshown", res, { once: true }));
const at = r.getBoundingClientRect();
synthesizeMouseEvent("contextmenu", at.left + 10, at.top + at.height / 2, { button: 2 }, {});
await Promise.race([tm, wait(2000)]);
const item = document.getElementById("context_moveTabToSplitView");
out.openInSplit = !item.hidden && !item.disabled;
item.doCommand();
tabMenu.hidePopup();
await wait(800);
out.threeSplit = r.splitview?.tabs.length === 3;
// Alt-click on another tab: a fourth pane.
gBrowser.clearMultiSelectedTabs();
gBrowser.selectedTab = r; await wait(300);
const bt = b.getBoundingClientRect();
synthesizeMouseEvent("mousedown", bt.left + 30, bt.top + bt.height / 2, { button: 0, modifiers: windowUtils.MODIFIER_ALT }, {});
synthesizeMouseEvent("mouseup", bt.left + 30, bt.top + bt.height / 2, { button: 0, modifiers: windowUtils.MODIFIER_ALT }, {});
await wait(800);
out.altClick = b.splitview === r.splitview && r.splitview?.tabs.length === 4 && gBrowser.selectedTab === b;
return { ok: Object.values(out).every(Boolean), ...out };
