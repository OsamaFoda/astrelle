// timeout: 60
// Compact mode over the page in Frosted Glass, the sidebar out: closing the tab you're on, its page
// stays a moment, dissolving away under the next one's (scripts/tab-open.mjs), and keeps its glass
// under the sidebar till it's gone from sight (scripts/hover-glass.mjs); the next page has its own,
// the sidebar stays live all along, and the closed page's glass is let go of. (Its glass was put
// away as its tab closed, and the page showed through the sidebar sharp meanwhile, closing tabs
// quickly.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement;
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(1500);
const page = name => "data:text/html," + encodeURIComponent(`<title>${name}</title><body style='margin:0;font:24px sans-serif'>` + `<p>${name}: some words under the sidebar.</p>`.repeat(40));
const [a, b, c] = ["A", "B", "C"].map(name => gBrowser.addTrustedTab(page(name)));
for (const tab of [a, b, c]) {
  gBrowser.selectedTab = tab;
  await wait(500);
}
root.setAttribute("aether-kept", "");
await wait(1500);
// Which pages have their glass under the sidebar: where it's wanted, as every page process is told.
const glassed = id => Services.ppmm.sharedData.get("Astrelle:Glass")?.has(id) ?? false;
const closing = { id: c.linkedBrowser.browserId, panel: document.getElementById(c.linkedPanel) };
const frames = [];
let watching = true;
const look = () => {
  if (!watching) return;
  const shown = closing.panel.isConnected && closing.panel.classList.contains("aether-going");
  frames.push({ shown, sharp: shown && !glassed(closing.id), live: document.getElementById("sidebar-container").hasAttribute("aether-hover-live") });
  requestAnimationFrame(look);
};
const wasLive = document.getElementById("sidebar-container").hasAttribute("aether-hover-live");
gBrowser.removeTab(c, { animate: true });
requestAnimationFrame(look);
await wait(1500);
watching = false;
const out = {
  wasLive,
  next: gBrowser.selectedTab === b,
  framesShownClosing: frames.filter(f => f.shown).length,
  framesSharp: frames.filter(f => f.sharp).length,
  stayedLive: frames.every(f => f.live),
  nextGlassed: glassed(b.linkedBrowser.browserId),
  closedLetGo: !glassed(closing.id),
};
root.removeAttribute("aether-kept");
Services.prefs.setBoolPref("aether.compactMode", false);
return { ok: out.wasLive && out.next && out.framesShownClosing > 0 && out.framesSharp === 0 && out.stayedLive && out.nextGlassed && out.closedLetGo, ...out };
