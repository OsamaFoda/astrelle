// timeout: 60
// A split view just made opens its panes' bars for a moment, to be seen: not under compact mode's
// toolbar or sidebar, whose glass their buttons showed through as dark pills, but once it's gone;
// and if it comes out again meanwhile, they go.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
const S = window.aetherSplitView;
const away = () => move(innerWidth * 0.6, innerHeight * 0.6);
const run = async vertical => {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(900);
  const el = document.getElementById(vertical ? "sidebar-container" : "navigator-toolbox");
  const isOut = () => { const r = el.getBoundingClientRect(); return vertical ? r.left >= 0 : r.top >= 0; };
  const come = async () => {
    for (let i = 0; i < 5 && !isOut(); i++) {
      move(vertical ? 2 : innerWidth * 0.8, vertical ? innerHeight / 2 : 1);
      await wait(350);
      move(vertical ? 100 : innerWidth * 0.8, vertical ? innerHeight / 2 : 14);
      await wait(350);
    }
    return isOut();
  };
  const tabs = [1, 2, 3].map(() => gBrowser.addTrustedTab("about:robots"));
  gBrowser.selectedTab = tabs[0];
  await wait(700);
  const seen = { out: await come() };
  gBrowser.addTabSplitView(tabs);
  await wait(300);
  await S.stage.over();
  // (The first pane's: the sidebar is over that one, the toolbar over all three.)
  const pane = document.getElementById(tabs[0].linkedPanel).querySelector(".aether-pane-bar");
  const shown = () => getComputedStyle(pane.querySelector("button")).opacity > 0.5;
  await wait(700);
  seen.waits = isOut() && !shown();
  away();
  for (let i = 0; i < 40 && !shown(); i++) await wait(50);
  seen.shows = shown() && !isOut();
  seen.outAgain = await come();
  await wait(350);
  seen.goes = !shown() && !pane.hasAttribute("aether-hint");
  away();
  await wait(900);
  seen.once = !isOut() && !shown();
  for (const tab of tabs) gBrowser.removeTab(tab);
  await wait(400);
  return seen;
};
const out = { toolbar: await run(false), sidebar: await run(true) };
return { ok: Object.values(out).every(seen => Object.values(seen).every(v => v === true)), ...out };
