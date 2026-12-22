// timeout: 45
// In Astrelle Settings the chosen words of a pill sit on a glass that glides to the ones you pick, and
// rests exactly under them, in a part shown later too; and Firefox's Settings around it take the
// colour theme's accent, following it as it changes.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.palette", "sunset");
gBrowser.selectedTab = gBrowser.addTrustedTab("about:preferences#astrelle");
await wait(4000);
const page = gBrowser.selectedBrowser.contentDocument, frame = page.getElementById("aether-settings"), doc = frame.contentDocument;
const under = pill => {
  const a = pill.querySelector(".thumb").getBoundingClientRect(), b = pill.querySelector('[aria-pressed="true"]').getBoundingClientRect();
  return b.width > 0 && Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1;
};
const pill = pref => doc.querySelector(`.pill[data-pref="${pref}"]`);
const out = { atFirst: under(pill("highlight")) };
pill("highlight").querySelector('[data-value="slide"]').click();
out.glides = pill("highlight").querySelector(".thumb").getAnimations().length > 0;
await wait(900);
out.rests = under(pill("highlight"));
frame.contentWindow.aetherShowSection("look");
await wait(900);
out.shownLater = under(pill("glass"));
const probe = () => {
  const i = page.createElementNS("http://www.w3.org/1999/xhtml", "i");
  i.style.color = "var(--color-accent-primary)";
  page.documentElement.append(i);
  const color = page.defaultView.getComputedStyle(i).color;
  i.remove();
  return color;
};
const sunset = probe();
Services.prefs.setStringPref("aether.palette", "ocean");
await wait(300);
const ocean = probe();
out.follows = sunset !== ocean;
return { ok: Object.values(out).every(Boolean), ...out, sunset, ocean };
