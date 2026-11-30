// Switching workspace, the glass slides from the workspace you left to the one you're in (as the
// tabs' highlight does), with the button's own glass waiting until it lands; off with the sliding
// highlight setting.
const wait = ms => new Promise(r => setTimeout(r, ms));
const ws = window.aetherWorkspaces;
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "two", name: "Second" }, { id: "three", name: "Third" }]));
await wait(500);
const strip = document.getElementById("aether-workspaces");
const button = id => strip.querySelector(`.aether-ws[data-ws="${id}"]`);
ws.switchTo("home");
await wait(800);
ws.switchTo("three");
await new Promise(r => requestAnimationFrame(r));
const lens = strip.querySelector(".aether-ws-lens");
const during = { lens: !!lens, running: lens?.getAnimations().length > 0, waiting: button("three")?.hasAttribute("aether-lens-moving") };
await wait(900);
const after = { gone: !strip.querySelector(".aether-ws-lens"), settled: !button("three")?.hasAttribute("aether-lens-moving"), active: button("three")?.hasAttribute("active") };
Services.prefs.setBoolPref("aether.tabLens", false);
ws.switchTo("home");
await new Promise(r => requestAnimationFrame(r));
const off = !strip.querySelector(".aether-ws-lens");
Services.prefs.clearUserPref("aether.tabLens");
const ok = during.lens && during.running && during.waiting && after.gone && after.settled && after.active && off;
return { ok, during, after, off };
