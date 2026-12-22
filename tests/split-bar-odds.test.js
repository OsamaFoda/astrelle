// timeout: 60
// A pane's bar in the less usual cases: a press on it while its layouts are open reaches its button; the
// keys stay the page's after a click with another mouse button, a pane closed by keyboard, or a drag
// after the keyboard was used; Enter on another pane's grip keeps the grip; the mouse gone, no bar opens;
// and over a zoomed New Tab page it opens where it is.
const wait = ms => new Promise(r => setTimeout(r, ms));
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const S = window.aetherSplitView, out = {};
let down = false;
const mouse = (type, x, y) => {
  if (type !== "mousemove") down = type === "mousedown";
  synthesizeMouseEvent(type, x, y, { button: 0, buttons: down ? 1 : 0, clickCount: type === "mousemove" ? 0 : 1 }, { isDOMEventSynthesized: false });
};
const wheel = (x, y) => windowUtils.sendWheelEvent(x, y, 0, 60, 0, WheelEvent.DOM_DELTA_PIXEL, 0, 0, 0, 0);
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
const key = (name, code, keyCode) => {
  tip.beginInputTransactionForTests(window);
  const event = new KeyboardEvent("", { key: name, code, keyCode });
  tip.keydown(event);
  tip.keyup(event);
};
const scrolled = tab => new Promise(done => {
  const mm = tab.linkedBrowser.messageManager;
  const told = m => { mm.removeMessageListener("Test:Scroll", told); done(Math.round(m.data)); };
  mm.addMessageListener("Test:Scroll", told);
  mm.loadFrameScript("data:,sendAsyncMessage('Test:Scroll', content.scrollY)", false);
});
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const panelOf = tab => document.getElementById(tab.linkedPanel), barOf = tab => panelOf(tab).querySelector(".aether-pane-bar");
const button = (tab, name) => barOf(tab).querySelector(`.aether-pane-${name}`), open = tab => getComputedStyle(button(tab, "grip")).opacity > 0.5;
const inPage = tab => Services.focus.focusedElement === tab.linkedBrowser;
const settle = async (ms = 400) => {
  await wait(ms);
  await Promise.race([S.stage.over(), wait(3000)]);
  await wait(350);
};
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
const page = name => gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(`<title>${name}</title>${"<p>words of a page</p>".repeat(90)}`));
const [a, b, c] = ["A", "B", "C"].map(page);
gBrowser.selectedTab = b;
await wait(900);
const sv = gBrowser.addTabSplitView([a, b, c], { insertBefore: a });
await settle();

const near = async tab => { const [x] = middle(panelOf(tab)), { top } = panelOf(tab).getBoundingClientRect(); mouse("mousemove", x, top + 90); await painted(); mouse("mousemove", x, top + 20); await wait(420); };
const order = () => S.ordered(sv).map(tab => tab.label).join("");
const toKeys = async (tab, name) => { Services.focus.setFocus(button(tab, name), Services.focus.FLAG_BYKEY); await wait(200); };
await wait(1900);
// Right and middle clicks on ✕.
for (const which of [1, 2]) {
  await near(b);
  const [x, y] = middle(button(b, "close"));
  for (const type of ["mousedown", "mouseup"]) synthesizeMouseEvent(type, x, y, { button: which, buttons: type === "mousedown" ? (which === 1 ? 4 : 2) : 0, clickCount: 1 }, { isDOMEventSynthesized: false });
  await wait(200);
  document.getElementById("contentAreaContextMenu").hidePopup();
  out[`button${which}`] = !panelOf(b).contains(document.activeElement?.closest(".aether-pane-bar"));
}
// The mouse up and out, right after a move by the bar.
mouse("mousemove", ...middle(panelOf(b)));
await wait(400);
{ const [x] = middle(panelOf(b)), { top } = panelOf(b).getBoundingClientRect();
  mouse("mousemove", x, top + 10);
  mouse("mousemove", 60, 300);
  await wait(400);
  out.goneWithTheMouse = !open(b); }
// Layouts open, + pressed: one more pane.
await near(b);
{ const click = async el => { const [x, y] = middle(el); mouse("mousemove", x, y); await wait(60); mouse("mousedown", x, y); await wait(60); mouse("mouseup", x, y); };
  await click(button(b, "layout"));
  await wait(500);
  const picker = document.getElementById("aether-split-picker"), [x, y] = middle(button(b, "add"));
  out.layoutsOpen = picker.state === "open" && open(b);
  mouse("mousemove", x, y);
  picker.hidePopup(true);
  mouse("mousedown", x, y);
  await wait(80);
  mouse("mouseup", x, y);
  await settle();
  out.pressGotThere = sv.tabs.length === 4;
}
// That New Tab page, zoomed.
const fresh = sv.tabs.find(tab => ![a, b, c].includes(tab));
if (fresh) {
  fresh.linkedBrowser.fullZoom = 1.2;
  await wait(400);
  await near(fresh);
  out.zoomed = open(fresh);
  fresh.linkedBrowser.fullZoom = 1;
  gBrowser.removeTab(fresh);
  await settle();
}
// Enter on another pane's grip, then an arrow: that pane moves.
gBrowser.selectedTab = b;
await settle(200);
await toKeys(a, "grip");
key("Enter", "Enter", 13);
await settle(200);
out.gripKept = a.selected && Services.focus.focusedElement === button(a, "grip");
// From there, the grip dragged with the mouse: the keys are the page's again.
await near(a);
{ const [x, y] = middle(button(a, "grip")), [X, Y] = middle(panelOf(c));
  mouse("mousemove", x, y);
  mouse("mousedown", x, y);
  for (let i = 1; i <= 10; i++) { mouse("mousemove", x + (X - x) * i / 10, y + (Y - y) * i / 10); await painted(); }
  await wait(200);
  mouse("mouseup", X, Y);
  await settle(); }
out.dragTakesOver = inPage(a) && !open(a);
// Another pane closed by keyboard.
await toKeys(c, "close");
key("Enter", "Enter", 13);
await settle();
out.closedByKeys = !c.isConnected && inPage(a);
return { ok: Object.values(out).every(v => v === true), ...out };
