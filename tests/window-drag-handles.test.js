// Astrelle's own buttons in the bars aren't handles for moving the window, as Firefox's tabs and
// buttons aren't: the toolbar in the sidebar is one, laid out taller than it shows, over the
// pinned tabs, so on Wayland dragging a pinned split's tile dragged the whole window instead.
// (Firefox doesn't tell a page whether something is one: the rule that says so is looked for.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "w2", name: "Two" }]));
await wait(800);
const [m, l] = ["about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
await wait(600);
gBrowser.addTabSplitView([m, l]);
await wait(500);
gBrowser.pinTab(m);
await wait(1200);
const noDrag = el => !!el && InspectorUtils.getMatchingCSSRules(el).some(rule => /-moz-window-dragging:\s*no-drag/.test(rule.style?.cssText ?? ""));
const checks = {
  tile: noDrag(document.querySelector(".aether-pinned-split")),
  workspaceButton: noDrag(document.querySelector(".aether-ws:not(.aether-ws-add)")),
  newWorkspace: noDrag(document.querySelector(".aether-ws-add")),
};
gBrowser.unpinTab(m);
Services.prefs.clearUserPref("aether.workspaces");
await wait(500);
return { ok: Object.values(checks).every(Boolean), checks };
