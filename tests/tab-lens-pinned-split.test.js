// timeout: 60
// The sliding tab highlight (scripts/tab-lens.mjs) also makes the trip to and from a pinned split
// view's tile (its tabs aren't in the list, scripts/split-view.mjs): from a tab to the tile, from the
// tile to a tab, and to a pinned tab. On the way, the glass travels from where it was to where it
// goes, and what it goes to is unlit till it gets there; then it's lit, and the glass on the way gone.
// Between the pages of the split view itself, nothing moves.
// (The highlight on its way is a drop made of pieces, scripts/tab-lens.mjs: its box is from its first
// piece's near edge to its last one's far edge, and its animations are theirs.)
{
  const box = Element.prototype.getBoundingClientRect, animations = Element.prototype.getAnimations;
  Element.prototype.getBoundingClientRect = function () {
    const pieces = this.querySelectorAll?.(":scope > .aether-drop > .aether-drop-window");
    if (!pieces?.length) return box.call(this);
    const a = box.call(pieces[1].firstChild), b = box.call(pieces[2].firstChild);
    return new DOMRect(a.left, a.top, b.right - a.left, b.bottom - a.top);
  };
  Element.prototype.getAnimations = function (options) {
    return animations.call(this, this.querySelector?.(":scope > .aether-drop") ? { subtree: true } : options);
  };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const tabs = {};
for (const name of ["A", "P", "S1", "S2"]) tabs[name] = gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
gBrowser.pinTab(tabs.P);
gBrowser.addTabSplitView([tabs.S1, tabs.S2]);
gBrowser.selectedTab = tabs.S1;
await wait(800);
gBrowser.pinTab(tabs.S1);
await wait(800);
gBrowser.selectedTab = tabs.A;
await wait(1200);
const tile = [...document.querySelectorAll(".aether-pinned-split")].find(t => t.aetherSplit === tabs.S1.splitview);
const boxOf = tab => tab === "tile" ? tile : tabs[tab].querySelector(".tab-background");
const centre = el => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
// A switch: a few frames in, where the glass on its way is, against where it's going and coming from.
async function trip(to, toWhat, fromWhat) {
  const [fx, fy] = centre(boxOf(fromWhat));
  gBrowser.selectedTab = tabs[to];
  // (A few frames on: the glass travelling there waits for the frame it's first drawn in.)
  for (let i = 0; i < 5; i++) await frame();
  const standIn = gBrowser.tabContainer.querySelector(":scope > .aether-lens");
  const target = boxOf(toWhat);
  const [tx, ty] = centre(target);
  const onTheWay = standIn ? centre(standIn) : null;
  const unlit = toWhat === "tile" ? tile.hasAttribute("aether-lens-across") : tabs[to].hasAttribute("aether-lens-across");
  await wait(700);
  const lit = toWhat === "tile" ? tile.hasAttribute("selected") && !tile.hasAttribute("aether-lens-across") : !tabs[to].hasAttribute("aether-lens-across");
  return {
    travelling: !!onTheWay && Math.hypot(onTheWay[0] - fx, onTheWay[1] - fy) > 2 && Math.hypot(onTheWay[0] - tx, onTheWay[1] - ty) > 2,
    unlitOnTheWay: unlit,
    litAfter: lit,
    standInGone: !gBrowser.tabContainer.querySelector(":scope > .aether-lens"),
  };
}
const out = {};
out.toTile = await trip("S1", "tile", "A");
out.tileToTab = await trip("A", "A", "tile");
await wait(300);
gBrowser.selectedTab = tabs.S2;
await wait(800);
out.tileToPinned = await trip("P", "P", "tile");
// Between the pages of the split view: nothing moves.
gBrowser.selectedTab = tabs.S1;
await wait(800);
gBrowser.selectedTab = tabs.S2;
for (let i = 0; i < 4; i++) await frame();
out.betweenItsPages = { moving: !!gBrowser.tabContainer.querySelector(":scope > .aether-lens") };
const ok = [out.toTile, out.tileToTab, out.tileToPinned].every(t => t.travelling && t.unlitOnTheWay && t.litAfter && t.standInGone) && !out.betweenItsPages.moving;
return { ok, ...out };
