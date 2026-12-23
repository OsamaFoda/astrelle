// timeout: 60
// The welcome's tour: Back goes the way you came, on every step but the first; each step's keys play
// its demo in the little window and do nothing to the browser itself; it can be skipped; and with
// tabs on top it plays too.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async what => { for (let i = 0; i < 60 && !what(); i++) await wait(50); return Boolean(what()); };
Services.prefs.setBoolPref("aether.compactMode", false);
const tab = gBrowser.selectedTab = gBrowser.addTrustedTab("about:astrelle-welcome");
await until(() => tab.linkedBrowser.contentDocument?.querySelector("main[data-step]"));
await wait(1200);
const doc = tab.linkedBrowser.contentDocument, win = doc.defaultView, pv = doc.getElementById("pv");
const at = () => doc.querySelector("main").dataset.step;
const step = () => doc.querySelector(`.step[data-step="${at()}"]`);
const press = async sel => { step().querySelector(sel).click(); await wait(350); };
const out = {}, tabs = gBrowser.tabs.length;
out.noBackFirst = !step().querySelector("[data-back]");
await press('[data-go="tour-data"]');
out.straightThere = at() === "tour-data" && pv.dataset.demo === "data";
await press("[data-back]");
out.backToHello = at() === "hello" && !pv.dataset.demo;
await press("[data-next]"); await press("[data-next]");
out.backOneChoice = at() === "colors"; await press("[data-back]"); out.backOneChoice &&= at() === "theme";

const keys = { "tour-search": { key: "F2", keyCode: 113 }, "tour-compact": { key: "c", ctrlKey: true, altKey: true }, "tour-split": { key: "s", ctrlKey: true, altKey: true },
  "tour-workspaces": { key: "n", ctrlKey: true, altKey: true }, "tour-clean": { key: "d", ctrlKey: true, altKey: true } };
out.backEverywhere = [...doc.querySelectorAll(".step")].every(s => s.dataset.step === "hello" || s.querySelector("[data-back]"));
await press("[data-back]"); await press('[data-go="tour-data"]');
const seen = [], tried = {}, workspaces = Services.prefs.getStringPref("aether.workspaces", "");
while (at().startsWith("tour")) {
  const name = at();
  seen.push(name);
  if (name === "tour-peek") pv.dispatchEvent(new win.MouseEvent("click", { bubbles: true, shiftKey: true }));
  else if (keys[name]) doc.documentElement.dispatchEvent(new win.KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...keys[name] }));
  if (step().querySelector(".try")) {
    const line = step().querySelector(".try");
    tried[name] = await until(() => pv.dataset.at) && line.hasAttribute("tried") && line.querySelectorAll("kbd").length > 0;
  }
  if (name === "tour-compact") tried.barsGo = await until(() => pv.hasAttribute("compact"));
  await press("[data-next]");
}
out.eight = seen.length === 9;
out.tried = Object.values(tried).length === 7 && Object.values(tried).every(Boolean);
out.endsDone = at() === "done" && !pv.dataset.demo;
out.browserUntouched = !Services.prefs.getBoolPref("aether.compactMode") && gBrowser.tabs.length === tabs && !tab.splitview &&
  Services.prefs.getStringPref("aether.workspaces", "") === workspaces;
await press("[data-back]");
out.backFromDone = at() === "tour-settings";
await press("[data-back]");
await press('[data-go="done"]');
out.skipped = at() === "done";
gBrowser.removeTab(tab);
return { ok: Object.values(out).every(v => v === true), ...out, seen, triedEach: tried };
