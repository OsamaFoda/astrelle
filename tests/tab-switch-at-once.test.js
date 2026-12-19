// timeout: 60
// Switching tabs (scripts/tab-open.mjs): the new page is shown at once, whole, in the same frame
// as the page you left is put away (hidden, no longer drawn), and nothing is left running on it.
// (A page faded in had both pages drawn anew on every frame of the fade, and one held under the
// page shown, its hold on its opacity kept till the tab highlight landed, every frame till then:
// the highlight on its way missed frames.) And Astrelle's New Tab page can't be scrolled (on a
// layer of its own for a while, it could, by a few pixels).
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const a = gBrowser.addTrustedTab("data:text/html,<title>A</title>A");
const b = gBrowser.addTrustedTab("data:text/html,<title>B</title>B");
gBrowser.selectedTab = a;
await wait(1500);
const panelOf = tab => document.getElementById(tab.linkedPanel);
// Frame by frame from the switch: the new page's opacity, the old page still kept, and the new
// page's own animations.
const frames = [];
let watching = true;
const look = () => {
  if (!watching) return;
  frames.push({
    opacity: parseFloat(getComputedStyle(panelOf(b)).opacity),
    oldKept: panelOf(a).classList.contains("aether-going"),
    oldDrawn: a.linkedBrowser.docShellIsActive,
    running: panelOf(b).getAnimations().length,
  });
  requestAnimationFrame(look);
};
gBrowser.selectedTab = b;
requestAnimationFrame(look);
await wait(1000);
watching = false;
const shown = frames.findIndex(f => f.opacity === 1);
const at = frames[shown] ?? {};
BrowserCommands.openTab();
await wait(1500);
const newTab = gBrowser.selectedBrowser;
const out = {
  heldTillShown: shown > 0 && frames.slice(0, shown).every(f => f.opacity === 0 && f.oldKept),
  oldGoneAsItShows: shown > 0 && !at.oldKept && !at.oldDrawn,
  nothingLeftRunning: shown > 0 && frames.slice(shown).every(f => f.running === 0 && f.opacity === 1),
  newTabNotScrollable: newTab.contentDocument ? newTab.contentDocument.scrollingElement.scrollHeight <= newTab.contentDocument.scrollingElement.clientHeight && newTab.contentDocument.scrollingElement.scrollWidth <= newTab.contentDocument.scrollingElement.clientWidth : "remote",
};
for (const tab of [a, b, gBrowser.selectedTab]) gBrowser.removeTab(tab);
return { ok: out.heldTillShown && out.oldGoneAsItShows && out.nothingLeftRunning && out.newTabNotScrollable === true, ...out, framesTillShown: shown };
