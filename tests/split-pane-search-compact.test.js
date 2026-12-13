// timeout: 60
// A split pane's Search with a real click, in compact mode, two pages one above the other: on
// the pane you're on and on the other one, the address bar floats out of the button at once and
// stays (the button had kept the focus, and the search went back; or it waited for a switch that
// never says it's done), and the sidebar stays away (the mouse over the floating search counted
// as on the toolbar, and brought it out behind it).
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, {});
const click = (x, y) => { synthesizeMouseEvent("mousedown", x, y, { button: 0 }, {}); synthesizeMouseEvent("mouseup", x, y, { button: 0 }, {}); };
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1500);
const [a, b] = [gBrowser.addTrustedTab("about:robots"), gBrowser.addTrustedTab("about:mozilla")];
gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(800);
window.aetherSplitView.choose("stacked");
await wait(1500);
const urlbar = document.getElementById("urlbar");
const sidebar = document.getElementById("sidebar-container");
const results = {};
for (const [name, from] of [["other pane", a], ["pane you're on", b]]) {
  gBrowser.selectedTab = from;
  await wait(500);
  const panel = document.getElementById(b.linkedPanel).getBoundingClientRect();
  move(panel.left + panel.width / 2, panel.top + 12);
  await wait(400);
  const r = document.getElementById(b.linkedPanel).querySelector(".aether-pane-search").getBoundingClientRect();
  click(r.left + r.width / 2, r.top + r.height / 2);
  await wait(120);
  const quick = urlbar.hasAttribute("aether-floating") && urlbar.hasAttribute("focused");
  // The mouse where the suggestions are, in the middle of the window.
  const box = urlbar.getBoundingClientRect();
  move(box.left + box.width / 2, box.top + box.height / 2);
  await wait(700);
  results[name] = {
    quick,
    stays: urlbar.hasAttribute("aether-floating") && urlbar.hasAttribute("focused"),
    forThatPane: gBrowser.selectedTab === b,
    sidebarAway: sidebar.getBoundingClientRect().right <= 8,
  };
  gBrowser.selectedBrowser.focus();
  move(panel.left + panel.width / 2, panel.top + panel.height / 2);
  await wait(800);
}
Services.prefs.setBoolPref("aether.compactMode", false);
return { ok: Object.values(results).every(r => Object.values(r).every(Boolean)), ...results };
