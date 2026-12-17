// timeout: 150
// Split views, at random: 70 steps of whatever a person might do to them (layouts, adding,
// closing and swapping panes, reversing, resizing, pinning and unpinning, reordering tiles,
// separating, switching tabs, new tabs), the same steps every run (a fixed seed), checking after
// each that the right panes show, layouts match, tiles match the pinned split views, and nothing
// logs an error.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
let seed = 2027;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pickOf = arr => arr[rnd(arr.length)];
const urls = ["about:robots", "about:mozilla", "about:license", "about:logo", "about:buildconfig", "about:blank"];
for (let i = 0; i < 6; i++) gBrowser.addTrustedTab(pickOf(urls));
await wait(1000);
const errors = [];
const listener = { observe(m) { const t = m.message || String(m); if (/aether|split-view|tab-drag|astrelle/i.test(t) && !/CSS|Warning/.test(t)) errors.push(t.slice(0, 200)); } };
Services.console.registerListener(listener);
const problems = [];
const check = step => {
  const sel = gBrowser.selectedTab, sv = sel.splitview;
  const tp = document.getElementById("tabbrowser-tabpanels");
  const shown = [...tp.querySelectorAll(":scope > .split-view-panel-active")].map(p => gBrowser.getTabForBrowser(p.querySelector("browser")));
  const want = sv ? sv.tabs : [];
  if (shown.length !== want.length || !want.every(t => shown.includes(t))) problems.push(`${step}: panes shown ${shown.length} want ${want.length}`);
  const layout = sv && S.layoutOf(sv);
  const lay = tp.getAttribute("aether-layout");
  if ((layout && layout.id !== "side" ? layout.id : null) !== lay) problems.push(`${step}: layout attr ${lay} want ${layout?.id}`);
  for (const w of document.querySelectorAll("tab-split-view-wrapper")) {
    const letters = S.ordered(w).map(t => t.getAttribute("aether-pane")).join("");
    if (letters !== "abcd".slice(0, w.tabs.length)) problems.push(`${step}: panes ${letters} for ${w.tabs.length}`);
    const pinned = w.hasAttribute("aether-pinned");
    if (pinned !== w.tabs.every(t => S.isPinnedSplit(t))) problems.push(`${step}: pinned mark mismatch`);
  }
  const tiles = document.querySelectorAll(".aether-pinned-split").length;
  const pinnedSplits = document.querySelectorAll("tab-split-view-wrapper[aether-pinned]").length;
  if (tiles !== pinnedSplits) problems.push(`${step}: tiles ${tiles} pinned splits ${pinnedSplits}`);
  for (const t of gBrowser.tabs) {
    if (t.splitview && t.splitview !== sv && !t.selected && t.linkedBrowser?.docShellIsActive && !t.linkedBrowser.isRemoteBrowser === false) problems.push(`${step}: left split pane active`);
  }
  if (!sel.linkedBrowser.docShellIsActive) problems.push(`${step}: selected not active`);
};
const ops = {
  choose: () => S.choose(pickOf(["side", "stacked", "three", "main-side", "main-top", "grid"])),
  select: () => { gBrowser.selectedTab = pickOf(gBrowser.tabs.filter(t => !t.hidden)); },
  addPane: () => { const sv = gBrowser.selectedTab.splitview; if (sv) S.addPane(sv); },
  closePane: () => { const sv = gBrowser.selectedTab.splitview; if (sv) gBrowser.removeTab(pickOf(sv.tabs)); },
  swap: () => { const sv = gBrowser.selectedTab.splitview; if (sv && sv.tabs.length > 1) S.swap(sv.tabs[0], sv.tabs.at(-1)); },
  reverse: () => { const sv = gBrowser.selectedTab.splitview; if (sv) sv.reverseTabs("menu"); },
  pin: () => { const t = gBrowser.selectedTab; if (t.splitview) gBrowser.pinTab(t); },
  unpin: () => { const t = gBrowser.selectedTab; if (t.splitview && S.isPinnedSplit(t)) gBrowser.unpinTab(t); },
  separate: () => { const sv = gBrowser.selectedTab.splitview; if (sv) sv.unsplitTabs("menu_separate"); },
  newTab: () => { gBrowser.selectedTab = gBrowser.addTrustedTab(pickOf(urls)); },
  tile: () => { const tile = document.querySelector(".aether-pinned-split"); tile?.click(); },
  resize: () => { const g = pickOf([...document.querySelectorAll(".aether-split-gutter")].concat([null])); if (!g) return; const r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, d = rnd(200) - 100; synthesizeMouseEvent("mousedown", x, y, { button: 0 }, {}); synthesizeMouseEvent("mousemove", x + (g.dataset.axis === "col" ? d : 0), y + (g.dataset.axis === "row" ? d : 0), {}, {}); synthesizeMouseEvent("mouseup", x + (g.dataset.axis === "col" ? d : 0), y + (g.dataset.axis === "row" ? d : 0), { button: 0 }, {}); },
  reorderTile: () => { const ts = [...document.querySelectorAll(".aether-pinned-split")]; if (ts.length < 2) return; const a = ts[0].getBoundingClientRect(), b = ts.at(-1).getBoundingClientRect(); synthesizeMouseEvent("mousedown", b.left + 5, b.top + 5, { button: 0 }, {}); synthesizeMouseEvent("mousemove", a.left + 20, a.top + 5, {}, {}); synthesizeMouseEvent("mousemove", a.left + 5, a.top + 5, {}, {}); synthesizeMouseEvent("mouseup", a.left + 5, a.top + 5, { button: 0 }, {}); },
};
const names = Object.keys(ops);
const trace = [];
for (let i = 0; i < 70; i++) {
  const op = pickOf(names);
  trace.push(op);
  try { ops[op](); } catch (e) { problems.push(`${i}:${op} threw ${e}`); }
  await wait(450);
  // (A switch still dissolving, scripts/tab-open.mjs: the pages it left show till it's done.)
  if (document.querySelector("#tabbrowser-tabpanels > .aether-going")) {
    await Promise.race([new Promise(r => window.addEventListener("AstrelleDissolved", r, { once: true })), wait(1500)]);
    await wait(100);
  }
  check(`${i}:${op}`);
  if (problems.length > 6) break;
}
Services.console.unregisterListener(listener);
return { ok: !problems.length && !errors.length, problems: problems.slice(0, 8), errors: [...new Set(errors)].slice(0, 5), trace: trace.join(" ") };
