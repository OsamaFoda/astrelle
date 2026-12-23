// A tab loading shows the star in the theme's colour gathering light: pale at first, then the
// star lit up with a glow of the theme's colour fading in over it, then shimmering, on the graphics
// card; once loaded in the background, its burst is a soft puff of light in the theme's colour that
// the star melts into and the site's icon comes from. (The lightning, and the whole supernova on the
// tab you're on: tab-loading-supernova.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.palette", "ocean");
const tab = gBrowser.addTab("about:robots", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
await wait(1500);
tab.setAttribute("busy", "");
await wait(400);
const throbber = tab.querySelector(".tab-throbber");
const pale = getComputedStyle(throbber, "::before").backgroundImage;
const lit = getComputedStyle(throbber, "::after").backgroundImage;
const charging = throbber.getAnimations({ subtree: true });
const out = {
  star: pale.includes("star-ocean.png") && lit.includes("star-lit-ocean.png") && lit.includes("radial-gradient"),
  charges: ["aether-charge", "aether-charged"].every(name => charging.some(a => a.animationName === name)),
  onCard: charging.filter(a => a.playState === "running").every(a => a.isRunningOnCompositor),
};
charging.find(a => a.animationName === "aether-charge").currentTime = 0;
out.startsPale = getComputedStyle(throbber, "::after").opacity === "0";
tab.removeAttribute("busy");
tab.setAttribute("bursting", "");
await wait(30);
const burst = getComputedStyle(tab.querySelector(".tab-loading-burst"), "::before");
const going = getComputedStyle(tab.querySelector(".tab-loading-burst"), "::after");
out.puff = burst.backgroundImage.includes("radial-gradient") && burst.animationName === "aether-puff" && burst.animationDuration === going.animationDuration;
out.melts = going.backgroundImage.includes("star-lit-ocean.png") && getComputedStyle(tab.querySelector(".tab-icon-image")).animationName === "aether-icon-comes";
// Centred on the star, in a tab's row and in a pinned tile: its middle where the icon's is.
const centred = t => {
  const el = t.querySelector(".tab-loading-burst"), b = el.getBoundingClientRect(), st = getComputedStyle(el, "::before");
  const icon = t.querySelector(".tab-icon-image").getBoundingClientRect();
  const x = b.left + parseFloat(st.left) + parseFloat(st.marginLeft) + parseFloat(st.width) / 2;
  const y = b.top + parseFloat(st.top) + parseFloat(st.marginTop) + parseFloat(st.height) / 2;
  return Math.abs(x - (icon.left + icon.width / 2)) <= 1.5 && Math.abs(y - (icon.top + icon.height / 2)) <= 1.5 && st.width === st.height;
};
out.centredInRow = centred(tab);
await wait(900);
out.over = !tab.hasAttribute("bursting"); // (Firefox ends it as its animation ends)
gBrowser.pinTab(tab);
await wait(800);
tab.setAttribute("bursting", "");
await wait(30);
out.centredPinned = centred(tab);
Services.prefs.clearUserPref("aether.palette");
return { ok: Object.values(out).every(Boolean), ...out };
