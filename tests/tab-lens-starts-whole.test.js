// The tab highlight's trip starts when it's made, whole (scripts/tab-lens.mjs, flow): a tab switch
// can hold the window up (here 40 ms, as a heavy one does), and the frame the trip is made in is
// that late; taking the time that frame was due as its start, it set off that far into its way and
// its first frames were never seen ("it clips"). It starts once drawn (scripts/motion.mjs), after
// the hold-up, and the glass is where it set off from till then.
// (The highlight on its way is a drop made of pieces, scripts/tab-lens.mjs: its box is from its first
// piece's near edge to its last one's far edge, and its animations are theirs.)
{
  const box = Element.prototype.getBoundingClientRect, animations = Element.prototype.getAnimations;
  Element.prototype.getBoundingClientRect = function () {
    const pieces = this.querySelectorAll?.(":scope > .aether-drop > .aether-drop-window");
    if (!pieces?.length) return box.call(this);
    const a = box.call(pieces[1].firstChild), b = box.call(pieces[2].firstChild);
    return new DOMRect(a.left, a.top, b.right - a.left, b.bottom - a.top);
  };
  Element.prototype.getAnimations = function (options) {
    return animations.call(this, this.querySelector?.(":scope > .aether-drop") ? { subtree: true } : options);
  };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const tabs = [add("A"), add("B"), add("C"), add("D")];
gBrowser.selectedTab = tabs[0];
await wait(1200);
const from = tabs[0].querySelector(".tab-background").getBoundingClientRect();
// The switch held up for 40 ms.
let heldTill = 0;
const holdUp = () => {
  const until = performance.now() + 40;
  while (performance.now() < until);
  heldTill = performance.now();
};
window.addEventListener("TabSelect", holdUp, { capture: true, once: true });
gBrowser.selectedTab = tabs[3];
await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const trip = document.getAnimations().find(a => a.id === "aether-lens");
const glass = tabs[3].querySelector(".tab-background");
const out = { made: !!trip };
if (trip) {
  // Its first frame: still where it set off (it starts once drawn, a frame or two on).
  const first = glass.getBoundingClientRect();
  await new Promise(r => setTimeout(r, 120));
  out.startsAfterHoldUp = trip.startTime !== null && trip.startTime >= heldTill - 1;
  const to = await new Promise(r => setTimeout(() => r(glass.getBoundingClientRect()), 800));
  const centre = b => b.top + b.height / 2;
  out.progressAtFirstFrame = Math.round(Math.abs(centre(first) - centre(from)) / Math.abs(centre(to) - centre(from)) * 100) / 100;
  out.wholeFromTheStart = out.progressAtFirstFrame < 0.25;
}
return { ok: !!out.made && out.startsAfterHoldUp && out.wholeFromTheStart, ...out };
