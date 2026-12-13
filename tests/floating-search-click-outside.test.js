// timeout: 60
// The floating search goes back to its place at a click anywhere outside it: on the page, and on
// the sidebar around it too, which takes no focus (so it had kept the focus and stayed floating).
// A click in it doesn't. Its glide never stretches its words: only its box is stretched.
const wait = ms => new Promise(r => setTimeout(r, ms));
const click = (x, y) => {
  synthesizeMouseEvent("mousedown", x, y, { button: 0 }, {});
  synthesizeMouseEvent("mouseup", x, y, { button: 0 }, {});
};
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1200);
const urlbar = document.getElementById("urlbar");
const float = async () => {
  gURLBar.focus();
  gURLBar.inputField.value = "astrelle";
  gURLBar.inputField.dispatchEvent(new Event("input", { bubbles: true }));
  await wait(60);
};
await float();
const floated = urlbar.hasAttribute("aether-floating");
// What moves as it floats: its box stretched, its row of words only moved and faded.
const row = urlbar.querySelector(".urlbar-input-container");
const rowStretched = row.getAnimations().some(a => a.effect.getKeyframes().some(k => /scale/.test(k.transform ?? "")));
const boxGlides = urlbar.querySelector(".urlbar-background").getAnimations().length > 0;
await wait(600);
const r = urlbar.getBoundingClientRect();
click(r.left + 60, r.top + r.height / 2);
await wait(300);
const stillAfterClickIn = urlbar.hasAttribute("aether-floating");
// The sidebar, under its tabs: no focus to take there.
const sidebar = document.getElementById("sidebar-container").getBoundingClientRect();
click(sidebar.left + sidebar.width / 2, sidebar.bottom - 160);
await wait(500);
const backAfterSidebar = !urlbar.hasAttribute("aether-floating");
await float();
await wait(500);
const page = gBrowser.selectedBrowser.getBoundingClientRect();
click(page.left + 40, page.bottom - 40);
await wait(500);
const backAfterPage = !urlbar.hasAttribute("aether-floating");
const out = { floated, boxGlides, rowNotStretched: !rowStretched, stillAfterClickIn, backAfterSidebar, backAfterPage };
return { ok: Object.values(out).every(Boolean), ...out };
