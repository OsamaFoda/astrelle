// Switching workspace, the glass slides from the workspace you left to the one you're in (as the
// tabs' highlight does), with the button's own glass waiting until it lands; off with the sliding
// highlight setting. In Frosted Glass, where the workspace's glass is drawn more firmly, too.
const wait = ms => new Promise(r => setTimeout(r, ms));
const ws = window.aetherWorkspaces;
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "two", name: "Second" }, { id: "three", name: "Third" }]));
await wait(500);
const strip = document.getElementById("aether-workspaces");
const button = id => strip.querySelector(`.aether-ws[data-ws="${id}"]`);
ws.switchTo("home");
await wait(800);
ws.switchTo("three");
await new Promise(r => requestAnimationFrame(r));
const lens = strip.querySelector(".aether-ws-lens");
const target = button("three");
const during = { lens: !!lens, running: lens?.getAnimations().length > 0, waiting: target?.hasAttribute("aether-lens-moving"),
  // one glass, not two: the workspace it goes to shows none of its own yet
  clear: getComputedStyle(target).boxShadow === "none" && getComputedStyle(target, "::before").content === "none" };
await wait(900);
const after = { gone: !strip.querySelector(".aether-ws-lens"), settled: !button("three")?.hasAttribute("aether-lens-moving"), active: button("three")?.hasAttribute("active") };
Services.prefs.setBoolPref("aether.tabLens", false);
ws.switchTo("home");
await new Promise(r => requestAnimationFrame(r));
const off = !strip.querySelector(".aether-ws-lens");
Services.prefs.clearUserPref("aether.tabLens");
Services.prefs.clearUserPref("aether.liquidGlass");
const ok = during.lens && during.running && during.waiting && during.clear && after.gone && after.settled && after.active && off;
return { ok, during, after, off };
