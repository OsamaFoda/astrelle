// A split view's panes gliding to a new layout (scripts/split-view.mjs), changed again on their
// way, go on from where they are at the speed they have, toward their new places: they don't stop
// and set off again from a standstill.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const a = add("A"), b = add("B");
gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(1200);
const panel = document.getElementById(b.linkedPanel);
window.aetherSplitView.choose("stacked");
// Once it's 100 ms on its way (it waits for the pages to show their new size first).
let first = null;
for (let i = 0; i < 120 && !first; i++) {
  await new Promise(r => requestAnimationFrame(r));
  const g = panel.aetherGlide;
  if (g?.animation.playState === "running" && g.animation.currentTime >= 100) first = g;
}
if (!first) return { ok: false, glided: false };
const started = first.animation.startTime; // (called off by the change, it forgets)
window.aetherSplitView.choose("side");
const second = panel.aetherGlide;
if (second === first || second.animation.startTime === null) return { ok: false, glidedAgain: second !== first };
// Where the first had it as the second set off.
const t = second.animation.startTime - started;
const keys = ["left", "top", "width", "height"];
const speed = (g, at) => Object.fromEntries(keys.map(k => [k, (g.at(at + 1)[k] - g.at(Math.max(at - 1, 0))[k]) / (at + 1 - Math.max(at - 1, 0))]));
const was = first.at(t), from = second.at(0), v1 = speed(first, t), v2 = speed(second, 0);
await wait(1000);
const out = {
  jump: +Math.max(...keys.map(k => Math.abs(was[k] - from[k]))).toFixed(4),
  // (Parts of the page area a second.)
  speedBefore: keys.map(k => +(v1[k] * 1000).toFixed(2)),
  speedAfter: keys.map(k => +(v2[k] * 1000).toFixed(2)),
  startedAtOnce: second.animation.startTime !== null,
};
const sameSpeed = keys.every(k => Math.abs(v1[k] - v2[k]) <= Math.max(0.0002, Math.abs(v1[k]) * 0.15));
const moving = keys.some(k => Math.abs(v1[k]) > 0.0005);
return { ok: out.jump <= 0.004 && sameSpeed && moving && out.startedAtOnce, ...out };
