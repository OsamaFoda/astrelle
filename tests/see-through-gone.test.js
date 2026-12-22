// The see-through window is gone (it needed a blur extension of the desktop's): whoever had it has
// their wallpaper instead, in a window that's solid, and Settings offers the wallpapers right away.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.background", "desktop");
const win = OpenBrowserWindow();
await new Promise(r => win.addEventListener("load", r, { once: true }));
await wait(1500);
const out = { wallpaper: win.document.documentElement.getAttribute("aether-wallpaper"), left: Services.prefs.prefHasUserValue("aether.background") };
win.close();
const tab = gBrowser.addTrustedTab("about:astrelle#look");
gBrowser.selectedTab = tab;
await wait(2500);
const doc = tab.linkedBrowser.contentDocument;
out.choice = !!doc.querySelector('[data-pref="background"]');
out.offered = !doc.getElementById("wallpapers").hidden && doc.querySelectorAll("#wallpapers [data-url]").length > 3;
gBrowser.removeTab(tab);
Services.prefs.clearUserPref("aether.liquidGlass");
return { ok: out.wallpaper === "picture" && !out.left && !out.choice && out.offered, ...out };
