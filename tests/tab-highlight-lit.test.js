// timeout: 60 // dark
// The tab you're on is lit, not shadowed (styles/aether.css): its glass a white tint, brighter than
// what's under it, in dark colours too (it was a dark one, and its shadow darkened the tabs round
// it), and no shadow under it (sliding with the highlight, it looked as though it trailed it). The
// same for a split's row and a pinned split's tile, in Standard and in Frosted Glass.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const plain = add("Plain"), a = add("A"), b = add("B"), c = add("C"), d = add("D");
gBrowser.addTabSplitView([a, b]);
await wait(400);
gBrowser.addTabSplitView([c, d]);
await wait(400);
gBrowser.pinTab(c);
await wait(800);
const tile = () => [...document.querySelectorAll(".aether-pinned-split")].find(t => t.aetherSplit === c.splitview);
// No shadow but inset ones (the glass's own rim of light).
const unshadowed = style => style.boxShadow === "none" || style.boxShadow.split(/,(?![^(]*\))/).every(s => s.includes("inset"));
// A white tint: brighter than anything under it.
const white = style => {
  const m = style.backgroundColor.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
  return !!m && +m[1] === 255 && +m[2] === 255 && +m[3] === 255 && (m[4] === undefined || +m[4] > 0.05);
};
const lit = style => unshadowed(style) && white(style);
const out = {};
for (const liquid of [false, true]) {
  Services.prefs.setBoolPref("aether.liquidGlass", liquid);
  await wait(800);
  // (Each read as it's lit: a computed style follows the element.)
  gBrowser.selectedTab = plain;
  await wait(800);
  const tab = lit(getComputedStyle(plain.querySelector(".tab-background")));
  gBrowser.selectedTab = a;
  await wait(800);
  const row = lit(getComputedStyle(a.splitview, "::before"));
  gBrowser.selectedTab = c;
  await wait(800);
  out[liquid ? "frosted" : "standard"] = { tab, row, tile: lit(getComputedStyle(tile())) };
}
const ok = ["standard", "frosted"].every(k => out[k].tab && out[k].row && out[k].tile);
return { ok, ...out };
