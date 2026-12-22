// timeout: 60
// Full screen (F11) with tabs on top, compact mode on and off: the bars go, the mouse at the top edge
// brings them out over the whole width, they stay while it's on them, and go again once it leaves. Back
// in the window everything's where it was.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, { button: 0, clickCount: 0 }, { isDOMEventSynthesized: false });
const bar = document.getElementById("navigator-toolbox");
const at = () => { const r = bar.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) }; };
const until = async good => { for (let i = 0; i < 50 && !good(); i++) await wait(100); return good(); };
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
gBrowser.selectedTab = gBrowser.addTrustedTab("data:text/html,<title>Page</title><body style='height:300vh'>Page");
const out = {};
let ok = true;
for (const compact of [false, true]) {
  Services.prefs.setBoolPref("aether.compactMode", compact);
  await wait(1200);
  const before = at();
  window.fullScreen = true;
  const gone = await until(() => at().bottom <= 0);
  await wait(500);
  move(600, 300);
  await wait(200);
  move(600, 0);
  const shown = await until(() => at().top === 0) && at().width === innerWidth;
  move(600, 40);
  await wait(1000);
  const stays = at().top === 0;
  move(600, 500);
  const goes = await until(() => at().bottom <= 0);
  window.fullScreen = false;
  const back = await until(() => JSON.stringify(at()) === JSON.stringify(before));
  out[compact ? "compact" : "plain"] = { gone, shown, stays, goes, back };
  ok &&= gone && shown && stays && goes && back;
}
return { ok, ...out };
