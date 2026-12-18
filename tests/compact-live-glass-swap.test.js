// timeout: 60
// Compact mode over the page in Frosted Glass, a split view: the page under the sidebar blurs itself
// under it (scripts/hover-glass.mjs), and after the split's panes move (two swapped, the same size
// as before), it's the page now under the sidebar that does, where the sidebar is over it. (The
// sidebar went on asking the page that had been under it, which blurred itself where it no longer
// was, and the page under the sidebar showed through it sharp.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement;
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(1500);
const page = name => "data:text/html," + encodeURIComponent(`<title>${name}</title><body style='margin:0;font:24px sans-serif'>` + `<p>${name}: some words under the sidebar.</p>`.repeat(40));
const a = gBrowser.addTrustedTab(page("A")), b = gBrowser.addTrustedTab(page("B"));
gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(2000);
// Which pages draw their glass: they say so once they have.
let shown = [];
window.messageManager.addMessageListener("Astrelle:Glass:shown", ({ target, data }) => data.ok && shown.push(target === a.linkedBrowser ? "A" : target === b.linkedBrowser ? "B" : "?"));
const sidebarOut = async () => {
  shown = [];
  root.setAttribute("aether-kept", "");
  await wait(1500);
  const asked = [...new Set(shown)];
  root.removeAttribute("aether-kept");
  await wait(1500);
  return asked;
};
const leftOf = () => (a.linkedBrowser.getBoundingClientRect().left < b.linkedBrowser.getBoundingClientRect().left ? "A" : "B");
const out = { before: { left: leftOf(), glass: await sidebarOut() } };
window.aetherSplitView.swap(a, b);
await wait(1500);
out.swapped = { left: leftOf(), glass: await sidebarOut() };
Services.prefs.setBoolPref("aether.compactMode", false);
const right = ({ left, glass }) => glass.length === 1 && glass[0] === left;
return { ok: right(out.before) && right(out.swapped) && out.before.left !== out.swapped.left, ...out };
