// timeout: 60
// A split pane's own Search, first in its bar: the pane becomes the tab you're on, the address
// bar floats out of that button (its box starts there, not in the sidebar), and what's typed
// opens in that pane, the others as they were.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const [a, b] = [gBrowser.addTrustedTab("about:robots"), gBrowser.addTrustedTab("about:mozilla")];
gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(1500);
const bar = document.getElementById(b.linkedPanel).querySelector(".aether-pane-bar");
const search = bar?.querySelector(".aether-pane-search");
const out = { firstInBar: bar?.firstElementChild === search, named: !!search?.textContent.trim() };
const at = search.getBoundingClientRect();
search.click();
// (Once Firefox has finished switching to the pane.)
const urlbar = document.getElementById("urlbar");
for (let i = 0; i < 60 && !urlbar.hasAttribute("aether-floating"); i++) await new Promise(r => requestAnimationFrame(r));
await new Promise(r => requestAnimationFrame(r));
const seen = urlbar.querySelector(".urlbar-background").getBoundingClientRect();
out.paneSelected = gBrowser.selectedTab === b;
out.floating = urlbar.hasAttribute("aether-floating");
// Early in its glide, its box is still by the button, nowhere near the sidebar.
out.outOfButton = Math.abs(seen.top - at.top) < 80 && seen.left > document.getElementById("sidebar-container").getBoundingClientRect().right - 20;
await wait(700);
gURLBar.value = "about:logo";
gURLBar.handleCommand(new KeyboardEvent("keydown", { key: "Enter" }));
await wait(1500);
out.openedInPane = b.linkedBrowser.currentURI.spec === "about:logo" && a.linkedBrowser.currentURI.spec === "about:robots";
return { ok: Object.values(out).every(Boolean), ...out };
