// timeout: 150
// Workspaces, at random: 70 steps (making and deleting workspaces, switching, moving tabs to
// others, opening, closing, pinning and selecting tabs, making, separating and pinning split views),
// the same steps every run (a fixed seed), checking after each that every tab is in a workspace
// that exists, exactly the current workspace's tabs show (pinned ones everywhere), the tab you're
// on shows, a split view's tabs stay together, the switcher's buttons match, and nothing logs an
// error.
const wait = ms => new Promise(r => setTimeout(r, ms));
let seed = 11;
const rand = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pick = a => a.length ? a[rand(a.length)] : null;
const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
const errors = [];
// (Not Firefox's backup service, which finds no Documents folder on a machine without one: CI's.)
const listener = { observe(msg) { try { const e = msg.QueryInterface?.(Ci.nsIScriptError); const src = e?.sourceName || ""; if (e && !(e.flags & Ci.nsIScriptError.warningFlag) && /^(chrome|resource|moz-src):/.test(src) && !/\/BackupService\.sys\.mjs$/.test(src)) errors.push(src.replace(/.*\//, "") + ":" + e.lineNumber + " " + String(e.errorMessage).slice(0, 120)); } catch {} } };
Services.console.registerListener(listener);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
const ws = window.aetherWorkspaces;
const LIST = "aether.workspaces";
const list = () => JSON.parse(Services.prefs.getStringPref(LIST, "[]"));
Services.prefs.setStringPref(LIST, JSON.stringify([{ id: "home", name: "Main" }, { id: "a", name: "A" }]));
await wait(800);
const pages = ["about:robots", "about:mozilla", "about:license", "about:logo", "about:buildconfig"];
for (let i = 0; i < 6; i++) gBrowser.addTrustedTab(pages[i % 5]);
await wait(1000);
let made = 0;
const ops = {
  addWorkspace: () => { const id = "w" + (++made); Services.prefs.setStringPref(LIST, JSON.stringify([...list(), { id, name: "W" + made }])); },
  deleteWorkspace: () => { const l = list(); if (l.length > 1) ws.deleteWorkspace(pick(l).id); },
  switchTo: () => ws.switchTo(pick(list()).id),
  switchBy: () => ws.switchBy(rand(2) ? 1 : -1),
  moveTab: () => { const t = pick(gBrowser.visibleTabs.filter(t => !t.pinned)); if (t) ws.moveTabs([t], pick(list()).id); },
  moveBy: () => ws.moveBy(rand(2) ? 1 : -1),
  openTab: () => BrowserCommands.openTab(),
  addTab: () => { gBrowser.selectedTab = gBrowser.addTrustedTab(pick(pages)); },
  closeTab: () => { const t = pick(gBrowser.visibleTabs.filter(t => !t.pinned)); if (t && gBrowser.visibleTabs.length > 1) gBrowser.removeTab(t); },
  pin: () => { const t = pick(gBrowser.visibleTabs.filter(t => !t.pinned)); if (t && gBrowser.visibleTabs.filter(t => !t.pinned).length > 1) gBrowser.pinTab(t); },
  unpin: () => { const t = pick(gBrowser.tabs.filter(t => t.pinned)); if (t) gBrowser.unpinTab(t); },
  select: () => { const t = pick(gBrowser.visibleTabs); if (t) gBrowser.selectedTab = t; },
  split: () => { const free = gBrowser.visibleTabs.filter(t => !t.pinned && !t.splitview); if (free.length >= 3) { const a = free.splice(rand(free.length), 1)[0], b = free.splice(rand(free.length), 1)[0]; gBrowser.selectedTab = a; gBrowser.addTabSplitView(rand(2) ? [a, b] : [a, b, free[rand(free.length)]], { insertBefore: a }); } },
  separate: () => { const t = pick(gBrowser.visibleTabs.filter(t => t.splitview && !t.pinned)); t?.splitview?.unsplitTabs("menu_separate"); },
  pinSplit: () => { const t = pick(gBrowser.visibleTabs.filter(t => t.splitview && !SessionStore.getCustomTabValue(t, "aether-split-pinned"))); if (t) gBrowser.pinTab(t); },
};
const names = Object.keys(ops);
const problems = [];
const trace = [];
const check = step => {
  const known = new Set(list().map(w => w.id));
  const active = ws.active();
  if (!known.has(active)) problems.push(`${step}: active ${active} unknown`);
  for (const t of gBrowser.tabs) {
    if (t.closing) continue;
    const everywhere = t.pinned || !!SessionStore.getCustomTabValue(t, "aether-split-pinned");
    if (everywhere) { if (t.hidden) problems.push(`${step}: pinned tab hidden`); continue; }
    const w = ws.workspaceOf(t);
    if (!known.has(w)) problems.push(`${step}: tab in unknown workspace ${w}`);
    if (w === active && t.hidden) problems.push(`${step}: tab of the active workspace hidden`);
    if (w !== active && !t.hidden && !t.selected) problems.push(`${step}: tab of ${w} shown in ${active}`);
  }
  if (gBrowser.selectedTab.hidden) problems.push(`${step}: selected tab hidden`);
  for (const sv of new Set(gBrowser.tabs.map(t => t.splitview).filter(Boolean))) {
    const tabs = sv.tabs;
    const pinned = tabs.map(t => !!SessionStore.getCustomTabValue(t, "aether-split-pinned"));
    if (new Set(pinned).size > 1) problems.push(`${step}: a split half pinned`);
    if (!pinned[0] && new Set(tabs.map(t => ws.workspaceOf(t))).size > 1) problems.push(`${step}: a split across workspaces`);
    if (new Set(tabs.map(t => t.hidden)).size > 1) problems.push(`${step}: a split half hidden`);
  }
  const buttons = [...document.querySelectorAll(".aether-ws:not(.aether-ws-add)")];
  const expect = list().length < 2 ? 0 : list().length;
  if (buttons.length !== expect) problems.push(`${step}: ${buttons.length} buttons for ${list().length} workspaces`);
  if (expect && buttons.filter(b => b.hasAttribute("active")).map(b => b.dataset.ws).join() !== active) problems.push(`${step}: wrong button marked`);
};
for (let i = 0; i < 70; i++) {
  const op = pick(names);
  trace.push(op);
  try { await ops[op](); } catch (e) { problems.push(`${i} ${op} threw: ${e}`); }
  await wait(250 + rand(250));
  check(`${i} ${op}`);
  if (problems.length > 8) break;
}
Services.console.unregisterListener(listener);
Services.prefs.clearUserPref(LIST);
return { ok: !problems.length && !errors.length, problems: problems.slice(0, 10), errors: [...new Set(errors)].slice(0, 10), trace: trace.join(" ") };
