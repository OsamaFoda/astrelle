// timeout: 90
// Frosted Glass, compact mode over the page, live (scripts/page-glass.mjs): the sidebar coming in
// shows the page as it is now, from its first frame, never a picture of it from before. (Its picture
// is taken as it goes; over a playing video that's a different frame by the time it comes again,
// and it flashed as the sidebar came in.) The page here is blue while the sidebar's out and as it
// goes, then turns red while it's away: as it comes again, frame by frame on the screen, nowhere
// under it is blue. (Over a page too busy to have its glass ready in time, its scripts holding it
// up, the picture still covers the sidebar's first frames: better than the page sharp under it.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(1500);
gBrowser.selectedTab = gBrowser.addTrustedTab("data:text/html,<body style='margin:0;height:100vh;background:%2300f'>");
await wait(1500);
const browser = gBrowser.selectedBrowser;
// (Each time the sidebar's picture is called on to cover its first frames.)
const sidebar = document.getElementById("sidebar-container");
const bridged = [];
new MutationObserver(() => sidebar.hasAttribute("aether-hover-bridge") && bridged.push(performance.now())).observe(sidebar, { attributes: true, attributeFilter: ["aether-hover-bridge"] });
// Out, live, and away again (its picture taken as it goes: blue).
move(innerWidth / 2, innerHeight / 2);
await wait(800);
move(2, innerHeight / 2);
await wait(1200);
const wasLive = document.getElementById("sidebar-container").hasAttribute("aether-hover-live");
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
// Red now.
browser.messageManager.loadFrameScript("data:,content.document.body.style.background='%23f00'", false);
await wait(800);
// Coming again: each frame on the screen, along a row through the sidebar's middle.
const bridgedBefore = bridged.length;
Services.profiler.StartProfiler(1 << 23, 1, ["screenshots"], ["GeckoMain", "Compositor", "Renderer"]);
await wait(150);
move(2, innerHeight / 2);
await wait(900);
const profile = await Services.profiler.getProfileDataAsync();
Services.profiler.StopProfiler();
const list = [];
for (const thread of profile.threads) {
  const { stringTable: strings, markers } = thread, at = markers.schema;
  for (const m of markers.data) if (strings[m[at.name]] === "CompositorScreenshot") list.push([m[at.startTime], strings[m[at.data].url]]);
}
list.sort((a, b) => a[0] - b[0]);
const y = Math.round(innerHeight * 0.62);
let blueFrames = 0, frames = 0, reddest = 0;
for (const [, url] of list) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  c.width = img.width;
  c.height = 1;
  const scale = img.width / innerWidth;
  c.getContext("2d").drawImage(img, 0, Math.round(y * scale), img.width, 1, 0, 0, img.width, 1);
  const row = c.getContext("2d").getImageData(0, 0, Math.round(240 * scale), 1).data;
  frames++;
  // (From a little in from the edge.)
  let blue = false;
  for (let x = Math.round(26 * scale); x < row.length / 4; x++) {
    const [r, , b] = row.slice(x * 4, x * 4 + 3);
    if (b > r + 24) blue = true;
    reddest = Math.max(reddest, r - b);
  }
  if (blue) blueFrames++;
}
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
// The page busy (held up for 700 ms, as its own scripts would) as the sidebar comes: its picture.
const idleBridged = bridged.length - bridgedBefore;
browser.messageManager.loadFrameScript("data:," + encodeURIComponent(`addMessageListener("test-busy", () => {
  const start = content.performance.now();
  while (content.performance.now() - start < 700);
});`), false);
await wait(300);
browser.messageManager.sendAsyncMessage("test-busy");
move(2, innerHeight / 2);
await wait(1500);
const busyBridged = bridged.length - bridgedBefore > idleBridged;
const liveAfter = sidebar.hasAttribute("aether-hover-live");
move(innerWidth / 2, innerHeight / 2);
await wait(800);
return { ok: wasLive && frames > 3 && blueFrames === 0 && reddest > 100 && idleBridged === 0 && busyBridged && liveAfter, wasLive, frames, blueFrames, reddest, idleBridged, busyBridged, liveAfter };
