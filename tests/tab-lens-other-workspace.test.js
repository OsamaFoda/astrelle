// Going to another workspace (clicking it, or to a tab left open there) changes the whole list: the highlight doesn't slide in from where the other list's tab was, it's just there. Within
// a workspace it still slides.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
const ws = window.aetherWorkspaces;
const sys = Services.scriptSecurityManager.getSystemPrincipal();
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "two", name: "Second" }]));
await wait(500);
ws.switchTo("home");
await wait(500);
const { openSettings } = ChromeUtils.importESModule("chrome://aether/content/scripts/about-aether.mjs");
openSettings(window); // Astrelle Settings, opened in Main
await wait(1500);
const settings = gBrowser.selectedTab;
for (let i = 0; i < 4; i++) gBrowser.addTab("about:blank", { triggeringPrincipal: sys });
ws.switchTo("two");
await wait(800);
const here = gBrowser.addTab("about:blank", { triggeringPrincipal: sys });
gBrowser.selectedTab = here;
await wait(800);
const slides = async () => { await frame(); await frame(); return gBrowser.selectedTab.hasAttribute("aether-lens-moving"); };
const gliding = () => gBrowser.visibleTabs.filter(t => !t.pinned && !t.selected && t.getAnimations().length > 0).length;
ws.switchTo("home"); // back to Main, landing on Astrelle Settings
const across = await slides();
const glided = gliding();
await wait(800);
const neighbour = gBrowser.visibleTabs.find(t => t !== settings && !t.pinned);
gBrowser.selectedTab = neighbour;
const within = await slides();
return { ok: across && glided >= 3 && within && ws.active() === "home", across, glided, within, workspace: ws.active() };
