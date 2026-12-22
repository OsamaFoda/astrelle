// timeout: 90
// The tab list as a split view changes, in the sidebar and with tabs on top: made, a tab joining it,
// one of its pages closed, separated. A page's icon goes from its own row into the split view's, and
// back out to its own, and the rows and the names glide with it: nothing jumps there. A page closed
// is gone from the row soon after (with tabs on top, its icon used to stay for good), those after it
// closing up. A new tab opened into it comes in where it is, not from the end of the list.
const wait = ms => new Promise(r => setTimeout(r, ms));
const S = window.aetherSplitView;
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);

const run = async vertical => {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(1000);
  const [before, a, b, c, after] = ["Before", "Alpha", "Beta", "Gamma", "After"].map(add);
  gBrowser.selectedTab = a;
  await wait(1300);
  // Where things are: where each starts, and its middle down.
  const at = el => {
    if (!el?.isConnected || !el.checkVisibility()) return null;
    const r = el.getBoundingClientRect();
    return [r.left, r.top + r.height / 2];
  };
  const iconOf = tab => tab.querySelector(".tab-icon-stack");
  const watched = { iconA: () => at(iconOf(a)), iconB: () => at(iconOf(b)), iconC: () => at(iconOf(c)), before: () => at(before), after: () => at(after), name: () => at(a.splitview?.querySelector(".aether-split-name")) };
  // (As it was painted: once everything else due in that frame is done.)
  const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  // Every frame of a change: how far each thing goes in all, and in its longest step.
  const trip = async (act, ms = 750) => {
    const seen = Object.fromEntries(Object.entries(watched).map(([k, f]) => [k, [f()]]));
    const start = performance.now(), times = [start];
    act();
    while (performance.now() - start < ms) {
      await painted();
      times.push(performance.now());
      for (const [k, f] of Object.entries(watched)) seen[k].push(f());
    }
    const out = {};
    for (const [k, places] of Object.entries(seen)) {
      const there = places.filter(Boolean), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (there.length < 2 || !places[0] || !places.at(-1)) continue;
      // (On a slow computer a frame can take 80 ms, and a glide goes far in it: a step counts for
      // what it would have been in 40.)
      const way = far(there[0], there.at(-1));
      const step = Math.max(...places.map((p, i) => p && places[i - 1] ? far(p, places[i - 1]) * Math.min(1, 40 / (times[i] - times[i - 1])) : 0));
      // (Moving at all: seen in between, and no one step most of the way.)
      out[k] = { way: Math.round(way), step: Math.round(step), glides: way < 3 || (step < way * 0.7 && there.filter(p => far(p, there[0]) > 1 && far(p, there.at(-1)) > 1).length >= 2) };
    }
    await wait(200);
    return out;
  };
  const glides = (seen, ...moved) => Object.values(seen).every(t => t.glides) && moved.every(k => seen[k]?.way >= 10);
  const out = {};
  const made = await trip(() => gBrowser.addTabSplitView([a, b], { insertBefore: a }));
  out.made = glides(made, "iconB", "iconC", "after") || made;
  const added = await trip(() => S.addToSplit(a.splitview, c));
  out.added = glides(added, "iconC", "after") || added;
  const sv = a.splitview;
  // (The page closed is gone; the icon after its own takes its place.)
  const wasB = at(iconOf(b)), wasC = at(iconOf(c));
  const closed = await trip(() => gBrowser.removeTab(b, { animate: true }), 600);
  out.closed = (glides(closed, "iconC", "name") && !b.isConnected && sv.tabs.length === 2 && Math.abs(at(iconOf(c))[0] - wasB[0]) < 1.5) || { ...closed, still: b.isConnected, wasB, wasC, now: at(iconOf(c)) };
  // A new tab, opened into it: seen nowhere but in its row.
  const rowAt = at(sv)[1], places = [];
  let fresh = null;
  const start = performance.now();
  S.addPane(sv);
  fresh = gBrowser.selectedTab;
  while (performance.now() - start < 500) {
    await painted();
    places.push(at(iconOf(fresh)));
  }
  out.fresh = fresh.splitview === sv && places.every(p => p && Math.abs(p[1] - rowAt) < 12) && Math.max(...places.map(p => p[0])) - Math.min(...places.map(p => p[0])) < 12 || { rowAt, places: places.slice(0, 6) };
  gBrowser.removeTab(fresh);
  gBrowser.selectedTab = a;
  await wait(700);
  const separated = await trip(() => sv.unsplitTabs());
  out.separated = glides(separated, "iconC", "after") && !a.splitview || separated;
  for (const tab of [before, a, c, after]) gBrowser.removeTab(tab);
  await wait(500);
  return out;
};
const out = { sidebar: await run(true), top: await run(false) };
return { ok: Object.values(out).every(seen => Object.values(seen).every(v => v === true)), ...out };
