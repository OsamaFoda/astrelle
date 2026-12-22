// timeout: 60
// Frosted Glass, compact mode's sidebar hovering over a New Tab page: with Supernova it's clear, so
// Supernova plays on behind it, sharp (scripts/page-glass.mjs); with another wallpaper it's frosted as
// over any page.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement;
const live = () => !!document.querySelector("#sidebar-container[aether-hover-live]");
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

// What's on the screen, as the graphics card drew it, frame by frame while `during` runs (a few
// more after, kept coming): each a function giving the colour at a point.
async function frames(during) {
  Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
  await wait(100);
  if (during) await during();
  const ping = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
  ping.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;z-index:2147483647;background:#000";
  root.append(ping);
  for (let i = 0; i < 4; i++) {
    ping.style.opacity = i % 2 ? "1" : "0.99";
    await wait(40);
  }
  ping.remove();
  const profile = await Services.profiler.getProfileDataAsync();
  Services.profiler.StopProfiler();
  const list = [];
  for (const thread of profile.threads) {
    const { stringTable: strings, markers } = thread, at = markers.schema;
    for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [, url] of list) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const scale = img.width / innerWidth;
    out.push((x, y) => [...ctx.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data.slice(0, 3)]);
  }
  return out;
}
// Bands of red and blue on the page, 16 px tall: sharp, a point in the middle of one is pure; blurred,
// they mix.
const out = {};
for (const wallpaper of ["supernova", "silk"]) {
  Services.prefs.setStringPref("aether.wallpaper", wallpaper);
  BrowserCommands.openTab();
  await wait(2000);
  const doc = gBrowser.selectedBrowser.contentDocument;
  const bands = doc.createElement("div");
  bands.style.cssText = "position:fixed;inset:0;background:repeating-linear-gradient(#f00 0 16px,#00f 16px 32px)";
  doc.body.append(bands);
  move(700, 400);
  await wait(1200);
  move(1, 400);
  for (let i = 0; i < 40 && !live(); i++) await wait(100);
  await wait(900);
  const shots = await frames();
  const at = shots.at(-1), box = document.getElementById("sidebar-container").getBoundingClientRect();
  const top = gBrowser.selectedBrowser.getBoundingClientRect().top;
  // (Low in the sidebar, where it has nothing of its own, over a red band and the blue one next.)
  const spread = x => Math.max(...[0, 16].map(dy => {
    const [r, , b] = at(x, top + 32 * 13 + 8 + dy);
    return Math.abs(r - b);
  }));
  out[wallpaper] = { live: live(), under: spread(box.left + box.width / 2), beside: spread(box.right + 200) };
  move(700, 400);
  await wait(600);
  gBrowser.removeCurrentTab({ animate: false });
}
for (const pref of ["aether.liquidGlass", "aether.compactMode", "sidebar.verticalTabs", "aether.compactReveal", "aether.wallpaper"]) Services.prefs.clearUserPref(pref);
const { supernova, silk } = out;
return { ok: supernova.live && silk.live && supernova.under > 90 && silk.under < 50 && supernova.beside > 200 && silk.beside > 200, ...out };
