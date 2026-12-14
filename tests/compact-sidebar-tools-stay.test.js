// timeout: 60
// Compact mode hides the sidebar just past the window's edge, where Firefox's check of its tool
// buttons found none of them fitting: it hid them all, with copies in its "more tools" menu, and
// as the sidebar slid back showed them one by one, buttons popping in mid-glide. Now they stay
// where they are, hidden with the sidebar and sliding in with it. And buttons Firefox hid before
// (as it had, starting in compact mode) are back once the sidebar is in its place.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, {});
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1500);
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
const main = document.querySelector("sidebar-main");
const list = document.getElementById("tools-overflow-list");
const tools = () => [...main.buttonGroup.children].filter(b => b.getAttribute("view"));
const hidden = () => tools().filter(b => b.style.visibility === "hidden").length;
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
const out = { tools: tools().length >= 3, keptWhileHidden: list.children.length === 0 && hidden() === 0 };
move(1, innerHeight / 2);
let poppedIn = false;
for (let i = 0; i < 45; i++) {
  await frame();
  if (hidden() || list.children.length) poppedIn = true;
}
out.slidInTogether = !poppedIn;
// As Firefox had left them: hidden, with copies in its menu.
move(innerWidth / 2, innerHeight / 2);
await wait(1200);
for (const button of tools()) {
  list.append(main.createCopyButton(button.getAttribute("view")));
  button.style.visibility = "hidden";
}
move(1, innerHeight / 2);
await wait(1200);
out.backOnceInPlace = list.children.length === 0 && hidden() === 0;
move(innerWidth / 2, innerHeight / 2);
Services.prefs.setBoolPref("aether.compactMode", false);
await wait(500);
return { ok: Object.values(out).every(Boolean), ...out };
