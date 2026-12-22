// timeout: 60
// Supernova: the window has a picture of it, and the New Tab page draws it moving over that, where
// the computer can (webgl.force-enabled asks for it here). It rests while the page isn't seen, and is
// gone with another wallpaper, on battery saver and with reduced motion. A computer that can't draw it
// (GitHub's, without a graphics driver) keeps the picture, and nothing's left lying on it.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, ms = 9000) => {
  for (const end = performance.now() + ms; performance.now() < end; await wait(100)) if (await what()) return true;
  return false;
};
const set = { "webgl.force-enabled": true, "aether.liquidGlass": true };
for (const [pref, value] of Object.entries(set)) Services.prefs.setBoolPref(pref, value);
Services.prefs.setStringPref("aether.wallpaper", "supernova");
const errors = [];
const listener = { observe: m => /[Ss]upernova/.test(m.message ?? m) && !/context was lost/.test(m.message ?? m) && // (let go on purpose)
   errors.push(String(m.message ?? m).slice(0, 300)) };
Services.console.registerListener(listener);
const out = {};
BrowserCommands.openTab();
await wait(1500);
const tab = gBrowser.selectedTab;
const page = gBrowser.selectedBrowser.contentWindow;
const canvas = () => page.document.getElementById("supernova");
out.windowStill = document.documentElement.getAttribute("aether-wallpaper") === "picture";
out.webgl = !!page.document.createElement("canvas").getContext("webgl2");
if (!out.webgl) {
  await wait(1500);
  const root = page.document.documentElement;
  out.pictureStays = !canvas() && !root.hasAttribute("aether-supernova") && !window.aetherSupernova?.players.size
    && document.documentElement.style.getPropertyValue("--aether-wallpaper").includes("supernova-");
  const others = errors.filter(e => !e.includes("Failed to create WebGL context")); // (only what's expected)
  Services.console.unregisterListener(listener);
  gBrowser.removeTab(tab, { animate: false });
  for (const pref of [...Object.keys(set), "aether.wallpaper"]) Services.prefs.clearUserPref(pref);
  return { ok: out.windowStill && out.pictureStays && !others.length, ...out, others };
}
out.shown = await until(() => canvas()?.hasAttribute("shown"));
// Behind another tab, it asks for no frames; back in front, it goes on.
let frames = 0;
const ask = page.requestAnimationFrame.bind(page);
page.requestAnimationFrame = callback => { frames++; return ask(callback); };
const elsewhere = gBrowser.addTrustedTab("about:blank"); // (another New Tab page would go on playing it)
gBrowser.selectedTab = elsewhere;
await wait(500);
frames = 0;
await wait(800);
out.behind = frames;
// The theme changed meanwhile: the picture under it is the new one's, and the page's drawn in it already.
const shared = window.aetherSupernova;
await wait(300);
const at = shared.time;
Services.prefs.setStringPref("aether.palette", "aurora");
await wait(400);
out.recoloured = shared.theme === "aurora" && document.documentElement.style.getPropertyValue("--aether-wallpaper").includes("supernova-aurora.jpg");
out.stood = shared.time === at && !shared.players.size; // its time stands still
gBrowser.selectedTab = tab;
await wait(1500);
out.back = frames;
// Another new tab starts with the frame this one's at, not with another picture.
BrowserCommands.openTab();
let second = null;
out.goesOn = await until(() => (second = gBrowser.selectedBrowser.contentDocument)?.getElementById("supernova-still"), 3000) && second !== page.document;
gBrowser.removeTab(gBrowser.selectedTab, { animate: false });
gBrowser.selectedTab = tab;
await wait(500);
gBrowser.selectedTab = elsewhere; // (its time is counted as a page stops playing it)
await wait(500);
out.passed = shared.time > at;
gBrowser.selectedTab = tab;
await wait(500);
// Behind another window it rests, and goes on once its own is in front again (it had stayed still: as a
// window comes forward, its document doesn't have the focus yet).
const other = OpenBrowserWindow();
await new Promise(r => other.addEventListener("load", r, { once: true }));
out.restsBehind = await until(() => Services.focus.activeWindow === other && !shared.players.size);
window.focus();
out.inFront = await until(() => shared.players.size === 1, 3000);
other.close();
await wait(500);
Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
out.goneReduced = await until(() => !canvas());
Services.prefs.clearUserPref("ui.prefersReducedMotion");
out.backAgain = await until(() => canvas()?.hasAttribute("shown"));
// (Battery saver, as the desktop would say it: a gdbus of the test's own, found first.)
const folder = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "supernova-test");
const gdbus = PathUtils.join(folder, "gdbus");
const say = async profile => {
  await IOUtils.writeUTF8(gdbus, `#!/bin/sh\necho "(<'${profile}'>,)"\n`);
  await IOUtils.setPermissions(gdbus, 0o755);
  window.dispatchEvent(new Event("activate"));
};
const path = Services.env.get("PATH");
Services.env.set("PATH", `${folder}:${path}`);
await say("power-saver");
out.goneSaver = await until(() => !canvas());
await wait(1000);
out.stillGone = !canvas();
await say("balanced");
out.afterSaver = await until(() => canvas()?.hasAttribute("shown"));
Services.env.set("PATH", path);
await IOUtils.remove(folder, { recursive: true });
Services.prefs.setStringPref("aether.wallpaper", "silk");
out.goneStill = await until(() => !canvas());
Services.console.unregisterListener(listener);
gBrowser.removeTab(elsewhere, { animate: false });
gBrowser.removeTab(tab, { animate: false });
for (const pref of [...Object.keys(set), "aether.wallpaper", "aether.palette"]) Services.prefs.clearUserPref(pref);
return { ok: out.windowStill && !errors.length && out.webgl && out.shown && out.behind === 0 && out.back > 2 && out.recoloured && out.stood && out.goesOn && out.passed && out.restsBehind && out.inFront && out.goneReduced && out.backAgain && out.goneSaver && out.stillGone && out.afterSaver && out.goneStill, ...out, errors };
