// dark
// In dark mode the welcome page is Astrelle's Silk in the colour theme's colour, over the whole
// window, and on its first step the star floats over it, the card's glass gone; the next step has
// its card back.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.palette", "ocean");
const tab = gBrowser.selectedTab = gBrowser.addTrustedTab("chrome://aether/content/welcome/welcome.html");
await wait(4000);
const doc = tab.linkedBrowser.contentDocument, win = tab.linkedBrowser.contentWindow;
const body = win.getComputedStyle(doc.body);
const art = () => win.getComputedStyle(doc.querySelector(".art")).backgroundColor;
const out = {
  silk: doc.body.hasAttribute("silk") && /^url\("file:.*\.jpg"\)$/.test(body.backgroundImage) && body.backgroundSize === "cover",
  star: doc.getElementById("hero").src.endsWith("star-ocean.png") && doc.getElementById("hero").getBoundingClientRect().width > 200,
  cardGone: art() === "rgba(0, 0, 0, 0)",
};
doc.querySelector(".step[data-step='hello'] .primary, .step .primary")?.click();
await wait(1500);
out.cardBack = art() !== "rgba(0, 0, 0, 0)";
Services.prefs.clearUserPref("aether.palette");
return { ok: Object.values(out).every(Boolean), ...out };
