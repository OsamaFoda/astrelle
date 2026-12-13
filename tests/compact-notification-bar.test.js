// timeout: 60
// Compact mode: a notification bar (like "pop-up blocked") for the tab you're on shows over the
// page's top edge, in sight, while the bars stay hidden (it isn't in them, so they needn't come
// out for it); one for another tab doesn't show. With vertical tabs and with top tabs.
const wait = ms => new Promise(r => setTimeout(r, ms));
const out = (vertical) => vertical
  ? document.getElementById("sidebar-container").getBoundingClientRect().right > 0
  : document.getElementById("navigator-toolbox").getBoundingClientRect().bottom > 8; // hidden, it rests faded out with 8 px over the page's top margin
const notify = (box, value) => box.appendNotification(value, {
  label: "Astrelle prevented this site from opening a pop-up window.",
  priority: box.PRIORITY_WARNING_MEDIUM,
}, [{ label: "Options", callback: () => true }]);
// Seen: the topmost thing at its middle is the bar itself (not clipped away, not under anything).
const seen = bar => {
  const r = bar.getBoundingClientRect();
  return r.width > 100 && r.height > 20 && r.top >= 0 && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("notification-message") === bar;
};
const results = {};
const other = gBrowser.addTab("about:blank", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
for (const vertical of [true, false]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  Services.prefs.setBoolPref("aether.compactMode", true);
  await wait(1500);
  const hiddenAtFirst = !out(vertical);
  const background = await notify(gBrowser.getNotificationBox(other.linkedBrowser), "aether-test-background");
  await wait(800);
  const otherTabsHidden = !background.checkVisibility() && !seen(background);
  const bar = await notify(gBrowser.getNotificationBox(), "aether-test");
  await wait(800);
  const barSeen = seen(bar);
  const barsStayHidden = !out(vertical);
  gBrowser.getNotificationBox().removeNotification(bar);
  gBrowser.getNotificationBox(other.linkedBrowser).removeNotification(background);
  Services.prefs.setBoolPref("aether.compactMode", false);
  await wait(800);
  results[vertical ? "vertical" : "top"] = { hiddenAtFirst, otherTabsHidden, barSeen, barsStayHidden };
}
gBrowser.removeTab(other);
const ok = Object.values(results).every(s => Object.values(s).every(Boolean));
return { ok, ...results };
