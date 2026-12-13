// timeout: 60
// A layout with fewer panes than the split view has: you choose which pages leave it. Each pane
// shows "Take this page out", nothing changes until enough are picked (a pick can be undone), and
// then the layout is made of the rest; the pages taken out stay open as tabs of their own. Esc
// leaves it as it was.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const pages = ["about:robots", "about:mozilla", "about:logo", "about:license"];
const tabs = pages.map(p => gBrowser.addTrustedTab(p));
gBrowser.addTabSplitView(tabs);
gBrowser.selectedTab = tabs[0];
await wait(1500);
const picker = id => {
  // The layout picker's own choice, as a click on one of its maps would.
  document.getElementById(tabs[0].linkedPanel).querySelector(".aether-pane-layout").click();
  return wait(300).then(() => {
    const item = document.querySelector(`.aether-split-layouts [data-layout="${id}"]`) ?? document.querySelector(`.aether-split-layouts > *:nth-child(3)`);
    item?.click();
    return wait(300);
  });
};
const covers = () => [...document.querySelectorAll(".aether-pane-take-out")];
const out = {};
await picker("three");
out.coversOnEveryPane = covers().length === 4;
out.unchangedYet = tabs[0].splitview?.tabs.length === 4;
// Esc: as it was.
window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
await wait(200);
out.escLeavesIt = covers().length === 0 && tabs[0].splitview?.tabs.length === 4;
// Two to take out (4 → 2): a pick can be undone; once two are picked, it's done.
await picker("side");
const coverOf = t => document.getElementById(t.linkedPanel).querySelector(".aether-pane-take-out");
coverOf(tabs[1]).click();
coverOf(tabs[1]).click();
out.undoable = covers().length === 4 && !coverOf(tabs[1]).hasAttribute("aether-picked");
coverOf(tabs[2]).click();
out.waitsForTheSecond = covers().length === 4 && tabs[0].splitview?.tabs.length === 4;
coverOf(tabs[3]).click();
await wait(800);
const sv = tabs[0].splitview;
out.restIsTheLayout = sv?.tabs.length === 2 && sv.tabs.includes(tabs[1]) && sv.getAttribute("aether-layout") === "side";
out.takenOutStayOpen = [tabs[2], tabs[3]].every(t => t.isConnected && !t.splitview);
out.coversGone = covers().length === 0;
return { ok: Object.values(out).every(Boolean), ...out };
