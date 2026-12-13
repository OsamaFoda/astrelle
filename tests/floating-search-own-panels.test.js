// timeout: 60
// In compact mode, a panel of the floating search's own (its trust button's: the site's
// permissions, with Veil's eye), opened from it: the sidebar stays away (the button's "open" and the panel
// had counted as the toolbar's, and brought it out), and the search stays out while the panel is
// open; closed, with the focus elsewhere, it goes back.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1500);
// (A page with the site's identity button: "Not Secure", for a page of its own.)
gBrowser.selectedTab = gBrowser.addTrustedTab("data:text/html," + encodeURIComponent("<p>A page</p>"));
await wait(1500);
const urlbar = document.getElementById("urlbar");
const sidebar = document.getElementById("sidebar-container");
// Asked for (Ctrl+L, or a split pane's Search): the page's address and its buttons, nothing typed.
document.getElementById("Browser:OpenLocation").doCommand();
await wait(900);
const icon = document.getElementById("trust-icon-container").getBoundingClientRect();
synthesizeMouseEvent("mousedown", icon.left + icon.width / 2, icon.top + icon.height / 2, { button: 0 }, {});
synthesizeMouseEvent("mouseup", icon.left + icon.width / 2, icon.top + icon.height / 2, { button: 0 }, {});
await wait(700);
const panel = document.getElementById("trustpanel-popup");
const out = {
  panelOpen: panel?.state === "open",
  searchStays: urlbar.hasAttribute("aether-floating"),
  sidebarAway: sidebar.getBoundingClientRect().right <= 8,
};
panel?.hidePopup();
gBrowser.selectedBrowser.focus();
await wait(800);
out.backAfter = !urlbar.hasAttribute("aether-floating");
Services.prefs.setBoolPref("aether.compactMode", false);
return { ok: Object.values(out).every(Boolean), ...out };
