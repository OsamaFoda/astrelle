// timeout: 90
// The frosted glass behind compact mode's hovering sidebar (scripts/hover-glass.mjs) looks at the
// page less and less while it stays the same: over a still page, a handful of pictures in six
// seconds, not four a second; over a page that moves, still four a second, so the motion shows
// through. A key press looks again at once. And the loading star's shimmer ends (styles: a
// shimmer that never stops keeps the graphics card drawing). Reports the CPU time the browser
// and graphics processes used meanwhile.
// (Its pictures: aether.liveGlass is off here, as for a page that can't blur itself. Live, no
// pictures are taken at all: compact-live-glass.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liveGlass", false);
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

const cpu = async () => {
  const info = await ChromeUtils.requestProcInfo();
  return [info, ...info.children.filter(c => c.type === "gpu")].reduce((sum, p) => sum + p.cpuTime, 0) / 1e6;
};
async function pictures(page, ms, during) {
  gBrowser.selectedTab = gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(page));
  move(innerWidth / 2, innerHeight / 2);
  await wait(1500);
  const global = gBrowser.selectedBrowser.browsingContext.currentWindowGlobal;
  let taken = 0;
  const draw = global.drawSnapshot.bind(global);
  global.drawSnapshot = (...args) => { taken++; return draw(...args); };
  move(2, innerHeight / 2); await wait(400); move(100, innerHeight / 2); await wait(600);
  taken = 0;
  const before = await cpu();
  await (during ? during() : wait(ms));
  const used = Math.round((await cpu()) - before);
  const result = { taken, cpuMs: used };
  delete global.drawSnapshot;
  move(innerWidth / 2, innerHeight / 2);
  await wait(800);
  gBrowser.removeTab(gBrowser.selectedTab);
  return result;
}
const out = {};
out.still = await pictures('<body style="margin:0;background:#3a6">', 6000);
out.moving = await pictures('<style>@keyframes m{to{background-position:400px 0}}body{margin:0;height:100vh;'
  + 'background:repeating-linear-gradient(90deg,#c33 0 40px,#36c 40px 80px);animation:m 1s linear infinite}</style>', 3000);
// Still, but a key pressed after it has settled: a fresh look within a moment.
out.key = await pictures('<body style="margin:0;background:#a63">', 0, async () => {
  await wait(4000);
  const settled = Date.now();
  let seen = 0;
  const global = gBrowser.selectedBrowser.browsingContext.currentWindowGlobal;
  const counting = global.drawSnapshot;
  global.drawSnapshot = (...args) => { seen ||= Date.now() - settled; return counting(...args); };
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
  await wait(600);
  out.keyLookedWithinMs = seen;
  global.drawSnapshot = counting;
});
// The loading star's shimmer has an end.
const text = await (await fetch("chrome://aether/content/styles/aether.css")).text();
out.shimmerEnds = /aether-charged/.test(text) && !/aether-charged[^;]*infinite/.test(text);
Services.prefs.clearUserPref("aether.compactMode");
Services.prefs.clearUserPref("aether.compactReveal");
return {
  ok: out.still.taken <= 8 && out.moving.taken >= 9 && out.keyLookedWithinMs > 0 && out.keyLookedWithinMs < 400 && out.shimmerEnds,
  ...out,
};
