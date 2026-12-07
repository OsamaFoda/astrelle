// timeout: 60
// One search, floating: going to type in the address bar (focusing it, a new tab), it's in the
// middle of the window, wider, over the dimmed page; in compact mode the sidebar stays away
// meanwhile; Esc and back to the page, it's in its place again and the page isn't dimmed.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const out = {};
const urlbar = document.getElementById("urlbar"), scrim = document.getElementById("aether-urlbar-scrim");
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(800);
const rest = urlbar.getBoundingClientRect();
gURLBar.focus();
await wait(700);
let box = urlbar.getBoundingClientRect();
out.floats = urlbar.hasAttribute("aether-floating") && !scrim.hidden;
out.middle = Math.abs(box.left + box.width / 2 - innerWidth / 2) < 3 && box.width > rest.width + 100 && box.top > 60;
// Esc twice (clears, then leaves) and the page has the focus: in its place again.
gURLBar.blur();
gBrowser.selectedBrowser.focus();
await wait(700);
box = urlbar.getBoundingClientRect();
out.back = !urlbar.hasAttribute("aether-floating") && scrim.hidden && Math.abs(box.left - rest.left) < 2 && Math.abs(box.top - rest.top) < 2;
// A new tab: floating, ready to type.
BrowserCommands.openTab();
await wait(1000);
out.newTab = urlbar.hasAttribute("aether-floating") && gURLBar.focused;
gBrowser.selectedBrowser.focus();
await wait(500);
// Compact mode: the sidebar stays away while it floats.
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1200);
gURLBar.focus();
gURLBar.value = "abc";
gURLBar.inputField.dispatchEvent(new InputEvent("input", { bubbles: true }));
await wait(900);
const sidebar = document.getElementById("sidebar-container").getBoundingClientRect();
out.compactStaysAway = urlbar.hasAttribute("aether-floating") && sidebar.right <= 12;
gBrowser.selectedBrowser.focus();
Services.prefs.clearUserPref("aether.compactMode");
await wait(500);
return { ok: Object.values(out).every(Boolean), ...out };
