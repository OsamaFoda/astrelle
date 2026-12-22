// timeout: 60
// A pane's bar goes once you're done with it, and the keys are the page's: it stayed open after a pane
// was moved by its grip, or another of its buttons pressed, till you clicked in the page (Firefox
// focuses what's clicked in a pane, and a focused button kept it open), and an arrow moved the pane
// again rather than scroll its page. It also goes as you scroll or type in a page, even from near the
// mouse, and is back once the mouse moves on.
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
const order = () => S.ordered(sv).map(tab => tab.label).join("");
// Just made, their bars show for a moment: not once you scroll.
await wait(250);
out.hinted = open(a) && open(b);
wheel(...middle(panelOf(b)));
await wait(400);
out.hintGoes = !open(a) && !open(b);
const click = async (x, y) => { mouse("mousemove", x, y); mouse("mousedown", x, y); await painted(); mouse("mouseup", x, y); await wait(250); };
const near = async tab => { const [x] = middle(panelOf(tab)), { top } = panelOf(tab).getBoundingClientRect(); mouse("mousemove", x, top + 90); await painted(); mouse("mousemove", x, top + 20); await wait(420); return [x, top + 20]; };
const carry = async (tab, X, Y) => {
  await near(tab);
  const [x, y] = middle(button(tab, "grip"));
  mouse("mousemove", x, y);
  mouse("mousedown", x, y);
  for (let i = 1; i <= 12; i++) { mouse("mousemove", x + (X - x) * i / 12, y + (Y - y) * i / 12); await painted(); }
  await wait(200);
  const held = open(tab);
  mouse("mouseup", X, Y);
  await settle();
  return held;
};
// The page you're on, moved to the first place, and let go of over its page.
await click(...middle(panelOf(b)));
out.held = await carry(b, ...middle(panelOf(a)));
out.moved = order() === "BAC" && b.selected;
out.goes = !open(b) && inPage(b);
let from = await scrolled(b);
for (let i = 0; i < 3; i++) { key("ArrowDown", "ArrowDown", 40); await wait(60); }
key("ArrowRight", "ArrowRight", 39);
await settle(200);
out.keysArePages = (await scrolled(b)) > from + 20 && order() === "BAC";
// Moved along the top, and let go of with the mouse still where the bar is: it goes all the same, and
// scrolled there at once, the page scrolls.
const last = middle(panelOf(c))[0], line = middle(button(b, "grip"))[1];
await carry(b, last, line);
out.goesUnderMouse = order() === "ACB" && !open(b);
from = await scrolled(b);
wheel(last, line);
await wait(350);
out.scrollsAtOnce = (await scrolled(b)) === from + 60;
// Back as the mouse moves on, not for a nudge; and gone again as you scroll there, or type.
mouse("mousemove", last + 4, line + 3);
await wait(350);
out.notForANudge = !open(b);
mouse("mousemove", last + 16, line + 3);
await wait(400);
out.back = open(b);
wheel(last + 16, line + 3);
await wait(400);
out.goesAsYouScroll = !open(b);
await near(b);
const wasBack = open(b);
key("a", "KeyA", 65);
await wait(400);
out.goesAsYouType = wasBack && !open(b);
// Another one closed: you're still where you were. One added: you're in it, ready to type, and the bar
// whose + it was isn't left open.
await near(c);
await click(...middle(button(c, "close")));
await settle();
out.stillThere = !c.isConnected && b.selected && inPage(b);
await near(b);
await click(...middle(button(b, "add")));
await settle();
const fresh = sv.tabs.find(tab => tab !== a && tab !== b);
out.readyToType = !!fresh?.selected && gURLBar.focused;
out.goesOnceAdded = !open(b) && !open(fresh);
// The address bar open, one pressed puts it away, as a press anywhere else does.
gURLBar.focus();
await near(b);
const wasOut = gURLBar.focused;
await click(...middle(button(b, "grip")));
out.putsAddressBarAway = wasOut && !gURLBar.focused && inPage(b);
// By keyboard, it opens for the button focused, and an arrow moves the pane.
Services.focus.setFocus(button(b, "grip"), Services.focus.FLAG_BYKEY);
await wait(400);
const was = order(), right = S.ordered(sv)[0] === b;
out.byKeyboard = open(b);
key(right ? "ArrowRight" : "ArrowLeft", right ? "ArrowRight" : "ArrowLeft", right ? 39 : 37);
await settle();
out.movedByKeyboard = order() !== was && Services.focus.focusedElement === button(b, "grip");
return { ok: Object.values(out).every(v => v === true), ...out };
