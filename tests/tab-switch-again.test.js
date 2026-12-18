// timeout: 60
// Switching tabs again before the new page has begun to come in (opening tabs one after another,
// quickly; scripts/tab-open.mjs): the page you were on stays, still shown and drawn, for the next
// to come in over; the page that hadn't come in is left out. Then, a moment on, the last one is
// whole and the first is put away. (Each switch used to show the last new page at once, as it
// was: a page not drawn yet, again and again.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const a = gBrowser.addTrustedTab("data:text/html,<title>A</title>A");
gBrowser.selectedTab = a;
await wait(1500);
const panelOf = tab => document.getElementById(tab.linkedPanel);
const opacity = tab => parseFloat(getComputedStyle(panelOf(tab)).opacity);
BrowserCommands.openTab();
const b = gBrowser.selectedTab;
BrowserCommands.openTab();
const c = gBrowser.selectedTab;
const atOnce = {
  firstStillShown: panelOf(a).classList.contains("aether-going") && a.linkedBrowser.docShellIsActive,
  skippedLeftOut: ![...panelOf(b).classList].some(name => ["aether-coming", "aether-going"].includes(name)),
  lastComing: panelOf(c).classList.contains("aether-coming") && opacity(c) === 0,
};
await wait(1500);
const after = {
  lastWhole: opacity(c) === 1 && !panelOf(c).classList.contains("aether-coming"),
  firstPutAway: !panelOf(a).classList.contains("aether-going") && !a.linkedBrowser.docShellIsActive,
};
for (const tab of [b, c, a]) gBrowser.removeTab(tab);
return { ok: Object.values(atOnce).every(Boolean) && Object.values(after).every(Boolean), atOnce, after };
