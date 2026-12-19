// timeout: 60
// A split view of three side by side (scripts/split-view.mjs): the middle one closed, the other two
// keep their sides, after the panes had been swapped about too; and those two can still be swapped.
// (Back to two, Firefox's own layout put them in the order it had them in, not where they were: they
// changed sides.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const S = window.aetherSplitView;
const page = name => `data:text/html,<title>${name}</title>${name}`;
const order = tabs => [...tabs].map(t => [t.label, document.getElementById(t.linkedPanel).getBoundingClientRect().left]).sort((x, y) => x[1] - y[1]).map(([l]) => l).join(" ");
const out = {};
for (const [name, swap] of [["plain", null], ["outer two swapped", [0, 2]], ["left and middle swapped", [0, 1]]]) {
  const tabs = ["L", "M", "R"].map(n => gBrowser.addTrustedTab(page(n)));
  await wait(600);
  gBrowser.addTabSplitView(tabs.slice(0, 2));
  await wait(600);
  S.addToSplit(tabs[0].splitview, tabs[2]);
  gBrowser.selectedTab = tabs[0];
  await wait(1200);
  if (swap) {
    S.swap(tabs[swap[0]], tabs[swap[1]]);
    await wait(1200);
  }
  const before = order(tabs);
  const [left, middle, right] = before.split(" ").map(l => tabs.find(t => t.label === l));
  gBrowser.removeTab(middle);
  await wait(1500);
  const after = order([left, right]);
  S.swap(left, right);
  await wait(1500);
  out[name] = { before, after, kept: after === `${left.label} ${right.label}`, swapped: order([left, right]) === `${right.label} ${left.label}` };
  for (const t of tabs) if (t.isConnected) gBrowser.removeTab(t);
  await wait(600);
}
return { ok: Object.values(out).every(r => r.kept && r.swapped), ...out };
