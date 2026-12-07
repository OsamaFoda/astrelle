// Back in a workspace, you're on the tab you were last on there, a pinned one too (pinned tabs are
// in every workspace, so each remembers which one you were on in it).
const wait = ms => new Promise(r => setTimeout(r, ms));
const W = window.aetherWorkspaces;
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "b", name: "Study" }]));
await wait(300);
const pinned = gBrowser.addTrustedTab("about:logo");
gBrowser.pinTab(pinned);
gBrowser.addTrustedTab("about:robots");
await wait(300);
gBrowser.selectedTab = gBrowser.visibleTabs.find(t => !t.pinned && t.linkedBrowser.currentURI.spec === "about:robots");
await wait(200);
gBrowser.selectedTab = pinned;
await wait(200);
W.switchTo("b");
await wait(500);
const inStudy = !gBrowser.selectedTab.pinned;
W.switchTo("home");
await wait(500);
const backOnPinned = gBrowser.selectedTab === pinned;
// And a regular tab, as before.
const robots = gBrowser.visibleTabs.find(t => !t.pinned && t.linkedBrowser.currentURI.spec === "about:robots");
gBrowser.selectedTab = robots;
await wait(200);
W.switchTo("b");
await wait(500);
W.switchTo("home");
await wait(500);
const backOnTab = gBrowser.selectedTab === robots;
return { ok: inStudy && backOnPinned && backOnTab, inStudy, backOnPinned, backOnTab };
