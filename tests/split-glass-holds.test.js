// timeout: 90
// Frosted Glass, compact mode's sidebar out over a split view whose pages change places
// (scripts/pane-stage.mjs): what's seen through it stays blurred on every frame, as pictures of the
// pages take over from them, on the way, and as the pages take over again. (For a while, the page
// showed sharp through it: glass blurs only what's composited with it, and a canvas that's drawn
// into, as the pictures' corners were, is composited by itself.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

// What's on the screen, frame by frame while `during` runs.
async function frames(during) {
  Services.profiler.StartProfiler(1 << 23, 1, ["screenshots", "nostacksampling"], ["GeckoMain", "Compositor", "Renderer"]);
  await wait(100);
  await during();
  const profile = await Services.profiler.getProfileDataAsync();
  Services.profiler.StopProfiler();
  const list = [];
  for (const thread of profile.threads) {
    const { stringTable: strings, markers } = thread, at = markers.schema;
    for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
  }
  const out = [];
  for (const [, url] of list.sort((a, b) => a[0] - b[0])) {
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
// Bands 16 px tall, red and blue: pure where sharp, mixed where blurred.
const sharp = ([r, , b]) => Math.abs(r - b) > 100;
const bands = "data:text/html," + encodeURIComponent('<title>Bands</title><body style="margin:0;height:300vh;background:repeating-linear-gradient(#f00 0 16px,#00f 16px 32px)">');
const add = () => gBrowser.addTrustedTab(bands);
const [a, b, c] = [add(), add(), add()];
gBrowser.selectedTab = a;
await wait(1200);
const sv = gBrowser.addTabSplitView([a, b]);
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
const sidebar = document.getElementById("sidebar-container");
const over = () => move(100, innerHeight / 2);
for (let i = 0; i < 4 && sidebar.getBoundingClientRect().left < 0; i++) {
  move(2, innerHeight / 2);
  await wait(400);
  over();
  await wait(900);
}
const { stage, addToSplit } = window.aetherSplitView;
const bar = sidebar.getBoundingClientRect(), page = a.linkedBrowser.getBoundingClientRect();
const y = page.top + 32 * Math.floor((bar.top + bar.height * 0.75 - page.top) / 32) + 8;
const under = bar.left + bar.width / 2, beside = bar.right + 60;
const out = { sidebar: Math.round(bar.left) };
const trip = async act => {
  over();
  let staged = false;
  const seen = await frames(async () => {
    act();
    for (let i = 0; i < 100 && (i < 12 || stage.busy); i++) {
      staged ||= !!document.getElementById("aether-stage");
      await wait(16);
    }
    await wait(120);
  });
  // (The page itself is sharp beside the sidebar all along: it's what's looked at. All down a band's
  // height: the pages grow and shrink a little on their way, and the bands move past any one place.)
  const sharpAt = (f, x) => [0, 4, 8, 12, 16, 20, 24, 28].some(by => sharp(f(x, y - 8 + by)));
  return { staged, frames: seen.length, sharp: seen.filter(f => sharpAt(f, under)).length, beside: seen.filter(f => sharpAt(f, beside)).length };
};
out.added = await trip(() => addToSplit(sv, c));
await wait(400);
out.closed = await trip(() => gBrowser.removeTab(b, { animate: true }));
const good = t => t.staged && t.frames > 3 && t.sharp === 0 && t.beside >= t.frames * 0.9;
return { ok: out.sidebar >= 0 && good(out.added) && good(out.closed), ...out };
