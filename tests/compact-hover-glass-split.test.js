// timeout: 60
// Compact mode over the page in Frosted Glass, over a wallpaper: before the sidebar has its picture
// of the page under it, it's solid (the wallpaper's see-through frost had won, so the page showed
// through it, sharp). And in a split view with the pane beside it selected, it still gets its
// picture: of the pane under it, which isn't the tab you're on (none was taken).
// (Its pictures: aether.liveGlass is off here, as for a page that can't blur itself.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement;
Services.prefs.setBoolPref("aether.liveGlass", false);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1500);
const page = "data:text/html," + encodeURIComponent("<body style='margin:0;font:24px sans-serif'>" + "<p>Some words under the sidebar.</p>".repeat(40));
const [a, b] = [gBrowser.addTrustedTab(page), gBrowser.addTrustedTab(page)];
gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = b;
await wait(2000);
const sidebar = document.getElementById("sidebar-container");
// (As rgb(), rgba() or color(srgb r g b / a), as a mix of colours comes out.)
const alpha = colour => { const m = colour.match(/\/\s*([\d.]+)\s*\)$/) ?? colour.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/); return m ? Number(m[1]) : 1; };
// (Its picture may be taken already, in a quiet moment: without it, as before one comes.)
root.removeAttribute("aether-hover-backdrop");
const solidBefore = alpha(getComputedStyle(sidebar).backgroundColor) === 1;
const rightPaneSelected = b.linkedBrowser.getBoundingClientRect().left > a.linkedBrowser.getBoundingClientRect().left;
root.setAttribute("aether-kept", "");
await wait(2500);
const out = {
  wallpaper: root.hasAttribute("aether-wallpaper"),
  solidBefore,
  rightPaneSelected,
  pictureOfPaneUnder: root.hasAttribute("aether-hover-backdrop"),
};
root.removeAttribute("aether-kept");
Services.prefs.setBoolPref("aether.compactMode", false);
return { ok: Object.values(out).every(Boolean), ...out };
