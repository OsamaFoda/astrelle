// timeout: 90
// A split view in the list is one row (scripts/split-view.mjs): its pages' icons, then the name of
// the page you're on in it (or were last on) and a ✕. As tall as a tab, its glass where a tab's
// would be, lit while you're on it. A click anywhere on it, an icon too, goes to the page you were
// last on in it; going to its other page there, the name follows. Its tab menu is that page's. The
// tab highlight travels to it, the row unlit till it's there. A middle click closes it, all its
// pages, the row going as a closing tab does, and so does its ✕, shown as the mouse comes over it.
// On top it's one tab's shape, and its pages all hidden (in another workspace), there's no row. A
// long name doesn't make it, or the tab list, wider than the sidebar.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
const r = el => el.getBoundingClientRect();
const near = (x, y) => Math.abs(x - y) <= 1.5;
const mid = el => {
  const b = r(el);
  return [b.left + b.width / 2, b.top + b.height / 2];
};
const press = (el, button = 0) => {
  const [x, y] = mid(el);
  synthesizeMouseEvent("mousedown", x, y, { button }, {});
  synthesizeMouseEvent("mouseup", x, y, { button }, {});
};
// A row's glass: its box, set in from its edges.
const glassOf = sv => {
  const box = r(sv), style = getComputedStyle(sv, "::before");
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map(side => parseFloat(style[side]));
  return { left: box.left + left, top: box.top + top, width: box.width - left - right, height: box.height - top - bottom, bottom: box.bottom - bottom };
};
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const plain = add("Plain"), a = add("Alpha"), b = add("Beta"), other = add("Other");
gBrowser.addTabSplitView([a, b]);
await wait(600);
gBrowser.selectedTab = b;
await wait(400);
gBrowser.selectedTab = plain;
await wait(1000);
const sv = a.splitview;
const name = () => sv.querySelector(".aether-split-name")?.textContent;
const out = {};

// One row, as tall as a tab, its glass a tab's, its icons side by side.
const glass = glassOf(sv), tabGlass = r(plain.querySelector(".tab-background"));
const [iconA, iconB] = [a, b].map(t => r(t.querySelector(".tab-icon-stack")));
out.oneRow = sv.hasAttribute("aether-one") && near(r(sv).height, r(plain).height) && near(glass.left, tabGlass.left)
  && near(glass.width, tabGlass.width) && near(glass.height, tabGlass.height) && near(iconA.top, iconB.top) && iconA.right < iconB.left;
out.namesLastOn = name() === "Beta";

// A click on Alpha's icon: to the split view, on Beta (the page last on there). Lit.
press(a.querySelector(".tab-icon-stack"));
await wait(800);
out.clickGoesToLastOn = gBrowser.selectedTab === b;
out.lit = sv.hasAttribute("hasactivetab") && getComputedStyle(sv, "::before").backgroundImage !== "none";
// Going to Alpha there (as a click in its page): the name follows.
gBrowser.selectedTab = a;
await wait(400);
out.nameFollows = name() === "Alpha";
// From elsewhere, a click on its name: back on Alpha.
gBrowser.selectedTab = plain;
await wait(800);
press(sv.querySelector(".aether-split-name"));
await wait(400);
out.backToAlpha = gBrowser.selectedTab === a;

// The tab highlight's trip: on its way the row is unlit, the glass travelling there the size of the
// row's; then the row is lit, and the glass on the way gone.
gBrowser.selectedTab = plain;
await wait(900);
gBrowser.selectedTab = a;
for (let i = 0; i < 4; i++) await frame();
const lens = gBrowser.tabContainer.querySelector(":scope > .aether-lens");
const onTheWay = !!lens && sv.hasAttribute("aether-lens-across") && near(parseFloat(lens.style.width), glass.width) && near(parseFloat(lens.style.height), glass.height);
await wait(900);
out.highlightTrip = onTheWay && !sv.hasAttribute("aether-lens-across") && !gBrowser.tabContainer.querySelector(":scope > .aether-lens");

