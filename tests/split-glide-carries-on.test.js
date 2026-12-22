// A split view's panes on their way to a new layout (scripts/split-view.mjs, scripts/pane-stage.mjs),
// changed again before they're there, go on from where they are at the speed they have, toward their
// new places: they don't stop and set off again from a standstill, nor start over from their old ones.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const a = add("A"), b = add("B"), c = add("C");
const sv = gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = a;
await wait(1200);
const { stage, choose, addToSplit } = window.aetherSplitView;
const keys = ["x", "y", "w", "h"];
const time = f => document.timeline.currentTime - f.clock.start;
const speed = (f, t) => keys.map(k => (f.boxAt(t + 1)[k] - f.boxAt(Math.max(t - 1, 0))[k]) / (t + 1 - Math.max(t - 1, 0)));
// How far what's seen of a pane is from where it should be by now.
const sizes = [];
const off = f => {
  const clip = side => document.querySelector(`#aether-stage [aether-frame-of="${f.tab.linkedPanel}"] > .body.left${side}`).getBoundingClientRect();
  // (Lying smaller or larger on its way, about its middle or, joining, the edge it pushes with.)
  const area = gBrowser.tabpanels.getBoundingClientRect(), box = f.boxAt(Math.max(time(f), 0)), seen = clip(""), { size } = f.lieAt(time(f));
  sizes.push(size);
  if (Math.abs(size - 1) > 0.001) return Math.abs(clip(" > .right").right - seen.left - box.w * size);
  return Math.max(Math.abs(clip("").left - area.left - box.x), Math.abs(clip(" > .right").right - area.left - box.x - box.w));
};
// Changed as a pane's well on its way.
const fast = f => speed(f, time(f)).some(v => Math.abs(v) > 0.3);
const change = async (tab, act, when = fast) => {
  let first = null, drawn = 0;
  for (let i = 0; i < 200 && !first; i++) {
    await frame();
    const f = stage.on(tab);
    if (!f?.clock.start || time(f) < 0) continue;
    drawn = Math.max(drawn, off(f));
    if (when(f)) first = f;
  }
  if (!first) return { ok: false, moving: false };
  act();
  for (let i = 0; i < 20 && stage.on(tab) === first; i++) await frame();
  const second = stage.on(tab);
  if (!second || second === first) return { ok: false, again: false };
  const t = second.clock.start - first.clock.start, was = first.boxAt(t), from = second.boxAt(0), v1 = speed(first, t), v2 = speed(second, 0);
  for (let i = 0; i < 4 && stage.on(tab) === second; i++) {
    drawn = Math.max(drawn, off(second));
    await frame();
  }
  // (And lying as it was.)
  const lay = first.lieAt(t), then = second.lieAt(0), jump = Math.max(...keys.map(k => Math.abs(was[k] - from[k])), ...Object.keys(lay).map(k => 100 * Math.abs(lay[k] - then[k])));
  const sameSpeed = keys.every((k, i) => Math.abs(v1[i] - v2[i]) <= Math.max(0.05, Math.abs(v1[i]) * 0.15));
  return { ok: jump < 0.5 && sameSpeed && (when !== fast || v1.some(v => Math.abs(v) > 0.2)) && drawn < 1.5, at: Math.round(t), jump: +jump.toFixed(3), before: v1.map(v => +v.toFixed(2)), after: v2.map(v => +v.toFixed(2)), drawn: +drawn.toFixed(2) };
};
const out = {};
choose("stacked");
out.layouts = await change(b, () => choose("side"));
await stage.over();
await wait(300);
// A page added, and closed again while it's still on its way in; and one more as that one goes.
addToSplit(sv, c);
out.closedAgain = await change(b, () => gBrowser.removeTab(c, { animate: true }));
const d = add("D");
out.andAnother = await change(b, () => addToSplit(sv, d), f => time(f) > 40);
await stage.over();
await wait(500);
out.clean = !document.getElementById("aether-stage") && !gBrowser.tabpanels.hasAttribute("aether-stage") && !document.querySelector("#tabbrowser-tabpanels > :is(.aether-held, .aether-gone, .aether-unseen)") && sv.tabs.length === 3;
return { ok: out.layouts.ok && out.closedAgain.ok && out.andAnother.ok && out.clean, ...out };
