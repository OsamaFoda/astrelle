// Compact mode: dragging a tab out of the sidebar keeps the sidebar out until the drag ends
// (while something's dragged the mouse isn't seen to be on it, and it slid away from under it).
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1200);
const tab = gBrowser.addTrustedTab("about:robots");
await wait(500);
const root = document.documentElement;
const out = { before: !root.hasAttribute("aether-hold") };
const dt = new DataTransfer();
tab.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
await wait(100);
out.held = root.hasAttribute("aether-hold");
tab.dispatchEvent(new DragEvent("dragend", { bubbles: true, cancelable: true, dataTransfer: dt }));
await wait(100);
out.released = !root.hasAttribute("aether-hold");
Services.prefs.clearUserPref("aether.compactMode");
await wait(500);
return { ok: Object.values(out).every(Boolean), ...out };
