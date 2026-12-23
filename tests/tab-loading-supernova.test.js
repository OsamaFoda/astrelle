// timeout: 60
// A page loading in the tab you're on: lightning on its star, on the graphics card, and when it's in,
// the whole supernova, drawn over the tab for a second and a half, then gone. A tab in the background
// has the lightning, and only the puff. Loading again, closing, reduced motion: nothing's left behind.
// Where the graphics card can't draw it (GitHub's machines), the tab you're on has the puff too.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, ms = 6000) => {
  for (const end = performance.now() + ms; performance.now() < end; await wait(20)) if (what()) return true;
  return false;
};
const sys = { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() };
const errors = [];
const listener = { observe: m => /loading star|loading-star/.test(m.message ?? m) && !/Failed to create WebGL/.test(m.message ?? m) && errors.push(String(m.message ?? m).slice(0, 300)) };
Services.console.registerListener(listener);
Services.prefs.setBoolPref("webgl.force-enabled", true);
Services.prefs.setStringPref("aether.palette", "aurora");
const webgl = !!document.createElementNS("http://www.w3.org/1999/xhtml", "canvas").getContext("webgl2");
const tab = gBrowser.addTab("about:robots", sys), back = gBrowser.addTab("about:mozilla", sys);
gBrowser.selectedTab = tab;
await wait(2000);
// (As Firefox says it.)
const loads = t => { t.removeAttribute("bursting"); t.setAttribute("busy", ""); gBrowser._tabAttrModified(t, ["busy"]); };
const isIn = (t, well = true) => { t.removeAttribute("busy"); if (well) t.setAttribute("bursting", "true"); gBrowser._tabAttrModified(t, ["busy"]); };
const bolts = t => t.querySelector(".aether-bolts"), canvas = t => t.querySelector("canvas.aether-nova"), whole = t => t.hasAttribute("aether-nova");
const out = { webgl };
loads(tab);
loads(back);
await wait(900);
const strip = bolts(tab)?.firstElementChild, star = tab.querySelector(".tab-throbber").getBoundingClientRect(), box = bolts(tab)?.getBoundingClientRect();
out.lightning = !!bolts(back) && getComputedStyle(strip).backgroundImage.includes("bolts-aurora.webp");
out.onCard = strip.getAnimations().length === 3 && strip.getAnimations().every(a => a.isRunningOnCompositor);
out.ends = strip.getAnimations().every(a => a.effect.getComputedTiming().iterations < 100);
out.onStar = Math.abs(box.left + box.width / 2 - star.left - 8) < 1 && Math.abs(box.top + box.height / 2 - star.top - star.height / 2) < 1;
out.waits = await until(() => !!canvas(tab) || !webgl) && !whole(tab); // there, empty, ahead of time
isIn(tab);
isIn(back);
out.whole = whole(tab) === webgl;
out.puffOnly = !whole(back) && !canvas(back);
if (webgl) {
  const c = canvas(tab), place = tab.querySelector(".tab-loading-burst").getBoundingClientRect(), icon = tab.querySelector(".tab-icon-image").getBoundingClientRect();
  out.size = Math.abs(c.width - place.width * devicePixelRatio) <= 1 && Math.abs(c.height - place.height * devicePixelRatio) <= 1;
  // Its light is about the icon: in the flash, its brightest column is the icon's middle.
  let best = -1, most = -1;
  await wait(170);
  const shot = await window.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(place.x, place.y + 2, place.width, 5), 1, "black");
  const g = new OffscreenCanvas(shot.width, shot.height).getContext("2d");
  g.drawImage(shot, 0, 0);
  const { data } = g.getImageData(0, 0, shot.width, 1);
  for (let x = 0; x < shot.width; x++) if (data[x * 4 + 1] > most) [best, most] = [x, data[x * 4 + 1]];
  out.lights = most > 90;
  out.brightest = best;
}
out.boltsGone = await until(() => !bolts(tab) && !bolts(back), 1500);
out.over = await until(() => !whole(tab) && !canvas(tab) && !tab.hasAttribute("bursting") && !back.hasAttribute("bursting"), 3000);
// Loading again halfway through: it stops, and the star's back.
loads(tab);
await wait(500);
isIn(tab);
await wait(200);
loads(tab);
out.again = !whole(tab) && !!bolts(tab);
await wait(300);
// A page that failed: no supernova, nothing left.
isIn(tab, false);
await wait(50);
out.failed = !whole(tab) && !canvas(tab) && !bolts(tab);
// Closed halfway through: another's still works.
loads(tab);
await wait(500);
isIn(tab);
gBrowser.selectedTab = back;
gBrowser.removeTab(tab, { animate: false });
await wait(300);
loads(back);
await wait(600);
isIn(back);
out.next = whole(back) === webgl;
await until(() => !whole(back), 3000);
Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
await wait(300);
loads(back);
await wait(300);
out.still = !bolts(back) && !canvas(back);
isIn(back, false);
Services.prefs.clearUserPref("ui.prefersReducedMotion");
gBrowser.removeTab(back, { animate: false });
Services.console.unregisterListener(listener);
for (const pref of ["webgl.force-enabled", "aether.palette"]) Services.prefs.clearUserPref(pref);
const { webgl: _, brightest, ...all } = out;
return { ok: Object.values(all).every(Boolean) && !errors.length, ...out, errors };
