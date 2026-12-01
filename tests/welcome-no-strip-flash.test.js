// dark
// Going on through the welcome (Continue), a step's buttons get no frosted strip behind them for a
// moment while its words rise into place: only a step longer than its panel has one.
const wait = ms => new Promise(r => setTimeout(r, ms));
const tab = gBrowser.selectedTab = gBrowser.addTrustedTab("chrome://aether/content/welcome/welcome.html");
await wait(3000);
const doc = tab.linkedBrowser.contentDocument, win = tab.linkedBrowser.contentWindow;
const flashes = [];
for (let step = 0; step < 3; step++) {
  const shown = doc.querySelector(".step:not([hidden]):not([leaving])");
  (shown.querySelector("[data-next]") ?? shown.querySelector(".primary")).click();
  const began = performance.now();
  while (performance.now() - began < 1600) {
    await new Promise(r => win.requestAnimationFrame(r));
    const now = doc.querySelector(".step:not([hidden]):not([leaving])");
    if (now?.hasAttribute("scrolls") && now.scrollHeight <= now.clientHeight + 1) flashes.push(now.dataset.step);
  }
}
return { ok: flashes.length === 0, flashes: [...new Set(flashes)] };
