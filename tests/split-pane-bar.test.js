// timeout: 60
// Each pane of a split view has a bar at its top edge: drag its grip onto another pane and the two
// swap (in the page area and in the sidebar's map); + adds a pane (up to four); ✕ closes that one.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const S = window.aetherSplitView;
const out = {};
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
const first = gBrowser.selectedTab;
await wait(500);
S.choose("three");
await wait(1500);
const sv = first.splitview;
const bars = () => [...document.querySelectorAll(".aether-pane-bar")].filter(b => b.isConnected);
out.bars = bars().length === 3;
// Shown for a moment as the split view is made, then unseen; the mouse near a pane's top edge
// opens its bar.
await wait(2000);
out.unseen = bars().every(b => [...b.children].every(button => getComputedStyle(button).opacity === "0"));
// Drag the first pane's grip onto the third pane.
const [a, , c] = S.ordered(sv);
const panelOf = t => document.getElementById(t.linkedPanel);
const leftOf = t => Math.round(panelOf(t).getBoundingClientRect().left);
const aLeft = leftOf(a), cLeft = leftOf(c);
// (The bar is unseen until the mouse comes near it.)
const edge = panelOf(a).getBoundingClientRect();
synthesizeMouseEvent("mousemove", edge.left + edge.width / 2, edge.top + 2, {}, {});
await wait(400);
const grip = panelOf(a).querySelector(".aether-pane-grip");
const g = grip.getBoundingClientRect(), target = panelOf(c).getBoundingClientRect();
synthesizeMouseEvent("mousedown", g.left + g.width / 2, g.top + g.height / 2, { button: 0 }, {});
synthesizeMouseEvent("mousemove", target.left + 60, target.top + 200, {}, {});
// (It's in your hand: tests/split-carry.test.js.)
for (let i = 0; i < 40 && !window.aetherSplitView.stage.holding; i++) await wait(10);
out.held = window.aetherSplitView.stage.holding;
await wait(50);
synthesizeMouseEvent("mouseup", target.left + 60, target.top + 200, { button: 0 }, {});
// They glide into each other's places, as pictures of them (scripts/pane-stage.mjs).
const { stage } = window.aetherSplitView;
for (let i = 0; i < 60 && !out.glides; i++) {
  await new Promise(r => requestAnimationFrame(r));
  out.glides = [a, c].every(t => stage.on(t)?.clock.start);
}
await stage.over();
await wait(100);
out.swapped = Math.abs(leftOf(a) - cLeft) < 3 && Math.abs(leftOf(c) - aLeft) < 3;
out.mapSwapped = a.getAttribute("aether-pane") === "c" && c.getAttribute("aether-pane") === "a";
// By keyboard: the grip focused, an arrow swaps the pane with the one that way (back again here).
const gripA = panelOf(a).querySelector(".aether-pane-grip");
const aLeftNow = leftOf(a);
gripA.focus();
gripA.dispatchEvent(new KeyboardEvent("keydown", { key: aLeftNow < leftOf(c) ? "ArrowRight" : "ArrowLeft", bubbles: true }));
await wait(600);
out.keyboardSwap = leftOf(a) !== aLeftNow;
// Its layout button: the layouts, from the bar.
panelOf(a).querySelector(".aether-pane-layout").click();
const picker = document.getElementById("aether-split-picker");
await new Promise(res => picker.state === "open" ? res() : picker.addEventListener("popupshown", res, { once: true }));
out.layoutsFromBar = picker.state === "open" && panelOf(a).querySelector(".aether-pane-bar").hasAttribute("aether-picking");
picker.hidePopup();
await wait(300);
// + : a fourth pane; then there's no more +.
panelOf(a).querySelector(".aether-pane-add").click();
await wait(1200);
out.four = sv.tabs.length === 4 && bars().length === 4 && bars().every(b => b.querySelector(".aether-pane-add").hidden);
// ✕ on one: three again.
gBrowser.selectedTab = a;
await wait(300);
panelOf(c).querySelector(".aether-pane-close").click();
await wait(1200);
out.closed = sv.tabs.length === 3 && !c.isConnected;
return { ok: Object.values(out).every(Boolean), ...out };
