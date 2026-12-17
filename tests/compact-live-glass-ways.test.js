// timeout: 150
// Frosted Glass, compact mode over the page, the page blurring itself under the bar
// (scripts/page-glass.mjs), every way the bar comes: the toolbar with tabs on top, the sidebar with
// motion reduced (it fades in and out in place), and the sidebar in a right-to-left language (it
// comes from the right). Each time, on the screen, frame by frame: the blur is only ever under the
// bar's frost, coming in and going (none on the page before it comes, as when a right-to-left
// sidebar, hidden past the right edge, was taken to be out), the bar is live at rest, and once
// it's gone nothing of the blur is left.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

async function way(name) {
  const topBar = name === "top";
  if (name === "reduced") Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
  if (name === "right to left") {
    Services.locale.availableLocales = ["en-US", "ar"];
    Services.locale.requestedLocales = ["ar"];
    document.documentElement.dir = "rtl";
  }
  Services.prefs.setBoolPref("sidebar.verticalTabs", !topBar);
  Services.prefs.setBoolPref("aether.compactMode", true);
  await wait(1500);
  // Bands of red and blue across the bar's way (stripes, for the toolbar): a line through the middle
  // of a red one is pure red where it's sharp, purple where it's blurred, brighter or darker where
  // the frost is.
  const bands = topBar ? "repeating-linear-gradient(90deg,#f00 0 32px,#00f 32px 64px)" : "repeating-linear-gradient(#f00 0 32px,#00f 32px 64px)";
  const tab = gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(`<title>${name}</title><body style='margin:0;height:300vh;background:${bands}'>`));
  gBrowser.selectedTab = tab;
  await wait(1500);
  const rtl = name === "right to left";
  const edge = topBar ? [innerWidth / 2, 2] : rtl ? [innerWidth - 2, innerHeight / 2] : [2, innerHeight / 2];
  const on = topBar ? [innerWidth / 2, 40] : rtl ? [innerWidth - 100, innerHeight / 2] : [100, innerHeight / 2];
  const away = [innerWidth / 2, innerHeight / 2];
  // The page is red, blue and their blends (sharp or blurred): no green, adding up to full red. The
  // bar's frost is brighter or darker than that, and its words and icons have green in them (grey
  // text adds up the same, and on a machine with other fonts it can be where the line runs).
  const pageColour = p => Math.abs(p[0] + p[1] + p[2] - 255) <= 45 && p[1] < 16;
  // Frame by frame while `run` runs: how far from the window's edge the frost reaches, and the blur.
  const frames = async run => {
    Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
    await wait(120);
    await run();
    const profile = await Services.profiler.getProfileDataAsync();
    Services.profiler.StopProfiler();
    const list = [];
    for (const thread of profile.threads) {
      const { stringTable: strings, markers } = thread, at = markers.schema;
      for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const b = tab.linkedBrowser.getBoundingClientRect();
    const line = [];
    if (topBar) {
      const x = b.left + 64 * Math.floor((innerWidth / 2 - b.left) / 64) + 16;
      for (let y = 30; y < innerHeight - 10; y += 2) line.push([x, y]);
    } else {
      const y = b.top + 64 * Math.floor((innerHeight * 0.62 - b.top) / 64) + 16;
      for (let d = 30; d < innerWidth - 10; d += 2) line.push([rtl ? innerWidth - d : d, y]);
    }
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
      const at = ([x, y]) => ctx.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data;
      let frost = 0, blur = 0;
      for (let i = 0; i < line.length; i++) {
        if (!pageColour(at(line[i]))) frost = i + 1;
        else break;
      }
      for (let i = 0; i < line.length; i++) {
        const p = at(line[i]);
        if (p[0] - p[2] < 128) blur = i + 1;
        else break;
      }
      out.push([frost * 2, blur * 2]);
    }
    return out;
  };
  move(...away);
  await wait(1200);
  const coming = await frames(async () => {
    move(...edge);
    await wait(500);
  });
  move(...on);
  await wait(900);
  const live = !!document.querySelector("#sidebar-container[aether-hover-live], #navigator-toolbox[aether-hover-live]");
  const going = await frames(async () => {
    move(...away);
    await wait(name === "reduced" ? 900 : 700);
  });
  await wait(600);
  gBrowser.removeTab(tab);
  Services.prefs.setBoolPref("aether.compactMode", false);
  Services.prefs.clearUserPref("ui.prefersReducedMotion");
  await wait(600);
  // (Within 8 px: the bar's rim and shadow, measured as frost, aren't quite where its glass ends.)
  const pastFrost = list => Math.max(...list.map(([frost, blur]) => blur - frost));
  return { live, rest: coming.at(-1).join("/"), blurPastFrost: Math.max(pastFrost(coming), pastFrost(going)), leftBehind: going.at(-1)[1] };
}
const out = {};
for (const name of ["top", "reduced", "right to left"]) out[name] = await way(name);
const ok = Object.values(out).every(w => w.live && w.blurPastFrost <= 8 && w.leftBehind === 0);
return { ok, ...out };
