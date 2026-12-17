// timeout: 120
// Frosted Glass, compact mode over the page, the page blurring itself under the sidebar
// (scripts/page-glass.mjs). A page zoomed in (Ctrl and +): its blur still lines up with the sidebar.
// A page pinch-zoomed in, where the page's own layer zooms too and can't line up: the sidebar falls
// back to its picture of the page (never sharp), and goes live again once it's zoomed back out. And
// in a split view, the pane under the sidebar is blurred while the one you're on, beside it, isn't.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement;
// (The bar that's hovering is marked while the page under it shows its own glass.)
const live = () => !!document.querySelector("#sidebar-container[aether-hover-live], #navigator-toolbox[aether-hover-live]");
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

// The screen as the graphics card last drew it (a few frames kept coming): a function giving the
// colour at a point, and one giving a row of them.
async function screen() {
  Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
  await wait(100);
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
  let url = null;
  for (const thread of profile.threads) {
    const { stringTable: strings, markers } = thread, at = markers.schema;
    for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") url = strings[m[at.data].url];
  }
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const scale = img.width / innerWidth;
  return {
    at: (x, y) => [...ctx.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data.slice(0, 3)],
    // Along a row through a red band: where the frost ends, and where the blur ends (from just
    // inside the page).
    edges: y => {
      const row = ctx.getImageData(0, Math.round(y * scale), img.width, 1).data;
      const frosted = x => Math.abs(row[x * 4] + row[x * 4 + 1] + row[x * 4 + 2] - 255) > 45;
      const blurred = x => row[x * 4] - row[x * 4 + 2] < 128;
      let frost = 0, blur = 0;
      for (let x = Math.round(26 * scale); x < img.width && frosted(x); x++) frost = x + 1;
      for (let x = Math.round(26 * scale); x < img.width && blurred(x); x++) blur = x + 1;
      return [Math.round(frost / scale), Math.round(blur / scale)];
    },
  };
}
const look = ([r, g, b]) => Math.abs(r - b) > 120 || Math.abs(g - b) > 120 ? "sharp" : Math.abs(r - b) < 60 && g < r - 30 ? "purple" : `${r},${g},${b}`;
const bands = "data:text/html," + encodeURIComponent("<body style='margin:0;height:400vh;background:repeating-linear-gradient(#f00 0 16px,#00f 16px 32px)'>");
const tab = gBrowser.addTrustedTab(bands);
gBrowser.selectedTab = tab;
const browser = tab.linkedBrowser;
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
move(2, innerHeight / 2); await wait(400); move(100, innerHeight / 2); await wait(900);
const sidebar = document.getElementById("sidebar-container");
const bar = sidebar.getBoundingClientRect();
// The middle of a red band low in the sidebar, at the page's zoom.
const redRow = zoom => {
  const b = browser.getBoundingClientRect();
  return b.top + zoom * (32 * Math.floor((bar.top + bar.height * 0.7 - b.top) / zoom / 32) + 8);
};
const out = {};

// Zoomed in.
FullZoom.setZoom(1.5, browser);
await wait(1200);
let s = await screen();
const [frost, blur] = s.edges(redRow(1.5));
out.zoomed = { zoom: browser.fullZoom, live: live(), frost, blur, under: look(s.at(bar.left + bar.width / 2, redRow(1.5))) };
FullZoom.setZoom(1, browser);
await wait(1000);

// Pinch-zoomed in, then out.
const pinch = scale => browser.messageManager.loadFrameScript("data:," + encodeURIComponent(`content.windowUtils.setResolutionAndScaleTo(${scale});`), false);
pinch(2);
await wait(1500);
s = await screen();
out.pinched = { live: live(), picture: root.hasAttribute("aether-hover-backdrop"), under: look(s.at(bar.left + bar.width / 2, bar.top + bar.height * 0.7)) };
pinch(1);
await wait(1500);
out.unpinched = { live: live() };

// A split view, the pane beside the sidebar's chosen.
const other = gBrowser.addTrustedTab(bands);
gBrowser.addTabSplitView([tab, other]);
gBrowser.selectedTab = other;
await wait(1500);
const left = tab.linkedBrowser.getBoundingClientRect(), right = other.linkedBrowser.getBoundingClientRect();
s = await screen();
const y = left.top + 32 * Math.floor((bar.top + bar.height * 0.7 - left.top) / 32) + 8;
out.split = { live: live(), rightIsBeside: right.left >= bar.right - 1, underSidebar: look(s.at(bar.left + bar.width / 2, y)), rightPane: look(s.at(right.left + 40, y)) };
move(innerWidth / 2, innerHeight / 2);
await wait(1200);

const ok = out.zoomed.zoom === 1.5 && out.zoomed.live && out.zoomed.under === "purple" && Math.abs(out.zoomed.frost - out.zoomed.blur) <= 8
  && !out.pinched.live && out.pinched.picture && out.pinched.under !== "sharp" && out.unpinched.live
  && out.split.live && out.split.rightIsBeside && out.split.underSidebar === "purple" && out.split.rightPane === "sharp";
return { ok, ...out };
