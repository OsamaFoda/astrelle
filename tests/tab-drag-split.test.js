// timeout: 60
// Dropping a tab onto a split view's row adds it as one more pane; a tab of a split view dropped
// elsewhere leaves it, the others staying together. (The drop itself, as the tab strip gets it:
// a real drag needs the desktop's drag and drop.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const out = {};
const TYPE = "application/x-moz-tabbrowser-tab";
const [a, b, lone] = ["about:robots", "about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
const other = gBrowser.addTrustedTab("about:logo");
const sv = gBrowser.addTabSplitView([a, b]);
gBrowser.selectedTab = lone;
await wait(800);
const drop = (tab, onto, yFraction) => {
  const box = onto.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height * yFraction;
  const target = document.elementFromPoint(x, y);
  const dt = new DataTransfer();
  dt.mozSetDataAt(TYPE, tab, 0);
  for (const type of ["dragover", "drop"]) {
    target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
  }
};
// Onto the middle of the split view's row: a third pane.
drop(lone, sv, 0.5);
await wait(800);
out.joined = lone.splitview === sv && sv.tabs.length === 3;
// Out again: dropped on another tab, it leaves; the other two stay a split view.
drop(lone, other, 0.5);
await wait(800);

out.left = !lone.splitview && a.splitview && a.splitview === b.splitview && a.splitview.tabs.length === 2;
// Onto a pinned split view's tile: one more pane of it.
const p1 = gBrowser.addTrustedTab("about:mozilla"), p2 = gBrowser.addTrustedTab("about:robots"), extra = gBrowser.addTrustedTab("about:license");
const pinnedSplit = gBrowser.addTabSplitView([p1, p2]);
gBrowser.selectedTab = p1;
await wait(600);
gBrowser.pinTab(p1);
await wait(900);
gBrowser.selectedTab = extra;
await wait(400);
drop(extra, document.querySelector(".aether-pinned-split"), 0.5);
await wait(900);
out.ontoTile = extra.splitview === pinnedSplit && pinnedSplit.tabs.length === 3 && window.aetherSplitView.isPinnedSplit(extra);
// A whole split view (Shift-drag) let go of over the pinned tabs: pinned.
const lone2 = gBrowser.addTrustedTab("about:logo");
gBrowser.pinTab(lone2);
const w1 = gBrowser.addTrustedTab("about:buildconfig"), w2 = gBrowser.addTrustedTab("about:blank");
const whole = gBrowser.addTabSplitView([w1, w2]);
await wait(800);
{
  const box = document.getElementById("pinned-tabs-container").getBoundingClientRect();
  const x = box.left + 10, y = box.top + box.height / 2;
  const dt = new DataTransfer();
  dt.mozSetDataAt(TYPE, whole, 0);
  const target = document.elementFromPoint(x, y);
  target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
}
await wait(900);
out.wholePinned = whole.hasAttribute("aether-pinned");
return { ok: Object.values(out).every(Boolean), ...out };
