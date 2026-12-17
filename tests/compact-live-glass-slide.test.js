// timeout: 90
// Frosted Glass, compact mode over the page: as the sidebar slides in and away, the page's own glass
// under it (scripts/page-glass.mjs) slides with it, frame by frame on the screen: where its blur
// ends is where the sidebar's frost ends, never trailing it by more than a few pixels (the page
// replays the sidebar's slide from the moment it started, and the graphics card moves both). And
// once it's gone, nothing of the blur is left behind.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(1500);
// Bands of red and blue, 32 px tall: along a row through the middle of a red one, a point is pure
// red where it's sharp and purple where it's blurred, and brighter or darker where the frost is.
const page = "data:text/html," + encodeURIComponent("<body style='margin:0;height:300vh;background:repeating-linear-gradient(#f00 0 32px,#00f 32px 64px)'>");
gBrowser.selectedTab = gBrowser.addTrustedTab(page);
await wait(1500);
const browser = gBrowser.selectedBrowser;

// Each frame the graphics card drew while the sidebar slid: where its frost ends, and where the
// blur ends, along the row.
async function slide(to) {
  Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
  await wait(150);
  move(to, innerHeight / 2);
  await wait(900);
  const profile = await Services.profiler.getProfileDataAsync();
  Services.profiler.StopProfiler();
  const list = [];
  for (const thread of profile.threads) {
    const { stringTable: strings, markers } = thread, at = markers.schema;
    for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const b = browser.getBoundingClientRect();
  const y = b.top + 64 * Math.floor((innerHeight * 0.62 - b.top) / 64) + 16;
  const edges = [];
  for (const [, url] of list) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    c.width = img.width;
    c.height = 1;
    const scale = img.width / innerWidth;
    c.getContext("2d").drawImage(img, 0, Math.round(y * scale), img.width, 1, 0, 0, img.width, 1);
    const row = c.getContext("2d").getImageData(0, 0, img.width, 1).data;
    // The page is red, blue and their blends (sharp or blurred): no green, adding up to full red.
    // The sidebar's frost is brighter or darker than that, and its words and icons have green in
    // them (grey text adds up the same).
    const frosted = x => Math.abs(row[x * 4] + row[x * 4 + 1] + row[x * 4 + 2] - 255) > 45 || row[x * 4 + 1] >= 16;
    const blurred = x => row[x * 4] - row[x * 4 + 2] < 128;
    // (From a little inside the page: at its very edge, a frame as the slide starts or settles can
    // show one column of pixels less blurred, where the blur meets the page's edge.)
    const from = Math.round(26 * scale);
    let frost = 0, blur = 0;
    for (let x = from; x < img.width && frosted(x); x++) frost = x + 1;
    for (let x = from; x < img.width && blurred(x); x++) blur = x + 1;
    edges.push([Math.round(frost / scale), Math.round(blur / scale)]);
  }
  return edges;
}
const out = { slides: [] };
let worst = 0, left = 0;
for (let i = 0; i < 2; i++) {
  move(innerWidth / 2, innerHeight / 2);
  await wait(1200);
  const coming = await slide(2);
  move(100, innerHeight / 2);
  await wait(600);
  const going = await slide(innerWidth / 2);
  for (const [frost, blur] of [...coming, ...going]) worst = Math.max(worst, Math.abs(frost - blur));
  left = Math.max(left, going.at(-1)[1]);
  out.slides.push({ in: coming.map(e => e.join("/")).join(" "), away: going.map(e => e.join("/")).join(" ") });
}
out.worstApart = worst; // px, frost edge to blur edge, in any frame
out.blurLeftBehind = left; // px, once it's gone
return { ok: worst <= 12 && left === 0 && out.slides.every(s => s.in.includes("/")), ...out };
