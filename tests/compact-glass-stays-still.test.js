// timeout: 60
// In compact mode with Frosted Glass over a wallpaper, the sidebar slides in over a wallpaper that
// stays still: one spot on the screen shows the same frosted glass all through the slide, rather
// than the wallpaper sliding in with the sidebar and jumping back as it stops.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.wallpaper", "astrelle-calm");
Services.prefs.setStringPref("aether.compactReveal", "push");
Services.prefs.setBoolPref("aether.compactMode", true);
const root = document.documentElement;
for (let i = 0; i < 60 && !root.hasAttribute("aether-wallpaper-glass"); i++) await wait(250);
await wait(1000);
root.setAttribute("aether-hold", "");
await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const sliding = document.getAnimations().filter(a => a.effect?.target?.id === "sidebar-container");
sliding.forEach(a => a.pause());
const end = Math.max(...sliding.map(a => a.effect.getComputedTiming().endTime));
const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
canvas.width = canvas.height = 1;
const ctx = canvas.getContext("2d");
const seen = [];
for (const f of [0.3, 0.5, 0.7, 1]) {
  sliding.forEach(a => (a.currentTime = end * f));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  ctx.drawWindow(window, 40, 560, 1, 1, "black", 0);
  seen.push([...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]);
}
const still = seen.every(c => c.every((v, i) => Math.abs(v - seen.at(-1)[i]) <= 3));
root.removeAttribute("aether-hold");
["aether.liquidGlass", "aether.wallpaper", "aether.compactReveal", "aether.compactMode"].forEach(p => Services.prefs.clearUserPref(p));
return { ok: sliding.length > 0 && still, seen: seen.map(c => c.join(",")) };
