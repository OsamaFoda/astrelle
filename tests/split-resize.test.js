// timeout: 60
// Between the panes of a layout, the gaps are dividers: dragging one resizes the panes either side
// of it, the sizes are kept with the split view, and another layout starts even again.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const t = ["about:robots", "about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
gBrowser.addTabSplitView(t);
gBrowser.selectedTab = t[0];
await wait(800);
window.aetherSplitView.choose("main-side");
await wait(1200);
const width = tab => document.getElementById(tab.linkedPanel).getBoundingClientRect().width;
const height = tab => document.getElementById(tab.linkedPanel).getBoundingClientRect().height;
const out = {};
const cols = document.querySelectorAll('.aether-split-gutter[data-axis="col"]');
const rows = document.querySelectorAll('.aether-split-gutter[data-axis="row"]');
out.dividers = cols.length === 2 && rows.length === 1;
const w0 = width(t[0]);
const drag = (el, dx, dy) => {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  synthesizeMouseEvent("mousedown", x, y, { button: 0 }, {});
  synthesizeMouseEvent("mousemove", x + dx / 2, y + dy / 2, { buttons: 1 }, {});
  synthesizeMouseEvent("mousemove", x + dx, y + dy, { buttons: 1 }, {});
  synthesizeMouseEvent("mouseup", x + dx, y + dy, { button: 0 }, {});
};
drag(cols[0], 120, 0);
await wait(800);
out.wider = Math.abs(width(t[0]) - (w0 + 120)) < 3;
const h1 = height(t[1]);
drag(document.querySelector('.aether-split-gutter[data-axis="row"]'), 0, -100);
await wait(800);
out.shorter = Math.abs(height(t[1]) - (h1 - 100)) < 3;
// Kept: away and back, the same.
gBrowser.selectedTab = gBrowser.tabs[0];
await wait(500);
gBrowser.selectedTab = t[0];
await wait(800);
out.kept = Math.abs(width(t[0]) - (w0 + 120)) < 3;
// Not smaller than a sixth of the room the two share.
drag(document.querySelector('.aether-split-gutter[data-axis="col"]'), 2000, 0);
await wait(800);
out.limited = width(t[1]) > 100;
// Compact mode (the page's area wider, the sidebar away): the dividers follow the gaps.
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(1500);
const g = document.querySelector('.aether-split-gutter[data-axis="col"]').getBoundingClientRect();
const left = document.getElementById(t[0].linkedPanel).getBoundingClientRect(), right = document.getElementById(t[1].linkedPanel).getBoundingClientRect();
out.followsGap = g.left >= left.right - 2 && g.right <= right.left + 2;
Services.prefs.clearUserPref("aether.compactMode");
await wait(1500);
// By keyboard: a divider focused, an arrow moves it.
const w2 = width(t[0]);
const div = document.querySelector('.aether-split-gutter[data-axis="col"]');
div.focus();
div.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
await wait(600);
out.keyboard = width(t[0]) < w2 - 10;
// Another layout: even again.
window.aetherSplitView.choose("three");
await wait(1200);
out.evenAgain = Math.abs(width(t[0]) - width(t[1])) < 3 && Math.abs(width(t[1]) - width(t[2])) < 3;
return { ok: Object.values(out).every(Boolean), ...out };
