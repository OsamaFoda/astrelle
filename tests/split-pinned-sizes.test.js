// timeout: 60
// A pinned split view's tile (scripts/split-view.mjs) is a pinned tab's size, on the pinned tabs'
// grid: with two or three pages, one pinned tab's glass (its icons packed in: two side by side,
// three a triangle, the first above the other two); with four, two pinned tabs' (all four side by
// side). In the sidebar, four pinned tabs to a row, so these three tiles make one row; on top too,
// as a pinned tab there is a square.
const wait = ms => new Promise(r => setTimeout(r, ms));
const r = el => el.getBoundingClientRect();
const near = (x, y) => Math.abs(x - y) <= 1;
const S = window.aetherSplitView;
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const pinned = add("Pinned");
gBrowser.pinTab(pinned);
const two = [add("A1"), add("A2")], three = [add("B1"), add("B2"), add("B3")], four = [add("C1"), add("C2"), add("C3"), add("C4")];
gBrowser.addTabSplitView(two);
await wait(400);
gBrowser.addTabSplitView(three.slice(0, 2));
await wait(400);
S.addToSplit(three[0].splitview, three[2]);
await wait(400);
gBrowser.addTabSplitView(four.slice(0, 2));
await wait(400);
S.addToSplit(four[0].splitview, four[2]);
await wait(300);
S.addToSplit(four[0].splitview, four[3]);
await wait(400);
for (const group of [two, three, four]) {
  gBrowser.pinTab(group[0]);
  await wait(600);
}
gBrowser.selectedTab = add("Plain");
await wait(1200);
const tileOf = n => [...document.querySelectorAll(".aether-pinned-split")].find(t => t.children.length === n);
function sizes() {
  const glass = r(pinned.querySelector(".tab-background")), cell = r(pinned);
  const [t2, t3, t4] = [2, 3, 4].map(n => r(tileOf(n)));
  const [top, left, right] = [...tileOf(3).children].map(r);
  return {
    // Two and three: one pinned tab's glass.
    oneTab: [t2, t3].every(t => near(t.width, glass.width) && near(t.height, glass.height)),
    // Four: two pinned tabs' (from one glass's start to the next one's end).
    twoTabs: near(t4.width, glass.width + cell.width) && near(t4.height, glass.height),
    // Three: a triangle.
    triangle: top.bottom <= left.top && near(left.top, right.top) && left.right <= top.left + top.width / 2 && right.left >= top.left + top.width / 2,
    // On one row.
    oneRow: near(t2.top, t3.top) && near(t3.top, t4.top),
  };
}
const out = { sidebar: sizes() };
out.sidebar.onGrid = near(r(tileOf(2)).left, r(pinned.querySelector(".tab-background")).left);
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1500);
out.top = sizes();
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
return { ok: [out.sidebar, out.top].every(o => Object.values(o).every(Boolean)), ...out };
