// timeout: 45
// The three ways the tab highlight moves (scripts/tab-lens.mjs), as chosen in Astrelle Settings.
// Flow, unless another is: a drop. Ripple: that, and the names on its way move aside as it passes under them, one
// after another, and the icon it lands on swells; not the tab it left or those past its way, and
// nothing's left moved. Slide: the glass in one piece. With the highlight
// switched off, Settings doesn't offer them.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1200);
const tabs = Array.from({ length: 6 }, (_, i) => gBrowser.addTrustedTab(`data:text/html,<title>T${i}</title>${i}`));
gBrowser.selectedTab = tabs[0];
await wait(1200);
const passes = () => document.getAnimations().filter(a => a.id === "aether-lens-pass");
const go = async (from, to) => {
  gBrowser.selectedTab = from;
  await wait(1200);
  gBrowser.selectedTab = to;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const all = passes(), slides = document.getAnimations().some(a => a.id === "aether-lens");
  const names = all.filter(a => a.effect.target.classList.contains("tab-content"));
  const seen = { slides, drop: !!document.querySelector(".aether-drop"), moved: names.map(a => tabs.indexOf(a.effect.target.closest(".tabbrowser-tab"))).sort().join(""),
    inTurn: names.map(a => a.effect.getTiming().delay), icons: all.length - names.length };
  await wait(1300);
  seen.left = passes().length;
  return seen;
};
const flow = await go(tabs[0], tabs[4]);
const settings = gBrowser.addTrustedTab("chrome://aether/content/settings/settings.html");
gBrowser.selectedTab = settings;
await wait(2500);
const doc = settings.linkedBrowser.contentDocument, part = doc.getElementById("highlight-motion");
const pressed = () => part.querySelector('[aria-pressed="true"]')?.dataset.value;
const pick = value => part.querySelector(`[data-value="${value}"]`).click();
const shown = () => part.getBoundingClientRect().height > 0;
const card = { shown: shown(), first: pressed(), said: part.querySelector(".chosen").textContent };
pick("ripple");
card.ripple = pressed();
const ripple = await go(tabs[0], tabs[4]);
pick("slide");
card.slide = pressed();
const slide = await go(tabs[0], tabs[4]);
Services.prefs.setBoolPref("aether.tabLens", false);
gBrowser.selectedTab = settings;
await wait(500);
card.goesWithTheHighlight = !shown();
const rising = ripple.inTurn.every((d, i) => !i || d >= ripple.inTurn[i - 1]) && ripple.inTurn.at(-1) > ripple.inTurn[0];
return {
  ok: ripple.slides && ripple.drop && ripple.moved === "1234" && rising && ripple.icons === 1 && ripple.left === 0 &&
    flow.slides && flow.drop && !flow.moved && !flow.icons && slide.slides && !slide.drop && !slide.moved && !slide.icons &&
    card.shown && card.first === "flow" && !!card.said && card.ripple === "ripple" && card.slide === "slide" && card.goesWithTheHighlight,
  ripple, flow, slide, card,
};
