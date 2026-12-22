// timeout: 60
// A page of a split view picked up by its grip (tests/split-carry.test.js), whatever the split view and
// the window are like: four in a grid, one large beside two small, one above the other, right to left,
// tabs on top, and compact mode. It follows the mouse all the way, the one it passes over takes its
// place, it lands in the other's, at the size that has, and nothing is left behind.
const wait = ms => new Promise(r => setTimeout(r, ms));
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const S = window.aetherSplitView, { stage } = S;
const page = (name, colour) => gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(`<title>${name}</title><body style="margin:0;background:${colour}">${"<p>some words of a page</p>".repeat(60)}`));
const panelOf = t => document.getElementById(t.linkedPanel);
const mouse = (type, [x, y]) => synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: false });
const boxOf = t => {
  const { left, top, width, height } = panelOf(t).getBoundingClientRect();
  return [left, top, width, height].map(Math.round);
};
const middle = ([x, y, w, h]) => [x + w / 2, y + h / 2];
const near = (a, b, by = 2) => a.every((v, i) => Math.abs(v - b[i]) <= by);
const clean = () => !document.getElementById("aether-stage") && !document.querySelector(".aether-held, .aether-unseen, .aether-gone, [aether-pane-moving], [aether-pane-target]") && !stage.busy;
const out = {}, errors = [];
const listener = { observe: m => m instanceof Ci.nsIScriptError && !(m.flags & 1) && /content\/scripts\/(split-view|pane-stage|hover-glass)/.test(m.sourceName ?? "") && errors.push(m.errorMessage) };
Services.console.registerListener(listener);
await wait(500);
const all = [["A", "#fdd"], ["B", "#dfd"], ["C", "#ddf"], ["D", "#ffd"]].map(p => page(...p));
for (const t of [...all].reverse()) {
  gBrowser.selectedTab = t;
  await wait(250);
}
// The `from`th page carried to the `to`th's place.
const carry = async (sv, from, to) => {
  const tabs = S.ordered(sv), t = tabs[from], other = tabs[to], was = boxOf(t), place = boxOf(other), go = middle(place);
  const g = panelOf(t).querySelector(".aether-pane-grip").getBoundingClientRect(), at = [g.left + g.width / 2, g.top + g.height / 2];
  mouse("mousemove", at);
  await wait(250);
  mouse("mousedown", at);
  mouse("mousemove", [at[0] + 3, at[1] + 5]);
  for (let i = 0; i < 60 && !stage.holding; i++) await wait(10);
  if (!stage.holding) return { picked: false };
  let astray = 0;
  for (let i = 1; i <= 16; i++) {
    const by = go.map((v, k) => (v - at[k]) * i / 16);
    mouse("mousemove", at.map((v, k) => v + by[k]));
    await painted();
    const b = stage.on(t)?.els[0].querySelector(".body.left")?.getBoundingClientRect();
    // (Its left edge, with the mouse, but for what being picked up, and a little smaller, makes of it.)
    if (i > 12) astray = Math.max(astray, b ? Math.abs(b.left - was[0] - by[0]) : 999);
  }
  await wait(350);
  mouse("mouseup", go);
  await Promise.race([stage.over(), wait(3000)]);
  await wait(80);
  const landed = near(boxOf(t), place), gone = near(boxOf(other), place), others = tabs.every(each => panelOf(each).getBoundingClientRect().width > 100);
  const ok = astray < was[2] * 0.08 + 3 && landed && !gone && others && clean();
  return ok || { astray, landed, gone, others, clean: clean(), order: S.ordered(sv).map(each => each.label).join("") };
};
const way = async (name, tabs, layout, from, to) => {
  const sv = gBrowser.addTabSplitView(tabs, { insertBefore: tabs[0] });
  gBrowser.selectedTab = tabs[0];
  await wait(300);
  await stage.over();
  if (layout) S.choose(layout);
  await wait(300);
  await Promise.race([stage.over(), wait(3000)]);
  await wait(300);
  out[name] = await carry(sv, from, to);
  sv.unsplitTabs("menu_separate");
  await wait(200);
  await Promise.race([stage.over(), wait(3000)]);
  await wait(200);
};
const [a, b, c, d] = all;
await way("grid", [a, b, c, d], "grid", 0, 3);
await way("large", [a, b, c], "main-side", 1, 0);
await way("above", [a, b], "stacked", 0, 1);
Services.prefs.setIntPref("intl.uidirection", 1);
await wait(500);
await way("rtl", [a, b, c], null, 0, 1);
Services.prefs.clearUserPref("intl.uidirection");
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(700);
await way("top", [a, b, c], null, 2, 1);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(900);
await way("compact", [a, b, c], null, 0, 2);
Services.console.unregisterListener(listener);
const ways = ["grid", "large", "above", "rtl", "top", "compact"];
return { ok: ways.every(w => out[w] === true) && !errors.length, ...out, errors: errors.slice(0, 3) };
