// timeout: 60
// Making a split view (scripts/split-view.mjs), the new page slides in from the edge of the page
// area it's at while yours just takes its side (not squeezed from the whole page into it: its text
// looked stretched); undoing it, the page leaving slides out to its side, still drawn, over yours,
// then is put away as a page you've left is. (It went at once, an empty space where it was.)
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
  yoursStill: glides(panelOf(mine)).length === 0,
};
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
return { ok: out.slidesIn && out.yoursStill && out.slidesOut && Math.abs(out.whereItWas) <= 2 && Math.abs(out.yoursWhole) <= 1 && out.putAway, ...out };
