// Pinned split views' tiles can be dragged into another order, as pinned tabs can.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const pair = urls => {
  const tabs = urls.map(u => gBrowser.addTrustedTab(u));
  gBrowser.addTabSplitView(tabs);
  return tabs;
};
const one = pair(["about:robots", "about:mozilla"]), two = pair(["about:license", "about:logo"]);
await wait(800);
gBrowser.selectedTab = one[0]; await wait(300); gBrowser.pinTab(one[0]); await wait(800);
gBrowser.selectedTab = two[0]; await wait(300); gBrowser.pinTab(two[0]); await wait(800);
const tiles = () => [...document.querySelectorAll("#aether-pinned-splits > .aether-pinned-split")];
const label = tile => tile.title.split("  |  ")[0];
const out = { before: tiles().map(label).join(" / ") };
// Drag the second tile onto the first's first half.
const [a, b] = tiles().map(t => t.getBoundingClientRect());
const sel = gBrowser.selectedTab;
synthesizeMouseEvent("mousedown", b.left + b.width / 2, b.top + b.height / 2, { button: 0 }, {});
synthesizeMouseEvent("mousemove", b.left + b.width / 2 - 20, b.top + b.height / 2, {}, {});
synthesizeMouseEvent("mousemove", a.left + 10, a.top + a.height / 2, {}, {});
synthesizeMouseEvent("mouseup", a.left + 10, a.top + a.height / 2, { button: 0 }, {});
await wait(800);
out.after = tiles().map(label).join(" / ");
out.reordered = out.after.split(" / ")[0] === out.before.split(" / ")[1];
out.noClickThrough = gBrowser.selectedTab === sel;
return { ok: out.reordered && out.noClickThrough, ...out };
