// timeout: 60
// Opening a tab is a movement: in the sidebar the new tab fades in from the sidebar's edge while
// the tabs under it (a link opened from a tab lands right after it) glide down to make room; with tabs on
// top it fades in and rises.
// All on the graphics card. A pinned tab, or a session restored, opens still.
const wait = ms => new Promise(r => setTimeout(r, ms));
const sys = Services.scriptSecurityManager.getSystemPrincipal();
const out = {};
async function open(vertical) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1500);
  for (let i = gBrowser.tabs.length; i < 3; i++) gBrowser.addTab("about:mozilla", { triggeringPrincipal: sys });
  await wait(800);
  // A link opened from the first tab: Firefox puts it right after that one, in the middle.
  gBrowser.selectedTab = gBrowser.tabs.find(t => !t.pinned);
  await wait(300);
  const tab = gBrowser.addTab("about:robots", { triggeringPrincipal: sys, relatedToCurrent: true });
  await wait(60);
  const below = gBrowser.tabs.filter(t => t._tPos > tab._tPos && !t.pinned);
  const r = { fades: tab.getAnimations().length > 0, belowGlides: vertical ? below.some(t => t.getAnimations().length > 0) : true };
  await wait(120);
  const running = [tab, ...below].flatMap(el => el.getAnimations()).filter(a => a.playState === "running");
  r.onCard = running.every(a => a.isRunningOnCompositor);
  await wait(500);
  r.settled = tab.getAnimations().length === 0;
  gBrowser.removeTab(tab);
  await wait(500);
  return r;
}
out.sidebar = await open(true);
out.top = await open(false);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const pinned = gBrowser.addTab("about:robots", { triggeringPrincipal: sys, pinned: true });
await wait(60);
out.pinnedStill = pinned.getAnimations().length === 0;
gBrowser.removeTab(pinned);
const { E10SUtils } = ChromeUtils.importESModule("resource://gre/modules/E10SUtils.sys.mjs");
const before = new Set(gBrowser.tabs);
SessionStore.setWindowState(window, { windows: [{ tabs: [{ entries: [{ url: "about:mozilla", triggeringPrincipal_base64: E10SUtils.SERIALIZED_SYSTEMPRINCIPAL }] }] }] }, false);
await wait(60);
out.restoredStill = gBrowser.tabs.filter(t => !before.has(t)).every(t => t.getAnimations().length === 0);
const good = r => r.fades && r.belowGlides && r.onCard && r.settled;
return { ok: good(out.sidebar) && good(out.top) && out.pinnedStill && out.restoredStill, ...out };
