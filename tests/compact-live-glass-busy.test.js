// timeout: 90
// Frosted Glass, compact mode over the page, the page blurring itself under the sidebar
// (scripts/page-glass.mjs): a page busy (its scripts holding it up for most of a second) as the
// sidebar leaves can't hear in time to slide its blur away with it, so the sidebar waits for it,
// held out, and leaves once it has heard, the two together. At no frame is the page's blur left
// where the sidebar has gone.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement;
// (The bar that's hovering is marked while the page under it shows its own glass.)
const live = () => !!document.querySelector("#sidebar-container[aether-hover-live], #navigator-toolbox[aether-hover-live]");
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(1500);
const page = "data:text/html," + encodeURIComponent("<body style='margin:0;height:300vh;background:repeating-linear-gradient(#f00 0 32px,#00f 32px 64px)'>");
gBrowser.selectedTab = gBrowser.addTrustedTab(page);
await wait(1500);
const browser = gBrowser.selectedBrowser;
// The page held up for 700 ms, as its own scripts would.
browser.messageManager.loadFrameScript("data:," + encodeURIComponent(`addMessageListener("test-busy", () => {
  const start = content.performance.now();
  while (content.performance.now() - start < 700);
});`), false);
move(innerWidth / 2, innerHeight / 2);
await wait(1200);
move(2, innerHeight / 2); await wait(400); move(100, innerHeight / 2); await wait(900);
const out = { live: live() };

let held = false;
const watch = new MutationObserver(() => held ||= root.hasAttribute("aether-hold"));
watch.observe(root, { attributes: true, attributeFilter: ["aether-hold"] });
Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
await wait(150);
browser.messageManager.sendAsyncMessage("test-busy");
await wait(30);
move(innerWidth / 2, innerHeight / 2);
await wait(1800);
watch.disconnect();
const profile = await Services.profiler.getProfileDataAsync();
Services.profiler.StopProfiler();
out.held = held;
out.gone = document.getElementById("sidebar-container").getBoundingClientRect().right <= 0;

// Every frame: where the sidebar's frost ends and where the blur ends, along a row through a red band.
const list = [];
for (const thread of profile.threads) {
  const { stringTable: strings, markers } = thread, at = markers.schema;
  for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
}
list.sort((a, b) => a[0] - b[0]);
const b = browser.getBoundingClientRect();
const y = b.top + 64 * Math.floor((innerHeight * 0.62 - b.top) / 64) + 16;
let worst = 0, last = null;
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
  const frosted = x => Math.abs(row[x * 4] + row[x * 4 + 1] + row[x * 4 + 2] - 255) > 45;
  const blurred = x => row[x * 4] - row[x * 4 + 2] < 128;
  let frost = 0, blur = 0;
  for (let x = Math.round(26 * scale); x < img.width && frosted(x); x++) frost = x + 1;
  for (let x = Math.round(26 * scale); x < img.width && blurred(x); x++) blur = x + 1;
  // (The blur only ever where the frost is: a blur reaching past it is what would be left behind.)
  worst = Math.max(worst, Math.round((blur - frost) / scale));
  last = Math.round(blur / scale);
}
out.frames = list.length;
out.blurPastFrost = worst; // px, at most, in any frame
out.blurAtEnd = last;
return { ok: out.live && out.held && out.gone && out.frames > 10 && out.blurPastFrost <= 12 && out.blurAtEnd === 0, ...out };
