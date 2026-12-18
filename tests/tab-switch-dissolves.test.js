// timeout: 90
// Switching tabs, the page you were on dissolves into the new one (scripts/tab-open.mjs): as Firefox
// shows the new page, it's still invisible and the old one is still shown, and still drawn, under
// it; a moment later the new one is fully there, and once the tab highlight has landed the old one
// is hidden and no longer drawn (putting it away costs a frame, which mustn't be in its way).
// Nothing moves (two new tabs alike showed a jump). The same to a pinned split view (all its pages
// at once) and from it (its pages kept, in their places, till the new one is there).
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const tabs = {};
for (const name of ["A", "B", "S1", "S2"]) tabs[name] = gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
gBrowser.addTabSplitView([tabs.S1, tabs.S2]);
gBrowser.selectedTab = tabs.S1;
await wait(800);
gBrowser.pinTab(tabs.S1);
await wait(800);
gBrowser.selectedTab = tabs.A;
await wait(1500);
const panelOf = tab => document.getElementById(tab.linkedPanel);
const pagesOf = tab => tab.splitview?.tabs ?? [tab];
const moving = () => [...gBrowser.tabpanels.children].some(p => p.getAnimations().some(a => a.effect.getKeyframes().some(k => "translate" in k || "transform" in k)));
// As the new page is shown: the new pages' opacity, and the old ones still shown and drawn; then,
// 1.3 s on, the old ones gone and asleep and the new ones whole.
async function switchTo(to) {
  const from = gBrowser.selectedTab;
  const shownPanel = panelOf(to);
  const atShow = await new Promise(resolve => {
    const look = () => ({
      coming: pagesOf(to).map(t => Math.round(parseFloat(getComputedStyle(panelOf(t)).opacity) * 100) / 100),
      going: pagesOf(from).map(t => panelOf(t).classList.contains("aether-going") && t.linkedBrowser.docShellIsActive),
      moving: moving(),
    });
    const watch = new MutationObserver(() => {
      if (!shownPanel.classList.contains("deck-selected")) return;
      watch.disconnect();
      resolve(look());
    });
    watch.observe(shownPanel, { attributes: true, attributeFilter: ["class"] });
    gBrowser.selectedTab = to;
    if (shownPanel.classList.contains("deck-selected")) {
      watch.disconnect();
      resolve(look());
    }
  });
  await wait(1300);
  const after = {
    coming: pagesOf(to).map(t => Math.round(parseFloat(getComputedStyle(panelOf(t)).opacity) * 100) / 100),
    oldAsleep: pagesOf(from).every(t => !panelOf(t).classList.contains("aether-going") && !t.linkedBrowser.docShellIsActive),
    oldHidden: pagesOf(from).every(t => !panelOf(t).classList.contains("split-view-panel-active") && !panelOf(t).classList.contains("deck-selected")),
  };
  return { atShow, after };
}
const out = {};
out.normal = await switchTo(tabs.B);
out.toPinnedSplit = await switchTo(tabs.S2);
out.fromIt = await switchTo(tabs.A);
// Two new tabs.
BrowserCommands.openTab();
await wait(1200);
const first = gBrowser.selectedTab;
BrowserCommands.openTab();
await wait(1200);
out.newTabs = await switchTo(first);
const good = ({ atShow, after }) => atShow.coming.every(o => o <= 0.05) && atShow.going.every(Boolean) && !atShow.moving
  && after.coming.every(o => o === 1) && after.oldAsleep && after.oldHidden;
return { ok: Object.values(out).every(good), ...out };
