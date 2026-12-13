// The find bar (Ctrl+F) floats over the page's foot, sliding up as it fades in (on the graphics
// card), and the page stays the size it is: Firefox's slid in by its margin, laying the page out
// again on every frame. Closed, it slides back out of sight.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(600);
gBrowser.selectedTab = gBrowser.addTrustedTab("about:license");
await wait(1500);
const before = gBrowser.selectedBrowser.getBoundingClientRect();
const findbar = await gBrowser.getFindBar();
// (Made the first time it's asked for, it has nothing to slide from then: opened again, it does.)
findbar.open();
await wait(400);
findbar.close();
await wait(500);
findbar.open();
await wait(60);
const moving = findbar.getAnimations().filter(a => a.playState === "running");
await wait(500);
const page = gBrowser.selectedBrowser.getBoundingClientRect(), bar = findbar.getBoundingClientRect();
const out = {
  shown: !findbar.hidden && getComputedStyle(findbar).visibility === "visible",
  pageSameSize: Math.abs(page.height - before.height) < 1,
  overPageFoot: bar.bottom <= page.bottom && bar.bottom > page.bottom - 40 && bar.width < page.width,
  slidesIn: moving.some(a => a.transitionProperty === "translate"),
  onGpu: moving.filter(a => ["translate", "opacity"].includes(a.transitionProperty)).every(a => a.effect.getProperties().every(p => p.property !== "translate" || p.runningOnCompositor || a.playState !== "running")),
};
findbar.close();
await wait(500);
out.closed = findbar.hidden && getComputedStyle(findbar).visibility === "hidden" && Math.abs(gBrowser.selectedBrowser.getBoundingClientRect().height - before.height) < 1;
return { ok: Object.values(out).every(Boolean), ...out };
