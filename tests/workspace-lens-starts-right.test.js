// Going to another workspace whose tabs sit above the tab you leave in the list (new tabs go to the
// top), the highlight starts its slide where that tab's glass was, not lower down: shown for an
// instant before the old ones are hidden, the new tabs pushed it down.
// (The highlight on its way is a drop made of pieces, scripts/tab-lens.mjs: its box is from its first
// piece's near edge to its last one's far edge, and its animations are theirs.)
{
  const box = Element.prototype.getBoundingClientRect, animations = Element.prototype.getAnimations;
  Element.prototype.getBoundingClientRect = function () {
    const pieces = this.querySelectorAll?.(":scope > .aether-drop > .aether-drop-window");
    if (!pieces?.length) return box.call(this);
    const a = box.call(pieces[1].firstChild), b = box.call(pieces[2].firstChild);
    return new DOMRect(a.left, a.top, b.right - a.left, b.bottom - a.top);
  };
  Element.prototype.getAnimations = function (options) {
    return animations.call(this, this.querySelector?.(":scope > .aether-drop") ? { subtree: true } : options);
  };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
const ws = window.aetherWorkspaces;
const sys = Services.scriptSecurityManager.getSystemPrincipal();
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "two", name: "Second" }]));
await wait(500);
ws.switchTo("home"); await wait(300);
for (let i = 0; i < 4; i++) gBrowser.addTab("about:blank", { triggeringPrincipal: sys });
await wait(400);
gBrowser.selectedTab = gBrowser.visibleTabs.at(-1); await wait(800);
ws.switchTo("two"); await wait(300);
for (let i = 0; i < 3; i++) gBrowser.moveTabTo(gBrowser.addTab("about:blank", { triggeringPrincipal: sys }), { tabIndex: 0 });
await wait(400);
gBrowser.selectedTab = gBrowser.visibleTabs.at(-1); await wait(800);
ws.switchTo("home"); await wait(800); // Main's last tab again
const leaving = gBrowser.selectedTab;
const was = leaving.querySelector(".tab-background").getBoundingClientRect();
ws.switchTo("two"); // Second's three tabs are above it in the list
await frame();
const glass = gBrowser.selectedTab.querySelector(".tab-background");
for (const a of glass.getAnimations()) { a.pause(); a.currentTime = 0; }
await frame();
const at = glass.getBoundingClientRect();
const off = Math.round(Math.abs((at.top + at.height / 2) - (was.top + was.height / 2)));
for (const a of glass.getAnimations()) a.play();
return { ok: glass.getAnimations().length > 0 && off <= 4, off };
