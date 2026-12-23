// dark
// In dark mode the welcome page is Astrelle's Silk in the colour theme's colour, over the whole
// window, and the star is on it: big on the first step, then small above the little window that
// follows the choices. It's drawn alive where the computer can (webgl.force-enabled asks for it
// here), with the picture of it hidden; where it can't, and in light mode, the picture's there.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, ms = 9000) => {
  for (const end = performance.now() + ms; performance.now() < end; await wait(100)) if (await what()) return true;
  return false;
};
Services.prefs.setBoolPref("webgl.force-enabled", true);
Services.prefs.setStringPref("aether.palette", "ocean");
const tab = gBrowser.selectedTab = gBrowser.addTrustedTab("chrome://aether/content/welcome/welcome.html");
await wait(3000);
const doc = tab.linkedBrowser.contentDocument, win = tab.linkedBrowser.contentWindow;
const body = win.getComputedStyle(doc.body), picture = doc.getElementById("hero"), shown = () => win.getComputedStyle(picture).opacity;
const box = id => doc.getElementById(id).getBoundingClientRect();
const webgl = !!doc.createElement("canvas").getContext("webgl2");
const out = {
  silk: doc.body.hasAttribute("silk") && /^url\("file:.*\.jpg"\)$/.test(body.backgroundImage) && body.backgroundSize === "cover",
  star: picture.src.endsWith("star-ocean.png") && box("star").width > 200,
  alive: webgl ? await until(() => doc.querySelector("#supernova[shown]") && shown() === "0") : !doc.getElementById("supernova") && shown() === "1",
};
doc.querySelector(".step[data-step='hello'] .primary").click();
await wait(1800);
out.above = box("star").width < 200 && box("star").bottom <= box("pv").top + 2 && box("star").top > 0;
// The window follows a choice.
doc.querySelector('[data-value="top"]').click();
out.follows = doc.getElementById("pv").dataset.layout === "top";
Services.prefs.clearUserPref("sidebar.verticalTabs");
// Light: the picture's back.
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 0);
out.light = await until(() => !doc.getElementById("supernova") && shown() === "1");
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1);
for (const pref of ["aether.palette", "webgl.force-enabled"]) Services.prefs.clearUserPref(pref);
return { ok: Object.values(out).every(Boolean), webgl, ...out };
