// timeout: 60
// Pinning a tab of a split view pins the split view: it stays a split view, first in the tab list,
// in every workspace, its tabs without close buttons; its tabs' menu offers to unpin it, which
// puts it back in the workspace you're in.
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
const firstUnpinned = gBrowser.tabs.find(t => !t.pinned);
out.first = firstUnpinned === a;
out.noClose = !a.querySelector(".tab-close-button")?.checkVisibility();
W.switchTo("b");
await wait(800);
out.everywhere = !a.hidden && !b.hidden;
// The menu: Unpin, not Pin.
const menu = document.getElementById("tabContextMenu");
const shown = new Promise(r => menu.addEventListener("popupshown", r, { once: true }));
const at = a.getBoundingClientRect();
synthesizeMouseEvent("contextmenu", at.left + 10, at.top + at.height / 2, { button: 2 }, {});
await Promise.race([shown, wait(2000)]);
out.menu = document.getElementById("context_pinTab").hidden && !document.getElementById("context_unpinTab").hidden;
menu.hidePopup();
await wait(300);
gBrowser.unpinTab(a);
await wait(600);
out.unpinned = !sv.hasAttribute("aether-pinned") && !S.isPinnedSplit(a) && W.workspaceOf(a) === "b" && a.splitview === sv;
W.switchTo("home");
await wait(800);
out.leftInStudy = a.hidden && b.hidden;
return { ok: Object.values(out).every(Boolean), ...out };
