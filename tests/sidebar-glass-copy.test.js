// timeout: 60
// Frosted Glass over a picture: the sidebar shows the wallpaper already blurred (a copy made once,
// scripts/wallpaper.mjs) instead of blurring it live, which made it flash unfrosted for a moment on a
// big screen whenever anything in it changed (a new tab). Until the copy is ready, it blurs live.
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement;
const side = document.getElementById("sidebar-container");
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.background", "wallpaper");
Services.prefs.setStringPref("aether.wallpaper", "astrelle");
for (let i = 0; i < 120 && !root.hasAttribute("aether-wallpaper-glass"); i++) await wait(250);
const ready = root.hasAttribute("aether-wallpaper-glass");
const glass = root.style.getPropertyValue("--aether-wallpaper-glass");
const withCopy = { backdrop: getComputedStyle(side).backdropFilter, usesCopy: getComputedStyle(side).backgroundImage.includes(glass.match(/[0-9a-f]{40}\.jpg/)?.[0] ?? "none") };
root.removeAttribute("aether-wallpaper-glass"); // as before the copy is made
await wait(100);
const beforeCopy = getComputedStyle(side).backdropFilter;
root.setAttribute("aether-wallpaper-glass", "");
for (const p of ["aether.liquidGlass", "aether.background", "aether.wallpaper"]) Services.prefs.clearUserPref(p);
const ok = ready && withCopy.backdrop === "none" && withCopy.usesCopy && beforeCopy.startsWith("blur");
return { ok, ready, withCopy, beforeCopy };
