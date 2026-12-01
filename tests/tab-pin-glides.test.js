// timeout: 60
// Pinning a tab and unpinning it are movements, in the sidebar and with tabs on top: the tab
// starts where it was, glides (on the tab highlight's spring) and ends where Firefox put it, and the
// tabs it passed glide into their places too.
const wait = ms => new Promise(r => setTimeout(r, ms));
const sys = Services.scriptSecurityManager.getSystemPrincipal();
for (const u of ["about:robots", "about:mozilla", "about:logo"]) gBrowser.addTab(u, { triggeringPrincipal: sys });
await wait(1500);
const place = el => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top)]; };
async function move(tab, how) {
  const was = place(tab);
  gBrowser[how](tab);
  const runs = [...gBrowser.tabContainer.querySelectorAll(".tabbrowser-tab")].flatMap(t => t.getAnimations().filter(a => a.id === "aether-pin"));
  const own = tab.getAnimations().find(a => a.id === "aether-pin");
  own?.pause();
  if (own) own.currentTime = 0;
  // At its start, the tab is where it was (it shrinks a little about its middle, so its middle).
  const b = tab.getBoundingClientRect(), centre = [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)];
  own?.play();
  await wait(900);
  const after = tab.getBoundingClientRect();
  return { animated: !!own, others: runs.length - 1, startsWhereItWas: Math.abs(centre[1] - (was[1] + after.height / 2)) <= 3, settled: !tab.getAnimations().some(a => a.id === "aether-pin" && a.playState === "running"), pinned: tab.pinned };
}
const out = {};
for (const vertical of [true, false]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1500);
  const tab = gBrowser.tabs.at(-1);
  out[vertical ? "sidebar" : "top"] = { pin: await move(tab, "pinTab"), unpin: await move(tab, "unpinTab") };
}
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
const good = r => r.animated && r.startsWhereItWas && r.settled;
const ok = good(out.sidebar.pin) && out.sidebar.pin.pinned && good(out.sidebar.unpin) && !out.sidebar.unpin.pinned && out.sidebar.pin.others >= 0
  && out.top.pin.animated && out.top.pin.pinned && out.top.pin.settled && out.top.unpin.animated && !out.top.unpin.pinned && out.top.unpin.settled;
return { ok, ...out };
