// timeout: 60
// Pinning a tab and unpinning it are movements, in the sidebar and with tabs on top: a stand-in
// (the tab's glass, icon and name) starts where the tab was and morphs on its way while the tab
// itself is unseen; it lands, goes, and the tab shows in its new place. The tabs it passed glide.
const wait = ms => new Promise(r => setTimeout(r, ms));
const sys = Services.scriptSecurityManager.getSystemPrincipal();
for (const u of ["about:robots", "about:mozilla", "about:logo"]) gBrowser.addTab(u, { triggeringPrincipal: sys });
await wait(1500);
const tabs = gBrowser.tabContainer;
async function move(tab, how) {
  const was = tab.querySelector(".tab-background").getBoundingClientRect();
  gBrowser[how](tab);
  const ghost = tabs.querySelector(".aether-pin-ghost > .aether-pin-glass");
  const own = ghost?.getAnimations() ?? [];
  own.forEach(a => { a.pause(); a.currentTime = 0; });
  const start = ghost?.getBoundingClientRect();
  const r = {
    standIn: !!ghost, hidden: tab.hasAttribute("aether-pin-flying"),
    startsWhereItWas: !!start && Math.abs(start.left - was.left) <= 2 && Math.abs(start.top - was.top) <= 2 && Math.abs(start.width - was.width) <= 2,
    others: tabs.getAnimations({ subtree: true }).filter(a => a.id === "aether-pin").length,
  };
  own.forEach(a => a.play());
  await wait(1200);
  r.landed = !tabs.querySelector(".aether-pin-ghost") && !tab.hasAttribute("aether-pin-flying");
  r.pinned = tab.pinned;
  return r;
}
const out = {};
for (const vertical of [true, false]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1500);
  const tab = gBrowser.tabs.at(-1);
  out[vertical ? "sidebar" : "top"] = { pin: await move(tab, "pinTab"), unpin: await move(tab, "unpinTab") };
}
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
const good = r => r.standIn && r.hidden && r.startsWhereItWas && r.landed;
const ok = Object.values(out).every(layout => good(layout.pin) && layout.pin.pinned && good(layout.unpin) && !layout.unpin.pinned)
  && out.sidebar.pin.others > 0;
return { ok, ...out };
