// timeout: 60
// The line between two panes goes with the mouse as it's dragged, in its gap all the way, as do the
// others its panes end at (it stayed where it was till it was let go of); let go of, it's the same one,
// lit as long as the mouse is on it (made anew, it blinked), and the keys are still the page's. Right
// to left too. It stays with the mouse if the panes are arranged again meanwhile, and where it was if
// it's let go of where the window isn't told.
const wait = ms => new Promise(r => setTimeout(r, ms));
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const S = window.aetherSplitView, out = {};
let down = false;
const mouse = (type, x, y) => {
  if (type !== "mousemove") down = type === "mousedown";
  synthesizeMouseEvent(type, x, y, { button: 0, buttons: down ? 1 : 0, clickCount: type === "mousemove" ? 0 : 1 }, { isDOMEventSynthesized: false });
};
const settle = async () => {
  await wait(200);
  await Promise.race([S.stage.over(), wait(3000)]);
  await wait(200);
};
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(600);
const all = ["A", "B", "C", "D"].map(name => gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(`<title>${name}</title>${"<p>words of a page</p>".repeat(90)}`)));
for (const tab of [...all].reverse()) {
  gBrowser.selectedTab = tab;
  await wait(120);
}
const lines = () => [...document.querySelectorAll(".aether-split-gutter")];
const drag = async (name, tabs, layout) => {
  const sv = gBrowser.addTabSplitView(tabs, { insertBefore: tabs[0] });
  gBrowser.selectedTab = tabs[0];
  await settle();
  S.choose(layout);
  await settle();
  // How far each line is from the middle of a gap between two panes beside it.
  const astray = () => Math.max(...lines().map(line => {
    const r = line.getBoundingClientRect(), col = line.dataset.axis === "col";
    const [lo, hi, from, to] = col ? ["left", "right", "top", "bottom"] : ["top", "bottom", "left", "right"];
    const beside = tabs.map(t => document.getElementById(t.linkedPanel).getBoundingClientRect()).filter(p => p[to] > r[from] + 1 && p[from] < r[to] - 1);
    const gaps = beside.flatMap(p => beside.filter(q => Math.abs(q[lo] - p[hi] - 8) < 1.5).map(q => (p[hi] + q[lo]) / 2));
    return Math.min(999, ...gaps.map(middle => Math.abs(middle - (r[lo] + r[hi]) / 2)));
  }));
  const seen = { atRest: astray() < 1, withTheMouse: true, inTheGap: true, same: true, lit: true, taken: true, keysArePages: true };
  tabs[0].linkedBrowser.focus();
  for (let i = 0; i < lines().length; i++) {
    const line = lines()[i], r = line.getBoundingClientRect(), col = line.dataset.axis === "col";
    // (Taken 2 px off its middle: it doesn't jump there.)
    const x = r.left + r.width / 2 + (col ? 2 : 0), y = r.top + r.height / 2 + (col ? 0 : 2), way = i % 2 ? -1 : 1;
    const at = by => (col ? [x + by * way, y] : [x, y + by * way]);
    const gone = () => { const now = lines()[i].getBoundingClientRect(); return (col ? now.left - r.left : now.top - r.top) * way; };
    mouse("mousemove", ...at(0));
    mouse("mousedown", ...at(0));
    for (const by of [1, 15, 40, 71]) {
      mouse("mousemove", ...at(by));
      await painted();
      await painted();
      seen.withTheMouse &&= Math.abs(gone() - by) < 1.5;
      seen.inTheGap &&= astray() < 1;
    }
    mouse("mouseup", ...at(71));
    for (let n = 0; n < 5; n++) {
      await painted();
      seen.lit &&= getComputedStyle(lines()[i], "::after").opacity > 0.75;
    }
    seen.same &&= lines()[i] === line && !line.hasAttribute("dragging");
    seen.taken &&= Math.abs(gone() - 71) < 1.5 && astray() < 1;
    seen.keysArePages &&= Services.focus.focusedElement === tabs[0].linkedBrowser;
  }
  out[name] = Object.values(seen).every(Boolean) || seen;
  sv.unsplitTabs("menu_separate");
  await settle();
};
const [a, b, c, d] = all;
{
  const sv = gBrowser.addTabSplitView([a, b, c], { insertBefore: a });
  gBrowser.selectedTab = a;
  await settle();
  // Taken as soon as a pane is closed, and held as its tab goes for good (0.3 s later).
  gBrowser.removeTab(c, { animate: true });
  for (let i = 0; i < 3; i++) await painted();
  const [line] = lines(), r = line.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const gone = () => { const now = line.getBoundingClientRect(); return now.left + now.width / 2 - x; };
  const page = () => document.getElementById(a.linkedPanel).getBoundingClientRect().right + 4 - x;
  mouse("mousemove", x, y);
  mouse("mousedown", x, y);
  for (const by of [30, 80, 120]) { mouse("mousemove", x + by, y); await painted(); await painted(); }
  let off = 0;
  for (const until = performance.now() + 600; performance.now() < until; await painted()) off = Math.max(off, Math.abs(gone() - 120), Math.abs(page() - 120));
  // Let go of out of sight: the mouse is back with no button down, and then there's a click.
  down = false;
  for (const by of [140, 190]) { mouse("mousemove", x + by, y); await painted(); await painted(); }
  const left = !line.hasAttribute("dragging") && Math.abs(gone() - 120) < 1.5;
  mouse("mousemove", x + 120, y);
  mouse("mousedown", x + 120, y);
  mouse("mouseup", x + 120, y);
  await settle();
  out.held = c.isConnected ? "the closed tab never went" : off < 1.5 || off;
  out.letGo = left && Math.abs(gone() - 120) < 1.5 && Math.abs(page() - 120) < 1.5;
  sv.unsplitTabs("menu_separate");
  await settle();
  all[2] = gBrowser.addTrustedTab("about:blank");
}
await drag("side", [a, b], "side");
await drag("grid", [a, b, all[2], d], "grid");
Services.prefs.setIntPref("intl.uidirection", 1);
document.documentElement.setAttribute("dir", "rtl");
await wait(500);
await drag("rtl", [a, b, all[2]], "main-side");
document.documentElement.removeAttribute("dir");
Services.prefs.clearUserPref("intl.uidirection");
return { ok: ["held", "letGo", "side", "grid", "rtl"].every(name => out[name] === true), ...out };
