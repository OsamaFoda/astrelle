// timeout: 60
// One search, floating: going to search in the address bar (typing in it, a click in it, Ctrl+L),
// it's in the middle of the window, wider, over the dimmed page; in compact mode the sidebar stays
// away meanwhile; Esc and back to the page, it's in its place again and the page isn't dimmed. Not
// when Firefox puts the cursor there for you (a new tab): it waits in its place till you type, and
// in compact mode the sidebar doesn't come out for it.
const wait = ms => new Promise(r => setTimeout(r, ms));
// Typing a letter in it, as a person does.
const type = text => {
  gURLBar.focus();
  gURLBar.value += text;
  gURLBar.inputField.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
};
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const out = {};
const urlbar = document.getElementById("urlbar"), scrim = document.getElementById("aether-urlbar-scrim");
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(800);
const rest = urlbar.getBoundingClientRect();
// The cursor put there: in its place still.
gURLBar.focus();
await wait(500);
out.focusStays = gURLBar.focused && !urlbar.hasAttribute("aether-floating") && scrim.hidden;
type("w");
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
// Ctrl+L, and a click in it: floating.
document.getElementById("Browser:OpenLocation").doCommand();
await wait(600);
out.ctrlL = urlbar.hasAttribute("aether-floating") && gURLBar.focused;
gBrowser.selectedBrowser.focus();
await wait(600);
for (const type of ["mousedown", "mouseup", "click"]) gURLBar.inputField.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
await wait(600);
out.click = urlbar.hasAttribute("aether-floating");
gBrowser.selectedBrowser.focus();
await wait(600);
// The search engine switcher (inside it): its menu opens, and it stays floating meanwhile.
type("w");
await wait(500);
urlbar.querySelector(".searchmode-switcher").click();
await wait(700);
out.switcherMenu = urlbar.hasAttribute("aether-floating") && !!urlbar.querySelector(".searchmode-switcher-panel-list[open]");
urlbar.querySelector(".searchmode-switcher-panel-list")?.hide?.();
await wait(400);
// Esc with nothing typed: back to the page.
gURLBar.handleRevert();
document.getElementById("Browser:OpenLocation").doCommand();
await wait(400);
// (Twice: Ctrl+L opens its suggestions, and Firefox's first Esc closes them.)
for (let i = 0; i < 2; i++) {
  urlbar.querySelector(".urlbar-input").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", keyCode: 27, bubbles: true, cancelable: true }));
  await wait(400);
}
await wait(200);
out.escBack = !urlbar.hasAttribute("aether-floating") && !gURLBar.focused;
// A new tab: ready to type, in its place; typing, it floats.
BrowserCommands.openTab();
await wait(1000);
out.newTabWaits = !urlbar.hasAttribute("aether-floating") && gURLBar.focused;
type("w");
await wait(600);
out.newTabTyping = urlbar.hasAttribute("aether-floating");
gBrowser.selectedBrowser.focus();
await wait(500);
// Compact mode: the sidebar stays away while it floats.
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1200);
// (A new tab there: the sidebar doesn't come out for the cursor being put in the address bar.)
BrowserCommands.openTab();
await wait(1200);
out.compactNewTabStaysAway = gURLBar.focused && !urlbar.hasAttribute("aether-floating") && document.getElementById("sidebar-container").getBoundingClientRect().right <= 12;
type("abc");
await wait(900);
const sidebar = document.getElementById("sidebar-container").getBoundingClientRect();
out.compactStaysAway = urlbar.hasAttribute("aether-floating") && sidebar.right <= 12;
gBrowser.selectedBrowser.focus();
await wait(600);
// Compact mode with tabs on top (the address bar hidden up with the toolbar): it floats in the
// middle all the same, seen.
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1500);
type("w");
await wait(800);
const top = urlbar.getBoundingClientRect();
out.compactTopTabs = urlbar.hasAttribute("aether-floating") && getComputedStyle(urlbar).opacity === "1" && Math.abs(top.top - innerHeight * 0.16) < 3;
gBrowser.selectedBrowser.focus();
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.clearUserPref("aether.compactMode");
await wait(500);
// Switched off (Astrelle Settings): it stays in its place.
Services.prefs.setBoolPref("aether.urlbar.float", false);
type("w");
await wait(600);
out.offStays = !urlbar.hasAttribute("aether-floating") && gURLBar.focused;
gBrowser.selectedBrowser.focus();
Services.prefs.clearUserPref("aether.urlbar.float");
return { ok: Object.values(out).every(Boolean), ...out };
