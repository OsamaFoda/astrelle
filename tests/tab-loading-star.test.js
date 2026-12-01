// A tab loading shows the star in the theme's colour charging up and cooling down, with its glow,
// on the graphics card; once loaded, its burst is a supernova (a white core in the theme's colour).
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.palette", "ocean");
const tab = gBrowser.addTab("about:robots", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
await wait(1500);
tab.setAttribute("busy", "");
await wait(400);
const throbber = tab.querySelector(".tab-throbber");
const star = getComputedStyle(throbber, "::before").backgroundImage;
const charging = throbber.getAnimations({ subtree: true });
const out = {
  star: star.includes("star-ocean.png"),
  charges: charging.map(a => a.animationName).sort().join() === "aether-charge,aether-charge-glow",
  onCard: charging.every(a => a.isRunningOnCompositor),
};
tab.removeAttribute("busy");
tab.setAttribute("bursting", "");
await wait(30);
const burst = getComputedStyle(tab.querySelector(".tab-loading-burst"), "::before");
out.supernova = burst.backgroundImage.includes("radial-gradient") && burst.backgroundImage.includes("rgb(255, 255, 255)") && burst.animationName === "aether-supernova";
Services.prefs.clearUserPref("aether.palette");
return { ok: Object.values(out).every(Boolean), ...out };