// Its tab menu, opened on its name: Alpha's.
gBrowser.selectedTab = plain;
await wait(500);
const menu = document.getElementById("tabContextMenu");
const shown = new Promise(res => menu.addEventListener("popupshown", res, { once: true }));
const [mx, my] = mid(sv.querySelector(".aether-split-name"));
synthesizeMouseEvent("contextmenu", mx, my, { button: 2 }, {});
await Promise.race([shown, wait(2000)]);
out.menuIsItsPage = TabContextMenu.contextTab === a;
menu.hidePopup();
await wait(300);

// On top: one tab's shape, its glass where a tab's is, its name shown.
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1500);
const topGlass = glassOf(sv), topTabGlass = r(other.querySelector(".tab-background"));
out.onTop = sv.hasAttribute("aether-one") && near(topGlass.top, topTabGlass.top) && near(topGlass.bottom, topTabGlass.bottom)
  && r(sv.querySelector(".aether-split-name")).width > 20 && near(r(a.querySelector(".tab-icon-stack")).top, r(b.querySelector(".tab-icon-stack")).top);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);

// Its pages all hidden: no row. Shown again: the row.
gBrowser.hideTab(a);
gBrowser.hideTab(b);
await wait(300);
const hiddenRow = !sv.checkVisibility();
gBrowser.showTab(a);
gBrowser.showTab(b);
await wait(300);
out.hiddenNoRow = hiddenRow && sv.checkVisibility();

// A middle click on it: it goes as one row, the tab under it gliding up into its place, frame by
// frame (no jump as it's taken away); then both its pages are closed.
const below = add("Below");
await wait(600);
const rowHeight = r(sv).height, belowTop = r(below).top;
const isBelow = near(belowTop, r(sv).bottom);
press(sv.querySelector(".aether-split-name"), 1);
const tops = [];
const began = performance.now();
while (performance.now() - began < 700) {
  await frame();
  tops.push(r(below).top);
}
const steps = tops.map((top, i) => Math.abs(top - (i ? tops[i - 1] : belowTop)));
out.middleCloses = !a.isConnected && !b.isConnected && plain.isConnected && other.isConnected;
// (As tab-close-glides: no one step most of the way, and seen in between at least twice.)
out.closesGliding = isBelow && Math.max(...steps) < rowHeight * 0.7 && tops.filter(t => t < belowTop - 1 && t > belowTop - rowHeight + 1).length >= 2
  && near(r(below).top, belowTop - rowHeight);

// Another: its ✕ shows as the mouse comes over the row, and closes it.
const c = add("Gamma"), d = add("Delta");
gBrowser.addTabSplitView([c, d]);
await wait(800);
const sv2 = c.splitview;
const [hx, hy] = mid(sv2.querySelector(".aether-split-name"));
synthesizeMouseEvent("mousemove", hx, hy, {}, {});
await wait(500);
const x = sv2.querySelector(".aether-split-close");
out.closeShowsOnHover = getComputedStyle(x).opacity === "1";
press(x);
await wait(1000);
out.closeCloses = !c.isConnected && !d.isConnected;

// A long name (a video's, an article's): the row still a tab's width, and the tab list no wider
// than the sidebar (it took the whole list past the sidebar's edge with it, cut off there).
const long = "A very long page title, as a video's or an article's has, going on and on past the sidebar's edge - Some Site";
const e = gBrowser.addTrustedTab(`data:text/html,<title>${encodeURIComponent(long)}</title>x`), f = add("Short");
gBrowser.addTabSplitView([e, f]);
await wait(800);
out.longName = near(r(e.splitview).width, r(plain).width) && r(gBrowser.tabContainer).width <= r(document.getElementById("sidebar-container")).width + 1;
return { ok: Object.values(out).every(Boolean), ...out };
