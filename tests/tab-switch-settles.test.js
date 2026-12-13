// timeout: 60
// Switching tabs, the page you switch to settles in, on the graphics card: from below for a tab
// further down the list, from above for one further up; to a split view, each of its pages, one
// after another. Not between the pages of one split view.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const [a, b, c, d] = ["about:robots", "about:mozilla", "about:logo", "about:license"].map(p => gBrowser.addTrustedTab(p));
gBrowser.selectedTab = a;
await wait(1500);
const settling = async tab => {
  await new Promise(r => window.addEventListener("TabSwitchDone", r, { once: true }));
  await wait(40);
  return document.getElementById(tab.linkedPanel).getAnimations().filter(x => x.playState === "running" && x.effect.getKeyframes().some(k => "translate" in k));
};
const out = {};
let wait1 = settling(b);
gBrowser.selectedTab = b;
let moving = await wait1;
out.settles = moving.length === 1 && moving[0].isRunningOnCompositor;
out.fromBelow = parseFloat(String(moving[0]?.effect.getKeyframes()[0].translate).split(" ")[1]) > 0;
await wait(500);
wait1 = settling(a);
gBrowser.selectedTab = a;
moving = await wait1;
out.fromAbove = parseFloat(String(moving[0]?.effect.getKeyframes()[0].translate).split(" ")[1]) < 0;
await wait(500);
gBrowser.addTabSplitView([c, d]);
gBrowser.selectedTab = c;
await wait(1500);
gBrowser.selectedTab = d;
await wait(300);
out.notBetweenPanes = !document.getElementById(d.linkedPanel).getAnimations().some(x => x.effect.getKeyframes().some(k => "translate" in k && k.opacity !== undefined));
// From a page of its own to a split view (as from a pinned tab to a pinned split's tile): each of
// its pages settles in, one after another.
gBrowser.selectedTab = a;
await wait(800);
const into = new Promise(r => window.addEventListener("TabSwitchDone", r, { once: true }));
gBrowser.selectedTab = c;
await into;
await wait(30);

const settles = t => document.getElementById(t.linkedPanel).getAnimations().find(x => x.effect.getKeyframes().some(k => "translate" in k && k.opacity !== undefined));
const [sc, sd] = [settles(c), settles(d)];
out.everyPageOfTheSplit = !!sc && !!sd && sd.effect.getTiming().delay > sc.effect.getTiming().delay;
return { ok: Object.values(out).every(Boolean), ...out };
