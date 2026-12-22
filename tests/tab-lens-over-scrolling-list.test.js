// Switching to a tab the list has to scroll to show (scripts/tab-lens.mjs), the glass flies over
// the list from the tab you left to where the tab will be once the list has scrolled, in sight all
// the way. (Carried along by the list as it scrolled, it first went the wrong way, and set off from
// out of sight.) (Firefox's smooth scroll doesn't run without a screen, as the tests do: the test
// scrolls the list itself, at once, as Firefox would.)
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
const frames = n => new Promise(r => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const tabs = Array.from({ length: 40 }, (_, i) => add("T" + i));
const scroller = gBrowser.tabContainer.arrowScrollbox.scrollbox;
await wait(500);
scroller.scrollTo({ top: 0, behavior: "instant" });
gBrowser.selectedTab = tabs[2];
await wait(1500);
const sight = scroller.getBoundingClientRect();
const left = tabs[2].querySelector(".tab-background").getBoundingClientRect();
gBrowser.selectedTab = tabs[30];
await frames(2);
const standIn = gBrowser.tabContainer.querySelector(".aether-lens");
const trip = standIn?.getAnimations().find(a => a.id === "aether-lens");
if (!trip) return { ok: false, standIn: !!standIn };
const box = gBrowser.tabContainer.getBoundingClientRect();
const rest = { top: box.top + parseFloat(standIn.style.top), height: parseFloat(standIn.style.height) };
// Its glass, frame by frame of its way: top and bottom.
const all = standIn.getAnimations(), way = [];
for (const a of all) a.pause();
for (let i = 0; i <= 40; i++) {
  for (const a of all) a.currentTime = trip.effect.getTiming().duration * Math.min(i / 40, 0.999);
  const now = standIn.getBoundingClientRect();
  way.push([now.top, now.bottom]);
}
for (const a of all) {
  a.currentTime = 0;
  a.play();
}
tabs[30].scrollIntoView({ block: "nearest", behavior: "instant" });
await wait(1800);
const landed = tabs[30].querySelector(".tab-background").getBoundingClientRect();
const out = {
  fromTheTabLeft: Math.round(way[0][0] - left.top),
  toWhereItLands: Math.round(rest.top - landed.top),
  inSight: way.every(([top, bottom]) => top >= sight.top - 1 && bottom <= sight.bottom + 1),
  scrolled: Math.round(scroller.scrollTop),
  landedOnItsOwn: !gBrowser.tabContainer.querySelector(".aether-lens"),
};
return { ok: Math.abs(out.fromTheTabLeft) <= 1 && Math.abs(out.toWhereItLands) <= 1 && out.inSight && out.scrolled > 0 && out.landedOnItsOwn, ...out };
