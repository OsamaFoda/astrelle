// timeout: 60
// Split View's layouts: picked from the toolbar button's picker, the current tab is split that way
// (new tabs for the panes it needs), its pages laid out on the page area as picked, and in the
// sidebar it's one row, its pages' icons in their order (scripts/split-view.mjs); picking fewer panes
// lets the tabs you choose go; two side by side are on the same grid, with Astrelle's own divider
// between them. The layout is kept with the tabs.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
const out = {};
const r = el => el.getBoundingClientRect();
const panel = tab => document.getElementById(tab.linkedPanel);
const near = (x, y) => Math.abs(x - y) <= 2;
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
const first = gBrowser.selectedTab;
await wait(500);
// The picker: six layouts, and no "Separate" while not split.
S.pick(document.getElementById("aether-split-view"));
const picker = document.getElementById("aether-split-picker");
await new Promise(res => picker.state === "open" ? res() : picker.addEventListener("popupshown", res, { once: true }));
out.picker = picker.querySelectorAll(".aether-split-layout").length === 6 && picker.querySelector(".aether-split-separate").hidden;
picker.hidePopup();
await wait(300);
// One large, two beside it.
S.choose("main-side");
await wait(1200);
let sv = first.splitview;
const tp = document.getElementById("tabbrowser-tabpanels");
out.three = sv?.tabs.length === 3 && tp.getAttribute("aether-layout") === "main-side";
if (sv) {
  const [a, b, c] = sv.tabs.map(t => r(panel(t)));
  out.mainSide = a.height > b.height * 1.8 && near(a.top, b.top) && near(b.left, c.left) && c.top > b.bottom && a.right < b.left;
  // In the sidebar, one row: its pages' icons side by side, in their order, all on it.
  const row = r(sv);
  const icons = sv.tabs.map(t => r(t.querySelector(".tab-icon-stack")));
  out.sidebarRow = sv.hasAttribute("aether-one") && icons.every(i => near(i.top, icons[0].top) && i.top >= row.top && i.bottom <= row.bottom)
    && icons[0].right < icons[1].left && icons[1].right < icons[2].left;
  out.kept = SessionStore.getCustomTabValue(sv.tabs[0], "aether-split-layout") === "main-side";
}
// Four in a grid: one more tab.
gBrowser.selectedTab = first;
S.choose("grid");
await wait(1200);
sv = first.splitview;
if (sv) {
  const p = sv.tabs.map(t => r(panel(t)));
  out.grid = sv.tabs.length === 4 && near(p[0].top, p[1].top) && near(p[2].top, p[3].top) && near(p[0].left, p[2].left) && p[2].top > p[0].bottom;
}
// Back to two side by side: the two you choose let go (the last two, here), on the grid, side by
// side, Astrelle's divider between them.
gBrowser.selectedTab = first;
S.choose("side");
await wait(300);
for (const t of first.splitview.tabs.slice(2)) panel(t).querySelector(".aether-pane-take-out")?.click();
await wait(1200);
sv = first.splitview;
const sides = sv ? sv.tabs.map(t => panel(t).getBoundingClientRect()) : [];
out.side = sv?.tabs.length === 2 && tp.getAttribute("aether-layout") === "side" && near(sides[0].top, sides[1].top)
  && [...document.querySelectorAll(".aether-split-gutter")].some(el => el.checkVisibility());
// Separate.
gBrowser.selectedTab = first;
window.BrowserCommands.separateTabSplitView();
await wait(800);
out.separated = !first.splitview && !tp.hasAttribute("aether-layout");
// From the keyboard (its command), in compact mode with its button out of sight: it opens all the same.
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1200);
const { commandById } = ChromeUtils.importESModule("chrome://aether/content/scripts/commands.mjs");
commandById("split-layouts").run(window);
const keyPicker = document.getElementById("aether-split-picker");
await Promise.race([new Promise(res => keyPicker.state === "open" ? res() : keyPicker.addEventListener("popupshown", res, { once: true })), wait(2000)]);
out.fromKeyboard = keyPicker.state === "open";
// On the layout you have (none: the first), the arrows moving round the grid.
const layoutButtons = [...keyPicker.querySelectorAll(".aether-split-layout")];
out.focused = document.activeElement === layoutButtons[0];
document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
out.arrows = document.activeElement === layoutButtons[3];
keyPicker.hidePopup();
Services.prefs.clearUserPref("aether.compactMode");
await wait(500);
return { ok: Object.values(out).every(Boolean) && Object.keys(out).length === 11, ...out };
