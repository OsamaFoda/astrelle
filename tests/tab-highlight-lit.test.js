// timeout: 60 // dark
// The tab you're on is lit, not shadowed (styles/aether.css): its glass a white tint, brighter than
// what's under it, in dark colours too (it was a dark one, and its shadow darkened the tabs round
// it), and no shadow under it (sliding with the highlight, it looked as though it trailed it). The
// same for a split's row and a pinned split's tile, in Standard and in Frosted Glass (where the
// glass, clear glass, is drawn on a layer of its own, its rim on another).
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
// No shadow but inset ones (the glass's own rim of light), on it or its layers (in Frosted Glass
// the glass is drawn on a layer of its own).
const unshadowed = style => style.boxShadow === "none" || style.boxShadow.split(/,(?![^(]*\))/).every(s => s.includes("inset"));
// A white tint, as its colour or the colours of its layers: brighter than anything under it.
const colours = text => [...text.matchAll(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/g)].map(m => m.slice(1).map(v => v === undefined ? 1 : +v));
const white = style => {
  const all = [...colours(style.backgroundColor), ...colours(style.backgroundImage)].filter(([, , , a]) => a > 0);
  return all.length > 0 && all.every(([r, g, b]) => r === 255 && g === 255 && b === 255) && all.some(([, , , a]) => a > 0.05);
};
const lit = el => {
  const layers = [getComputedStyle(el), getComputedStyle(el, "::before"), getComputedStyle(el, "::after")];
  return layers.every(unshadowed) && layers.slice(0, 2).some(white);
};
const out = {};
for (const liquid of [false, true]) {
  Services.prefs.setBoolPref("aether.liquidGlass", liquid);
  await wait(800);
  // (Each read as it's lit: a computed style follows the element.)
  gBrowser.selectedTab = plain;
  await wait(800);
  const tab = lit(plain.querySelector(".tab-background"));
  gBrowser.selectedTab = a;
  await wait(800);
  // (A split's row: its glass is its ::before, its rim its ::after.)
  const rowStyles = [getComputedStyle(a.splitview, "::before"), getComputedStyle(a.splitview, "::after")];
  const row = rowStyles.every(unshadowed) && white(rowStyles[0]);
  gBrowser.selectedTab = c;
  await wait(800);
  out[liquid ? "frosted" : "standard"] = { tab, row, tile: lit(tile()) };
}
const ok = ["standard", "frosted"].every(k => out[k].tab && out[k].row && out[k].tile);
return { ok, ...out };
