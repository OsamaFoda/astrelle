// timeout: 120
// Pinning a tab and unpinning it are movements, in the sidebar and with tabs on top: a stand-in
// (the tab's glass, icon and name) starts where the tab was and makes the trip while the tab itself
// is unseen; it lands, goes, and the tab shows in its new place. The tabs it passed glide. All on
// the graphics card. Several pinned together go together; a tab closed mid-way takes its stand-in.
const wait = ms => new Promise(r => setTimeout(r, ms));
const sys = Services.scriptSecurityManager.getSystemPrincipal();
for (const u of ["about:robots", "about:mozilla", "about:logo", "about:license"]) gBrowser.addTab(u, { triggeringPrincipal: sys });
await wait(1500);
const tabs = gBrowser.tabContainer;
const ghosts = () => tabs.querySelectorAll(".aether-pin-ghost").length;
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
  };
  own.forEach(a => a.play());
  await wait(150);
  const running = tabs.getAnimations({ subtree: true }).filter(a => a.playState === "running");
  r.onCard = running.length > 0 && running.every(a => a.isRunningOnCompositor);
  if (!r.onCard) r.notOnCard = running.filter(a => !a.isRunningOnCompositor).map(a => `${a.effect?.target?.className}`);
  await wait(1100);
  r.landed = !ghosts() && !tab.hasAttribute("aether-pin-flying");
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
await wait(1500);
// Two at once.
const [a, b] = gBrowser.tabs.slice(-2);
gBrowser.selectedTab = a;
gBrowser.addToMultiSelectedTabs(b);
gBrowser.pinMultiSelectedTabs();
out.together = { standIns: ghosts(), bothPinned: a.pinned && b.pinned };
await wait(1300);
// Closed mid-way.
const c = gBrowser.tabs.at(-1);
gBrowser.pinTab(c);
await wait(100);
gBrowser.removeTab(c);
await wait(200);
out.closedMidway = { standInsLeft: ghosts() };
// Nothing to do: no movement (Firefox's session restore asks this of every tab).
const pinnedOne = gBrowser.tabs.find(t => t.pinned);
gBrowser.pinTab(pinnedOne);
out.noOp = { standIns: ghosts(), glides: tabs.getAnimations({ subtree: true }).filter(a => a.id === "aether-pin").length };
await wait(800);
// A session restored, pinned tabs and all: no movement.
const { E10SUtils } = ChromeUtils.importESModule("resource://gre/modules/E10SUtils.sys.mjs");
const entry = url => ({ entries: [{ url, triggeringPrincipal_base64: E10SUtils.SERIALIZED_SYSTEMPRINCIPAL }] });
SessionStore.setWindowState(window, { windows: [{ tabs: [{ ...entry("about:mozilla"), pinned: true }, entry("about:logo")], selected: 2 }] }, false);
await wait(50);
out.restored = { standIns: ghosts(), pinnedThere: gBrowser.tabs.some(t => t.pinned && t.linkedBrowser.currentURI?.spec === "about:mozilla" || t.pinned && t.label.includes("Mozilla")) };
await wait(800);
// Pinned again as it lands: the tab stays unseen while its new stand-in flies.
const d = gBrowser.tabs.at(-1);
gBrowser.pinTab(d);
await wait(860);
gBrowser.unpinTab(d);
await wait(200);
out.again = { hiddenWhileFlying: d.hasAttribute("aether-pin-flying") && ghosts() >= 1 };
await wait(1200);
const good = r => r.standIn && r.hidden && r.startsWhereItWas && r.landed && r.onCard;
const ok = Object.values({ s: out.sidebar, t: out.top }).every(layout => good(layout.pin) && layout.pin.pinned && good(layout.unpin) && !layout.unpin.pinned)
  && out.together.standIns === 2 && out.together.bothPinned && out.closedMidway.standInsLeft === 0
  && out.noOp.standIns === 0 && out.noOp.glides === 0 && out.restored.standIns === 0 && out.again.hiddenWhileFlying;
return { ok, ...out };
