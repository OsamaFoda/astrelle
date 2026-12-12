// timeout: 60
// Pinning a tab of a split view pins the split view: it stays a split view, shown as a tile with
// the pinned tabs (a small map of its panes, lit while you're on it; a click goes back to it) and
// not in the tab list, in every workspace; its menu unpins it, which puts it back
// in the list, in the workspace you're in.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "b", name: "Study" }]));
await wait(800);
const W = window.aetherWorkspaces, S = window.aetherSplitView;
const out = {};
gBrowser.addTrustedTab("about:license");
const a = gBrowser.addTrustedTab("about:robots"), b = gBrowser.addTrustedTab("about:mozilla");
const sv = gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(800);
gBrowser.pinTab(a);
await wait(800);
out.staysSplit = a.splitview === sv && b.splitview === sv && !a.pinned && sv.hasAttribute("aether-pinned");
out.notATab = !gBrowser.tabs.some(t => t.localName !== "tab");
const tile = document.querySelector("#aether-pinned-splits > .aether-pinned-split");
out.tile = !!tile && tile.querySelectorAll(".aether-pinned-split-pane").length === 2 && tile.hasAttribute("selected") && tile.checkVisibility();
out.notInList = !sv.checkVisibility();
gBrowser.selectedTab = gBrowser.tabs.find(t => !t.splitview && !t.pinned && !t.hidden);
await wait(300);
out.unlit = !tile.hasAttribute("selected");
tile.click();
await wait(300);
out.backByClick = gBrowser.selectedTab === a;
W.switchTo("b");
await wait(800);
out.everywhere = !a.hidden && !b.hidden;
// Its tile's menu: Unpin, Separate, Close.
const at = tile.getBoundingClientRect();
synthesizeMouseEvent("contextmenu", at.left + 10, at.top + at.height / 2, { button: 2 }, {});
await wait(600);
const menu = document.getElementById("aether-pinned-split-menu");
out.menu = menu?.state === "open" && menu.querySelectorAll("menuitem").length === 3;
menu.firstElementChild.doCommand();
menu.hidePopup();
await wait(600);
out.unpinned = !sv.hasAttribute("aether-pinned") && !S.isPinnedSplit(a) && W.workspaceOf(a) === "b" && a.splitview === sv
  && !document.querySelector(".aether-pinned-split") && sv.checkVisibility();
W.switchTo("home");
await wait(800);
out.leftInStudy = a.hidden && b.hidden;
// Pinned again, then one of its two panes closed: the other stays pinned, as a pinned tab.
gBrowser.selectedTab = a;
gBrowser.pinTab(a);
await wait(800);
gBrowser.removeTab(b);
await wait(800);
out.leftPinned = a.pinned && !a.splitview && !document.querySelector(".aether-pinned-split");
return { ok: Object.values(out).every(Boolean), ...out };
