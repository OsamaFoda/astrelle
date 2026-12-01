// In Arabic (right to left) compact mode keeps the sidebar at the right, where the line starts: it
// comes out there, by the edge that calls it, with its tabs, and the page moves aside to the left
// of it rather than lying over it; away, it's off past the right edge.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.locale.availableLocales = ["en-US", "ar"];
Services.locale.requestedLocales = ["ar"];
document.documentElement.dir = "rtl";
Services.prefs.setStringPref("aether.compactReveal", "push");
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1200);
const root = document.documentElement;
root.setAttribute("aether-hold", "");
await wait(1200);
const box = id => document.getElementById(id).getBoundingClientRect();
const sidebar = box("sidebar-container"), page = box("tabbrowser-tabbox"), edge = box("aether-edge");
const tab = gBrowser.selectedTab.getBoundingClientRect();
const out = {
  sidebarFromRight: Math.round(innerWidth - sidebar.right),
  tabInSidebar: tab.left >= sidebar.left - 1 && tab.right <= sidebar.right + 1,
  pageBesideIt: page.right <= sidebar.left + 1,
  edgeFromRight: Math.round(innerWidth - edge.right),
};
// Let go (compact mode, just switched on with them out, keeps them out until the mouse has been and
// gone: that too).
root.removeAttribute("aether-hold");
root.removeAttribute("aether-kept");
await wait(1200);
const away = box("sidebar-container");
out.awayAt = [Math.round(away.left), Math.round(away.right)];
out.awayPastRight = away.left >= innerWidth - 1;
Services.prefs.setBoolPref("aether.compactMode", false);
Services.locale.requestedLocales = ["en-US"];
document.documentElement.dir = "ltr";
const ok = out.sidebarFromRight <= 8 && out.tabInSidebar && out.pageBesideIt && out.edgeFromRight === 0 && out.awayPastRight;
return { ok, ...out };
