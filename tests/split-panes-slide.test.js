// timeout: 60
// Making a split view (scripts/split-view.mjs, scripts/pane-stage.mjs), the new page comes in from the
// edge of the page area it's at, pushing yours from the whole page into its side: their edges go as
// one, the gap between them never closing. What moves is pictures of them, cut off at those edges: the
// pages themselves are in their new places already, unseen. Undoing it, the page leaving sinks away
// where it is, getting smaller and fading, as the other takes its room over it; then it's put away as a
// page you've left is. (It went at once, an empty space where it was.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const mine = gBrowser.addTrustedTab("data:text/html,<title>Mine</title>mine");
gBrowser.selectedTab = mine;
await wait(1000);
const { stage } = window.aetherSplitView, area = () => gBrowser.tabpanels.getBoundingClientRect();
const panelOf = tab => document.getElementById(tab.linkedPanel);
// A pane's edges as they're seen: its picture's, between the two clips that cut it off.
const edges = tab => {
  const clip = side => document.querySelector(`#aether-stage [aether-frame-of="${tab.linkedPanel}"] > .body.left${side === "right" ? " > .right" : ""}`)?.getBoundingClientRect();
  return clip("left") && { left: clip("left").left - area().left, right: clip("right").right - area().left };
};
// Everything seen of the two, frame by frame, till it's over.
const watch = async (left, right) => {
  const seen = [];
  for (let i = 0; i < 200 && (stage.busy || i < 30); i++) {
    await frame();
    const l = edges(left), r = edges(right);
    if (l && r) seen.push({ l, r, unseen: [left, right].every(t => getComputedStyle(panelOf(t)).opacity === "0"), of: [left, right].map(t => Math.round(panelOf(t).getBoundingClientRect().width)) });
  }
  return seen;
};
// (Yours gives way a little, a few hundredths smaller: the gap is wider meanwhile.)
const asOne = seen => seen.length > 5 && seen.every(({ l, r }) => r.left - l.right > 7 && r.left - l.right < 40) && Math.abs(seen.at(-1).r.left - seen.at(-1).l.right - 8) < 1;
const onward = (values, way) => values.every((v, i) => !i || (v - values[i - 1]) * way > -0.5) && Math.abs(values.at(-1) - values[0]) > 200;
const clean = () => !document.getElementById("aether-stage") && !gBrowser.tabpanels.hasAttribute("aether-stage") && !document.querySelector("#tabbrowser-tabpanels > :is(.aether-held, .aether-gone, .aether-unseen)");

BrowserCommands.addTabSplitView();
const other = gBrowser.selectedTab.splitview?.tabs.find(t => t !== mine);
if (!other) return { ok: false, split: false };
let seen = await watch(mine, other);
const W = area().width, half = Math.round((W - 8) / 2);
const out = { frames: seen.length };
// From past the page area's right edge, yours the whole of it as they set off.
out.comesIn = seen.length > 0 && seen[0].r.left > W * 0.8 && Math.abs(seen.at(-1).r.left - half - 8) < 3;
out.pushesYours = asOne(seen) && onward(seen.map(s => s.r.left), -1);
out.pagesInPlace = seen.slice(4).every(s => s.unseen && s.of.every(w => Math.abs(w - half) <= 1));
out.clean = clean() && [mine, other].every(t => getComputedStyle(panelOf(t)).opacity === "1" && Math.abs(panelOf(t).getBoundingClientRect().width - half) <= 1);
await wait(600);
// Undone, on the new page: yours leaves (it's the left one).
BrowserCommands.separateTabSplitView();
seen = await watch(mine, other);
out.framesBack = seen.length;
out.sinks = seen.length > 5 && seen.every((s, i) => !i || s.l.right - s.l.left <= seen[i - 1].l.right - seen[i - 1].l.left + 0.5) && Math.abs((seen.at(-1).l.right - seen.at(-1).l.left) / half - 0.8) < 0.02;
out.takesItsRoom = onward(seen.map(s => s.r.left), -1) && seen.at(-1).r.left < 20;
out.whole = Math.round(panelOf(other).getBoundingClientRect().width - W);
await wait(600);
out.putAway = clean() && !panelOf(mine).style.position && !mine.linkedBrowser.docShellIsActive && getComputedStyle(panelOf(other)).opacity === "1";
return { ok: out.comesIn && out.pushesYours && out.pagesInPlace && out.clean && out.sinks && out.takesItsRoom && Math.abs(out.whole) <= 1 && out.putAway, ...out };
