// Going back to a new tab you opened earlier (a click on it) puts you in the address bar, ready to
// type, as opening it did; another tab doesn't.
const wait = ms => new Promise(r => setTimeout(r, ms));
BrowserCommands.openTab();
await wait(1500);
const fresh = gBrowser.selectedTab;
const other = gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(1000);
gBrowser.selectedBrowser.focus();
const otherFocused = gURLBar.focused;
gBrowser.selectedTab = fresh;
await wait(500);
const freshFocused = gURLBar.focused;
gBrowser.selectedTab = other;
return { ok: freshFocused && !otherFocused, freshFocused, otherFocused };
