// timeout: 60
// Making a split view (scripts/split-view.mjs), the new page slides in from the edge of the page
// area it's at, pushing yours from the whole page into its side: the two set off in the same frame,
// on the same spring, so their edges go as one (yours took its side at once, the new one sliding
// into an empty space); undoing it, the page leaving slides out to its side, still drawn, over
// yours, then is put away as a page you've left is. (It went at once, an empty space where it was.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const frames = n => new Promise(r => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const mine = gBrowser.addTrustedTab("data:text/html,<title>Mine</title>mine");
gBrowser.selectedTab = mine;
await wait(1000);
const panelOf = tab => document.getElementById(tab.linkedPanel);
const glides = panel => panel.getAnimations().filter(a => a.id === "aether-pane-glide");
const num = s => (s || "").split(/[ ,]+/).map(parseFloat).filter(v => !isNaN(v));
BrowserCommands.addTabSplitView();
const other = gBrowser.selectedTab.splitview?.tabs.find(t => t !== mine);
if (!other) return { ok: false, split: false };
await wait(250);
const area = gBrowser.tabpanels.getBoundingClientRect();
const coming = glides(panelOf(other))[0];
const from = coming && num(coming.effect.getKeyframes()[0].translate);
const out = {
  // From past the page area's right edge (it's the right one), sliding.
  slidesIn: !!coming && coming.playState === "running" && from[0] >= panelOf(other).getBoundingClientRect().width,
};
// Yours, from the whole page (its first frame stretched across it), setting off with the new one.
const pushed = glides(panelOf(mine))[0];
const scale = pushed && num(pushed.effect.getKeyframes()[0].transform?.match(/scale\(([^)]*)\)/)?.[1]);
out.yoursPushed = !!pushed && !!coming && pushed.startTime !== null && pushed.startTime === coming.startTime && scale?.[0] > 1.8;
await wait(900);
// Undone, on the new page: yours leaves (it's the left one).
const box = panelOf(mine).getBoundingClientRect();
BrowserCommands.separateTabSplitView();
await frames(2);
const going = glides(panelOf(mine))[0];
const to = going && num(going.effect.getKeyframes().at(-1).translate);
out.slidesOut = !!going && panelOf(mine).classList.contains("aether-leaving") && to[0] <= -(box.right - area.left);
// (Where it's put to slide from: its slide at its start.)
if (going) {
  going.pause();
  going.currentTime = 0;
}
out.whereItWas = Math.round(panelOf(mine).getBoundingClientRect().left - box.left);
going?.play();
out.yoursWhole = Math.round(panelOf(other).getBoundingClientRect().width - area.width);
await wait(1500);
out.putAway = !panelOf(mine).classList.contains("aether-leaving") && !panelOf(mine).style.position && !mine.linkedBrowser.docShellIsActive;
return { ok: out.slidesIn && out.yoursPushed && out.slidesOut && Math.abs(out.whereItWas) <= 2 && Math.abs(out.yoursWhole) <= 1 && out.putAway, ...out };
