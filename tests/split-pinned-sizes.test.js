// timeout: 60
// A pinned split view's tile (scripts/split-view.mjs) is a pinned tab's size, on the pinned tabs'
// grid: one pinned tab's glass, with two, three or four pages, its icons packed in: two side by
// side, three a triangle (the first above the other two), four a square; three and four smaller,
// 12 px, the icons centred in the tile. In the sidebar, four pinned tabs to a row, so these three
// tiles are on one row; on top too, where a pinned tab is a square. On a split view, a ring round
// the icon of the page you're on there, and only that one.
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
  const glass = r(pinned.querySelector(".tab-background"));
  const tiles = [2, 3, 4].map(n => r(tileOf(n)));
  const [top, left, right] = [...tileOf(3).children].map(r);
  const [a, b, c, d] = [...tileOf(4).children].map(r);
  const small = [3, 4].every(n => [...tileOf(n).querySelectorAll("img")].every(img => near(r(img).width, 12) && near(r(img).height, 12)));
  return {
    // Each one pinned tab's glass.
    oneTab: tiles.every(t => near(t.width, glass.width) && near(t.height, glass.height)),
    // Three: a triangle.
    triangle: top.bottom <= left.top && near(left.top, right.top) && left.right <= top.left + top.width / 2 && right.left >= top.left + top.width / 2,
    // Four: a square, two above two.
    square: near(a.top, b.top) && near(c.top, d.top) && a.bottom <= c.top && near(a.left, c.left) && near(b.left, d.left) && a.right <= b.left,
    small,
    // On one row, inside their glass.
    oneRow: tiles.every(t => near(t.top, tiles[0].top)) && [...tileOf(4).children].every(p => r(p).top >= tiles[2].top && r(p).bottom <= tiles[2].bottom),
    // Centred.
    centred: [2, 3, 4].every(n => {
      const tile = r(tileOf(n)), icons = [...tileOf(n).children].map(r);
      const top = Math.min(...icons.map(i => i.top)), bottom = Math.max(...icons.map(i => i.bottom));
      return near(top - tile.top, tile.bottom - bottom);
    }),
  };
}
const out = { sidebar: sizes() };
out.sidebar.onGrid = near(r(tileOf(2)).left, r(pinned.querySelector(".tab-background")).left);
// On the four's second page: a ring round its icon, none round the others'.
gBrowser.selectedTab = four[1];
await wait(600);
const ringed = [...tileOf(4).children].map(p => getComputedStyle(p).outlineColor !== "rgba(0, 0, 0, 0)");
out.sidebar.ring = ringed.filter(Boolean).length === 1 && ringed[[...tileOf(4).children].findIndex(p => p.hasAttribute("selected"))] && four.indexOf(gBrowser.selectedTab) === 1;
gBrowser.selectedTab = pinned;
await wait(600);
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1500);
out.top = sizes();
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
return { ok: [out.sidebar, out.top].every(o => Object.values(o).every(Boolean)), ...out };
