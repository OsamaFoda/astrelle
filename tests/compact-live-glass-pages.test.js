// timeout: 120
// Frosted Glass, compact mode over the page, the page blurring itself under the sidebar
// (scripts/page-glass.mjs), from page to page. Another tab chosen while the sidebar is out: its page
// is blurred under the sidebar as soon as it shows (and no frame of it sharp there meanwhile); back
// on the first tab with the sidebar gone, nothing of its old blur is left. Another page loading in
// the tab while it's out: blurred too. And going back to a page Firefox kept as it was (to show it
// again at once), with the sidebar gone: it isn't brought back with its blur.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement;
// (The bar that's hovering is marked while the page under it shows its own glass.)
const live = () => !!document.querySelector("#sidebar-container[aether-hover-live], #navigator-toolbox[aether-hover-live]");
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");

// What's on the screen, frame by frame while `during` runs (and a few after).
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
// Bands 16 px tall, red and blue (or green and blue): pure where sharp, mixed where blurred.
const look = ([r, g, b]) => Math.abs(r - b) > 120 || Math.abs(g - b) > 120 ? "sharp"
  : Math.abs(r - b) < 50 && g < r - 40 ? "purple" : Math.abs(g - b) < 50 && r < g - 40 ? "teal" : `${r},${g},${b}`;
const bands = colour => "data:text/html," + encodeURIComponent(`<title>${colour}</title><body style="margin:0;height:300vh;background:repeating-linear-gradient(${colour} 0 16px,#00f 16px 32px)">`);
const loaded = browser => new Promise(resolve => {
  const listener = {
    onStateChange(where, progress, request, flags) {
      if (where === browser && progress.isTopLevel && flags & Ci.nsIWebProgressListener.STATE_STOP) {
        gBrowser.removeTabsProgressListener(listener);
        resolve();
      }
    },
  };
  gBrowser.addTabsProgressListener(listener);
});

const red = gBrowser.addTrustedTab(bands("#f00"));
const green = gBrowser.addTrustedTab(bands("#0f0"));
gBrowser.selectedTab = red;
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
const sidebar = document.getElementById("sidebar-container");
// (Seen to be out, and away: on a busy computer the mouse could be past the edge before it had come.)
const reveal = async () => {
  for (let i = 0; i < 5 && (!i || sidebar.getBoundingClientRect().left < 0); i++) {
    move(innerWidth / 2, innerHeight / 2);
    move(2, innerHeight / 2);
    await wait(400);
    move(100, innerHeight / 2);
    await wait(900);
  }
};
const hide = async () => {
  for (let i = 0; i < 5 && (!i || sidebar.getBoundingClientRect().right > 0); i++) {
    move(innerWidth / 2, innerHeight / 2);
    await wait(1300);
  }
};
await reveal();
const bar = sidebar.getBoundingClientRect(), b = red.linkedBrowser.getBoundingClientRect();
const y = b.top + 32 * Math.floor((bar.top + bar.height * 0.7 - b.top) / 32) + 8;
const under = bar.left + bar.width / 2, beside = bar.right + 100;
const out = {};

// Another tab, the sidebar out.
let seen = await frames(async () => {
  gBrowser.selectedTab = green;
  await wait(500);
});
let first = seen.findIndex(f => f(beside, y)[1] > 200);
const after = seen.slice(first).map(f => look(f(under, y)));
out.otherTab = { live: live(), sharpFrames: after.filter(s => s === "sharp").length, blurredBy: after.indexOf("teal"), last: after.at(-1) };

// Back on the first, the sidebar gone: nothing of its blur left.
await hide();
gBrowser.selectedTab = red;
await wait(600);
let shot = (await frames()).at(-1);
out.backWithoutIt = look(shot(under, y));

// Another page in the tab, the sidebar out.
await reveal();
const browser = red.linkedBrowser;
seen = await frames(async () => {
  const done = loaded(browser);
  browser.fixupAndLoadURIString(bands("#0f0") + encodeURIComponent("<!-- another -->"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
  await done;
  await wait(600);
});
first = seen.findIndex(f => f(beside, y)[1] > 200);
const loading = seen.slice(first).map(f => look(f(under, y)));
shot = seen.at(-1);
out.newPage = { live: live(), sharpFrames: loading.filter(s => s === "sharp").length, under: look(shot(under, y)), beside: look(shot(beside, y)) };

// Back to the first page, kept as it was, with the sidebar gone.
await hide();
const back = loaded(browser);
browser.goBack();
await back;
await wait(600);
shot = (await frames()).at(-1);
out.wentBack = { red: shot(beside, y)[0] > 200, under: look(shot(under, y)) };

const ok = out.otherTab.live && out.otherTab.sharpFrames === 0 && out.otherTab.blurredBy >= 0 && out.otherTab.blurredBy <= 2 && out.otherTab.last === "teal"
  && out.backWithoutIt === "sharp" && out.newPage.live && out.newPage.sharpFrames === 0 && out.newPage.under === "teal" && out.newPage.beside === "sharp"
  && out.wentBack.red && out.wentBack.under === "sharp";
return { ok, ...out };
