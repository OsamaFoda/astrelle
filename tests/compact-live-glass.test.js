// timeout: 90
// Frosted Glass, compact mode over the page: the page under the sidebar blurs itself, live
// (scripts/page-glass.mjs). On the screen (the graphics card's own pictures of the window): blurred
// under the sidebar and sharp beside it; the page scrolled, what's under the sidebar changes in the
// same frame as the rest of it, not a moment later; and the sidebar gone, sharp again, nothing left
// behind. No pictures of the page are taken while it's out. The page can't see any of it: nothing
// added to it, no animations in it, nothing of it where the sidebar is. With tabs on top, the
// toolbar over the page's top edge is the same.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
const root = document.documentElement;
// (The bar that's hovering is marked while the page under it shows its own glass.)
const live = () => !!document.querySelector("#sidebar-container[aether-hover-live], #navigator-toolbox[aether-hover-live]");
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
// The page is bands of red and blue (further down, green and blue), each 16 px tall: sharp, a point
// in the middle of one is pure; blurred, they mix (purple, or teal), whatever the frost on top.
const look = ([r, g, b]) => Math.abs(r - b) > 120 || Math.abs(g - b) > 120 ? "sharp"
  : Math.abs(r - b) < 50 && g < r - 40 ? "purple" : Math.abs(g - b) < 50 && r < g - 40 ? "teal" : `${r},${g},${b}`;
const page = "data:text/html," + encodeURIComponent(`<body style="margin:0">
  <div style="height:2048px;background:repeating-linear-gradient(#f00 0 16px,#00f 16px 32px)"></div>
  <div style="height:2048px;background:repeating-linear-gradient(#0f0 0 16px,#00f 16px 32px)"></div>
  <script>
    let changes = 0;
    new MutationObserver(list => changes += list.length).observe(document, { subtree: true, childList: true, attributes: true });
    const all = document.querySelectorAll("*").length;
    window.report = (x, y) => JSON.stringify({ changes, added: document.querySelectorAll("*").length - all,
      animations: document.getAnimations().length, at: document.elementsFromPoint(x, y).map(e => e.localName) });
  </script>`);
const tab = gBrowser.addTrustedTab(page);
gBrowser.selectedTab = tab;
const browser = tab.linkedBrowser;
// Asks the page (as a script of its own would run there).
const inPage = code => new Promise(resolve => {
  const name = "test-" + Math.random();
  browser.messageManager.addMessageListener(name, function heard(m) {
    browser.messageManager.removeMessageListener(name, heard);
    resolve(m.data);
  });
  browser.messageManager.loadFrameScript("data:," + encodeURIComponent(`sendAsyncMessage(${JSON.stringify(name)}, (() => { ${code} })())`), false);
});
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
const sidebar = document.getElementById("sidebar-container");
move(2, innerHeight / 2); await wait(400); move(100, innerHeight / 2); await wait(900);
const out = { live: live() };
const bar = sidebar.getBoundingClientRect(), b = browser.getBoundingClientRect();
// A band's middle low in the sidebar, where nothing's drawn on it.
const y = b.top + 32 * Math.floor((bar.top + bar.height * 0.7 - b.top) / 32) + 8;
const under = bar.left + bar.width / 2, beside = bar.right + 100;
let shot = (await frames()).at(-1);
out.out = { under: look(shot(under, y)), beside: look(shot(beside, y)) };

// No pictures of the page while it's out, as it scrolls under it.
const global = browser.browsingContext.currentWindowGlobal;
let taken = 0;
const draw = global.drawSnapshot.bind(global);
global.drawSnapshot = (...args) => {
  taken++;
  return draw(...args);
};
for (let i = 0; i < 8; i++) {
  await inPage(`content.scrollTo(0, ${i % 2 ? 300 : 0}); return 1;`);
  await wait(250);
}
delete global.drawSnapshot;
out.picturesWhileOut = taken;

// Scrolled at once to the green: under the sidebar too, in the same frame (or the next).
const scrolled = await frames(async () => {
  await inPage("content.scrollTo(0, 2048); return 1;");
  await wait(300);
});
const first = scrolled.findIndex(f => look(f(beside, y)) === "sharp" && f(beside, y)[1] > 200);
out.scroll = first < 0 ? "never green" : { framesLate: scrolled.slice(first).findIndex(f => look(f(under, y)) === "teal") };
await inPage("content.scrollTo(0, 0); return 1;");

// The page doesn't see it.
out.page = JSON.parse(await inPage(`return content.wrappedJSObject.report(${under - b.left}, ${y - b.top});`));

// Gone: sharp where it was, nothing left behind.
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
shot = (await frames()).at(-1);
out.gone = { live: live(), where: look(shot(under, y)) };

// Tabs on top: the toolbar over the page's top edge.
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1200);
move(innerWidth / 2, 2); await wait(400); move(innerWidth / 2, 40); await wait(900);
const toolbar = document.getElementById("navigator-toolbox").getBoundingClientRect(), b2 = browser.getBoundingClientRect();
// (A band's middle, red or blue, about the toolbar's.)
const mid = toolbar.top + toolbar.height / 2 - b2.top;
const ty2 = b2.top + 32 * Math.floor(mid / 32) + (((mid % 32) + 32) % 32 < 16 ? 8 : 24);
shot = (await frames()).at(-1);
const across = Array.from({ length: 20 }, (_, i) => look(shot(toolbar.left + toolbar.width * (i + 0.5) / 20, ty2)));
out.top = { live: live(), sharpUnder: across.filter(s => s === "sharp").length, blurredUnder: across.filter(s => s === "purple").length,
  below: look(shot(innerWidth / 2, b2.top + 32 * 12 + 8)) };
move(innerWidth / 2, innerHeight / 2);
await wait(1200);
shot = (await frames()).at(-1);
out.top.gone = look(shot(toolbar.left + toolbar.width / 2, ty2));

const ok = out.live && out.out.under === "purple" && out.out.beside === "sharp" && out.picturesWhileOut === 0
  && out.scroll.framesLate >= 0 && out.scroll.framesLate <= 1
  && out.page.changes === 0 && out.page.added === 0 && out.page.animations === 0 && out.page.at.join() === "div,body,html"
  && out.gone.where === "sharp"
  && out.top.live && out.top.sharpUnder === 0 && out.top.blurredUnder >= 10 && out.top.below === "sharp" && out.top.gone === "sharp";
return { ok, ...out };
