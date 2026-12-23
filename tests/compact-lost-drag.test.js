// timeout: 45
// Compact mode: something dragged out of the bars, or a menu opened from them, holds them out. When
// its end goes unheard (it was taken out of the window meanwhile) they go all the same once the mouse
// moves again, or compact mode is switched on again; they used to stay out for good.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement, held = () => root.hasAttribute("aether-hold");
const set = (pref, on) => Services.prefs.setBoolPref(pref, on);
const away = () => Services.prefs.getBoolPref("sidebar.verticalTabs")
  ? document.getElementById("sidebar-container").getBoundingClientRect().right <= 0
  : document.getElementById("navigator-toolbox").getBoundingClientRect().bottom <= 8.5;
const out = {};
set("aether.compactMode", true);
for (const vertical of [true, false]) {
  const name = vertical ? "side" : "top";
  set("sidebar.verticalTabs", vertical);
  await wait(1000);
  move(innerWidth * 0.6, innerHeight * 0.6);
  await wait(900);
  const drag = () => gBrowser.selectedTab.dispatchEvent(new DragEvent("dragstart", { bubbles: true }));
  drag();
  await wait(400);
  out[`${name}HeldByDrag`] = held() && !away();
  move(innerWidth * 0.6, innerHeight * 0.5);
  await wait(900);
  out[`${name}GoesAfter`] = !held() && away();
  drag();
  set("aether.compactMode", false);
  await wait(500);
  set("aether.compactMode", true);
  await wait(1000);
  out[`${name}SwitchedOn`] = !held() && away();
  // A menu that's really open holds them, the mouse moving or not; one taken away doesn't.
  PanelUI.show();
  await wait(700);
  move(innerWidth * 0.6, innerHeight * 0.4);
  await wait(600);
  out[`${name}HeldByMenu`] = held() && !away();
  PanelUI.hide();
  await wait(1000);
  out[`${name}MenuShut`] = !held() && away();
}
for (const pref of ["sidebar.verticalTabs", "aether.compactMode"]) Services.prefs.clearUserPref(pref);
return { ok: Object.values(out).every(Boolean), ...out };
