// timeout: 60
// The stage a split view's pages change places on (scripts/pane-stage.mjs), and what's round it: the
// ring of the theme's colour goes to the pane you go to, while they're moving too; what lies over a
// page (Firefox's strip with its address) fades out and in with it; the panes' shadows are under
// all of them, one for each, none on the page beside it; its pictures are handed to it whole, for
// glass over them to blur; many changes at once leave nothing behind; and with less motion asked
// for, the pages just are where they go.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title><body style="background:%23eef">${name}`);
const a = add("A"), b = add("B"), c = add("C");
gBrowser.selectedTab = a;
await wait(800);
const sv = gBrowser.addTabSplitView([a, b]);
await wait(1500);
const { stage, addToSplit, choose, swap } = window.aetherSplitView;
const panelOf = tab => document.getElementById(tab.linkedPanel), area = gBrowser.tabpanels;
const strip = tab => panelOf(tab).querySelector("split-view-footer");
const out = {};

// A page joins; on the way you go to it.
gBrowser.selectedTab = a;
await wait(400);
out.stripBefore = getComputedStyle(strip(b)).display !== "none" && getComputedStyle(strip(b)).opacity === "1";
addToSplit(sv, c);
gBrowser.selectedTab = a;
for (let i = 0; i < 60 && !stage.on(c)?.clock.start; i++) await frame();
const ring = tab => +getComputedStyle(stage.on(tab).rings[0]).opacity;
out.ringOnYours = ring(a) > 0.5 && ring(c) < 0.5;
gBrowser.selectedTab = c;
await wait(260);
out.stillMoving = !!stage.on(c);
out.ringFollows = out.stillMoving && ring(a) < 0.5 && ring(c) > 0.5;
out.stripGone = getComputedStyle(strip(b)).opacity < 0.5;
const drawnInto = [...document.querySelectorAll("#aether-stage canvas")].filter(el => el !== document.querySelector("#aether-stage > canvas") && el.getContext("2d"));
out.pictures = document.querySelectorAll("#aether-stage .aether-frame canvas").length > 2 && drawnInto.length === 0;
await stage.over();
await wait(400);
out.stripBack = getComputedStyle(strip(b)).opacity === "1";

// The shadows, a pane's size and place each, and the panes with none of their own.
const box = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); };
const shades = document.getElementById("aether-split-shades");
out.shades = [...shades.children].map(box).sort().join(" ") === [a, b, c].map(t => box(panelOf(t))).sort().join(" ") &&
  [a, b, c].every(t => getComputedStyle(panelOf(t)).boxShadow === "none") && getComputedStyle(shades.firstChild).boxShadow !== "none" &&
  !!(shades.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING);

// Many changes, faster than any of them ends.
const acts = [() => swap(a, b), () => choose("stacked"), () => gBrowser.removeTab(c, { animate: true }), () => choose("side"), () => swap(b, a), () => addToSplit(sv, add("D")), () => sv.reverseTabs(), () => addToSplit(sv, add("E")), () => gBrowser.removeTab(sv.tabs.at(-1), { animate: true }), () => swap(a, b)];
for (const [i, act] of acts.entries()) {
  act();
  await wait([20, 90, 160, 45, 260, 10, 120, 70, 30, 200][i]);
}
const clean = () => !document.getElementById("aether-stage") && !area.hasAttribute("aether-stage") && !document.querySelector("#tabbrowser-tabpanels > :is(.aether-held, .aether-gone, .aether-unseen)");
for (let i = 0; i < 60 && (stage.busy || !clean()); i++) await wait(50);
await wait(300);
const shown = gBrowser.tabs.filter(t => sv.tabs.includes(t));
out.clean = clean() && shown.every(t => getComputedStyle(panelOf(t)).opacity === "1" && t.linkedBrowser.docShellIsActive) &&
  gBrowser.tabs.every(t => shown.includes(t) || !t.linkedBrowser.docShellIsActive) && shades.childElementCount === shown.length;

// Less motion.
Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
await wait(300);
let staged = false;
const watch = new MutationObserver(() => (staged ||= !!document.getElementById("aether-stage")));
watch.observe(document.getElementById("tabbrowser-tabbox"), { childList: true });
swap(shown[0], shown[1]);
await wait(500);
watch.disconnect();
Services.prefs.clearUserPref("ui.prefersReducedMotion");
out.lessMotion = !staged && clean();
return { ok: Object.values(out).every(Boolean), ...out };
