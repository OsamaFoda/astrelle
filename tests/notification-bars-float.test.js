// timeout: 60
// Notification bars float over the page's top edge in either layout: in sight (in the sidebar
// they were laid out where it shows nothing), sliding down as they fade in on the graphics card,
// with the page staying the size and place it is (with tabs on top they pushed it down and back,
// laying it out again on every frame). Clicks beside a bar reach the page; closed, it's gone.
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = {};
for (const vertical of [true, false]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1200);
  const browser = gBrowser.selectedBrowser;
  const before = browser.getBoundingClientRect();
  const box = gBrowser.getNotificationBox();
  const bar = await box.appendNotification("aether-float", {
    label: "Astrelle prevented this site from opening a pop-up window.",
    priority: box.PRIORITY_WARNING_MEDIUM,
  }, [{ label: "Options", callback: () => true }]);
  await wait(60);
  const sliding = bar.getAnimations().filter(a => a.playState === "running" && ["translate", "opacity"].includes(a.transitionProperty));
  const onGpu = sliding.length === 2 && sliding.every(a => a.isRunningOnCompositor);
  await wait(600);
  const r = bar.getBoundingClientRect(), page = browser.getBoundingClientRect();
  const middle = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const beside = document.elementFromPoint(page.left + 4, r.top + r.height / 2);
  const out = {
    onGpu,
    seen: middle?.closest("notification-message") === bar,
    overPageTop: r.left > page.left && r.right < page.right && r.top >= page.top && r.top < page.top + 30,
    pageStill: ["top", "height", "left", "width"].every(k => Math.abs(page[k] - before[k]) < 1),
    clicksBesideReachPage: !!beside && !beside.closest("#notifications-toolbar"),
  };
  box.removeNotification(bar);
  await wait(600);
  out.closed = !bar.isConnected && ["top", "height"].every(k => Math.abs(browser.getBoundingClientRect()[k] - before[k]) < 1);
  results[vertical ? "vertical" : "top"] = out;
}
const ok = Object.values(results).every(s => Object.values(s).every(Boolean));
return { ok, ...results };
