// Switching to a tab the list has to scroll to show (scripts/tab-lens.mjs), the glass flies over
// the list from the tab you left to where the tab will be once the list has scrolled, in sight all
// the way. (Carried along by the list as it scrolled, it first went the wrong way, and set off from
// out of sight.) (Firefox's smooth scroll doesn't run without a screen, as the tests do: the test
// scrolls the list itself, at once, as Firefox would.)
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
const num = s => (s || "").split(/[ ,]+/).map(parseFloat).filter(v => !isNaN(v));
// Its glass, frame by frame of its way: top and bottom.
const way = trip.effect.getKeyframes().map(k => {
  const ty = num(k.translate)[1] ?? 0, sy = num(k.scale)[1] ?? num(k.scale)[0] ?? 1;
  const middle = rest.top + rest.height / 2 + ty, height = rest.height * sy;
  return [middle - height / 2, middle + height / 2];
});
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
