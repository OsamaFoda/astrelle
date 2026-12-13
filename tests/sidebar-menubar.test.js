// timeout: 60
// The menu bar (Alt) in the sidebar layout: it shows over the address bar, which moves down, and
// the sidebar shows the whole of both (it had shown only as far as the address bar's old place, so
// half of it was cut off), with the tabs under them; its menus wrap onto rows inside the sidebar,
// all in reach. Hidden again, everything is back where it was.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1200);
const menubar = document.getElementById("toolbar-menubar");
const urlbar = document.getElementById("urlbar-container");
const toolbox = document.getElementById("navigator-toolbox");
const sidebar = document.getElementById("sidebar-container");
const shownTo = () => toolbox.getBoundingClientRect().top + parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--aether-toolbox-height"));
const tabsTop = () => document.getElementById("tabbrowser-arrowscrollbox").getBoundingClientRect().top;
const before = { urlbar: urlbar.getBoundingClientRect().top, tabs: tabsTop() };
// What pressing Alt does: the menu bar shows (autohidden, it's "inactive" when hidden).
menubar.removeAttribute("inactive");
await wait(500);
const u = urlbar.getBoundingClientRect();
const menus = [...document.querySelectorAll("#main-menubar > menu")].filter(m => m.checkVisibility());
const right = sidebar.getBoundingClientRect().right;
const out = {
  urlbarMovedDown: u.top > before.urlbar + 10,
  urlbarWhole: u.bottom <= shownTo() + 0.5,
  tabsUnderIt: tabsTop() >= u.bottom,
  menusInReach: menus.length >= 5 && menus.every(m => m.getBoundingClientRect().right <= right + 0.5),
};
menubar.setAttribute("inactive", "true");
await wait(500);
out.backAfter = Math.abs(urlbar.getBoundingClientRect().top - before.urlbar) < 1 && Math.abs(tabsTop() - before.tabs) < 1;
return { ok: Object.values(out).every(Boolean), ...out };
