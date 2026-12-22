// timeout: 60
// Only pinned tabs open, and then a new one: the highlight lands where the new tab comes to rest (it
// was measured as the tab was still sliding in, landed 9 px off and jumped), and nothing pushes the
// new tab's name or icon meanwhile, however the highlight moves; with the tabs in the sidebar or on top.
const wait = ms => new Promise(r => setTimeout(r, ms));
const report = {};
for (const vertical of [true, false]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1000);
  for (const style of ["slide", "flow", "ripple"]) {
    Services.prefs.setStringPref("aether.tabLens.motion", style);
    const pins = [0, 1].map(i => gBrowser.addTrustedTab(`data:text/html,<title>P${i}</title>${i}`));
    for (const pin of pins) gBrowser.pinTab(pin);
    gBrowser.selectedTab = pins[1];
    for (const tab of [...gBrowser.tabs]) if (!pins.includes(tab)) gBrowser.removeTab(tab, { animate: false });
    await wait(900);
    BrowserCommands.openTab();
    const tab = gBrowser.selectedTab, started = performance.now();
    let last = null, pushed = 0, leap = 0;
    while (performance.now() - started < 1000) {
      await new Promise(requestAnimationFrame);
      const now = document.querySelector("#tabbrowser-tabs .aether-lens")?.getBoundingClientRect();
      if (now && last) leap = Math.max(leap, Math.abs(now.width - last.width));
      last = now ?? last;
      if (tab.getAnimations({ subtree: true }).some(a => a.id === "aether-lens-pass")) pushed++;
    }
    const rest = tab.querySelector(".tab-background").getBoundingClientRect();
    const off = last && Math.max(...["left", "top", "right", "bottom"].map(side => Math.abs(last[side] - rest[side])));
    report[`${vertical ? "sidebar" : "top"} ${style}`] = { flew: !!last, off: last && +off.toFixed(1), pushed, widest: Math.round(last?.width), leap: Math.round(leap) };
    for (const pin of pins) gBrowser.removeTab(pin, { animate: false });
    await wait(300);
  }
}
return { ok: Object.values(report).every(r => r.flew && r.off < 1.5 && !r.pushed), report };
