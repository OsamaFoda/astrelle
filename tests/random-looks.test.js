// timeout: 150
// The look and layout switched about at random: 70 steps (compact mode and how its bars come out,
// tabs in the sidebar or on top, Frosted Glass, colour themes, the floating search on and off,
// typing in the address bar (and just putting the cursor there) and leaving it, Esc, switching, opening and closing tabs), the same
// every run (a fixed seed), checking after each that the window is what its settings say (the
// search floats only while you type in it, and the page is dimmed only then; the address bar is in
// the sidebar exactly when it should be), and nothing logs an error.
const wait = ms => new Promise(r => setTimeout(r, ms));
let seed = 5;
const rand = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pick = a => a[rand(a.length)];
const errors = [];
// (Not Firefox's backup service, which finds no Documents folder on a machine without one: CI's.)
const listener = { observe(msg) { try { const e = msg.QueryInterface?.(Ci.nsIScriptError); const src = e?.sourceName || ""; if (e && !(e.flags & Ci.nsIScriptError.warningFlag) && /^(chrome|resource|moz-src):/.test(src) && !/\/BackupService\.sys\.mjs$/.test(src)) errors.push(src.replace(/.*\//, "") + ":" + e.lineNumber + " " + String(e.errorMessage).slice(0, 120)); } catch {} } };
Services.console.registerListener(listener);
const P = Services.prefs;
for (const u of ["about:robots", "about:mozilla", "about:license"]) gBrowser.addTrustedTab(u);
await wait(1200);
const root = document.documentElement, urlbar = document.getElementById("urlbar");
const ops = {
  compact: () => P.setBoolPref("aether.compactMode", !P.getBoolPref("aether.compactMode", false)),
  vertical: () => P.setBoolPref("sidebar.verticalTabs", !P.getBoolPref("sidebar.verticalTabs", true)),
  liquid: () => P.setBoolPref("aether.liquidGlass", !P.getBoolPref("aether.liquidGlass", false)),
  reveal: () => P.setStringPref("aether.compactReveal", rand(2) ? "over" : "push"),
  palette: () => P.setStringPref("aether.palette", pick(["nebula", "ocean", "aurora", "sunset", "rose", "graphite"])),
  float: () => P.setBoolPref("aether.urlbar.float", !P.getBoolPref("aether.urlbar.float", true)),
  focusUrlbar: () => gURLBar.focus(),
  type: () => { gURLBar.focus(); gURLBar.value += "a"; gURLBar.inputField.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "a" })); },
  blurUrlbar: () => gBrowser.selectedBrowser.focus(),
  escape: () => urlbar.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
  select: () => { gBrowser.selectedTab = pick(gBrowser.visibleTabs); },
  newTab: () => BrowserCommands.openTab(),
  closeTab: () => { if (gBrowser.visibleTabs.length > 2) gBrowser.removeTab(pick(gBrowser.visibleTabs)); },
};
const names = Object.keys(ops), problems = [], trace = [];
const check = step => {
  const vertical = P.getBoolPref("sidebar.verticalTabs", true);
  const focused = urlbar.hasAttribute("focused") || urlbar.contains(document.activeElement);
  const floating = urlbar.hasAttribute("aether-floating");
  const scrim = document.getElementById("aether-urlbar-scrim");
  if (floating && !focused) problems.push(`${step}: floating without focus`);
  if (floating && !P.getBoolPref("aether.urlbar.float", true)) problems.push(`${step}: floating while switched off`);
  if (scrim && !scrim.hidden && !floating) problems.push(`${step}: dimmed page without floating search`);
  if (root.hasAttribute("aether-compact") !== P.getBoolPref("aether.compactMode", false)) problems.push(`${step}: compact attribute out of step`);
  if (root.hasAttribute("aether-liquid") !== P.getBoolPref("aether.liquidGlass", false)) problems.push(`${step}: liquid attribute out of step`);
  if (root.hasAttribute("aether-vertical") !== vertical) problems.push(`${step}: vertical attribute out of step`);
  const inSidebar = root.hasAttribute("aether-urlbar-in-sidebar");
  if (inSidebar && !vertical) problems.push(`${step}: address bar in the sidebar with tabs on top`);
  if (!P.getBoolPref("aether.compactMode", false) && vertical && !inSidebar && !document.getElementById("sidebar-container").hidden) problems.push(`${step}: address bar not in the sidebar`);
  if (gBrowser.selectedTab.hidden) problems.push(`${step}: selected tab hidden`);
};
for (let i = 0; i < 70; i++) {
  const op = pick(names);
  trace.push(op);
  try { await ops[op](); } catch (e) { problems.push(`${i} ${op} threw: ${e}`); }
  await wait(450 + rand(300));
  check(`${i} ${op}`);
  if (problems.length > 8) break;
}
Services.console.unregisterListener(listener);
for (const p of ["aether.compactMode", "sidebar.verticalTabs", "aether.liquidGlass", "aether.compactReveal", "aether.palette", "aether.urlbar.float"]) P.clearUserPref(p);
return { ok: !problems.length && !errors.length, problems: problems.slice(0, 10), errors: [...new Set(errors)].slice(0, 10), steps: trace.length, trace: trace.join(" ") };
