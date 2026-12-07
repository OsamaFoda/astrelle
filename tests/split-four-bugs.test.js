// timeout: 90
// Split views of four: going to another tab, none of their panes stay showing; a pane's New Tab
// search opens in that pane (not the selected one); a pinned split view changed to another layout
// stays pinned.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
const out = {};
const outside = gBrowser.addTrustedTab("about:logo");
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
const first = gBrowser.selectedTab;
await wait(500);
S.choose("side");
await wait(1200);
S.choose("grid");
await wait(1500);
const sv = first.splitview;
out.four = sv?.tabs.length === 4;
gBrowser.selectedTab = outside;
await wait(800);
const showing = [...document.querySelectorAll("#tabbrowser-tabpanels > .split-view-panel-active")].filter(p => p.checkVisibility());
out.noneLeft = showing.length === 0;
// Back, and the last pane's search box: the page opens there, not in the pane selected.
gBrowser.selectedTab = first;
await wait(800);
const panes = S.ordered(sv), last = panes.at(-1);
const doc = last.linkedBrowser.contentDocument;
out.allShowing = panes.every(t => document.getElementById(t.linkedPanel).classList.contains("split-view-panel-active"));
gBrowser.selectedTab = first;
await wait(300);
doc.getElementById("query").focus();
await wait(300);
out.focusSelects = gBrowser.selectedTab === last;
gBrowser.selectedTab = first;
await wait(300);
doc.getElementById("query").value = "about:mozilla";
doc.getElementById("search").requestSubmit();
await wait(1500);
out.ownPane = last.linkedBrowser.currentURI.spec === "about:mozilla" && first.linkedBrowser.currentURI.spec === "about:robots";
// Four to two: only the two kept show, the other two are tabs of their own again.
gBrowser.selectedTab = first;
await wait(300);
S.choose("side");
await wait(1500);
const kept = first.splitview?.tabs ?? [];
const active = [...document.querySelectorAll("#tabbrowser-tabpanels > .split-view-panel-active")]
  .map(p => gBrowser.getTabForBrowser(p.querySelector("browser")));
out.fourToTwo = kept.length === 2 && active.length === 2 && active.every(t => kept.includes(t));
// Pinned (two), then three: still pinned, a tile of three.
gBrowser.selectedTab = first;
gBrowser.pinTab(first);
await wait(800);
gBrowser.selectedTab = first;
S.choose("three");
await wait(1500);
out.stillPinned = S.isPinnedSplit(first) && first.splitview?.hasAttribute("aether-pinned")
  && document.querySelector("#aether-pinned-splits > .aether-pinned-split")?.querySelectorAll(".aether-pinned-split-pane").length === 3;
return { ok: Object.values(out).every(Boolean), ...out };
