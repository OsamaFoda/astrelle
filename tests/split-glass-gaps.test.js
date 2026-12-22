// timeout: 60
// The gap between two pages of a split view under compact mode's glass (scripts/hover-glass.mjs): no
// page is there to blur itself, and the window showed through, a thin dark line across the toolbar
// between two pages side by side, across the sidebar between two one above the other. It's now what a
// blur would show there: as light as the pages beside it, at rest, coming in, and with a page added.
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
const { stage, choose, addToSplit } = window.aetherSplitView;
// The window as it was drawn, frame by frame (small), while `during` lasts.
async function frames(during) {
  Services.profiler.StartProfiler(1 << 22, 1, ["screenshots", "nostacksampling"], ["GeckoMain", "Compositor", "Renderer"]);
  await wait(100);
  await during();
  const p = await Services.profiler.getProfileDataAsync();
  Services.profiler.StopProfiler();
  const list = [], out = [];
  for (const t of p.threads) {
    for (const m of t.markers.data) {
      if (t.stringTable[m[t.markers.schema.name]] === "CompositorScreenshot") list.push([m[t.markers.schema.startTime], t.stringTable[m[t.markers.schema.data].url]]);
    }
  }
  // (The first can be one left over from before it began.)
  for (const [, url] of list.sort((a, b) => a[0] - b[0]).slice(1)) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    c.width = img.width;
    c.height = img.height;
    const context = c.getContext("2d", { willReadFrequently: true });
    context.drawImage(img, 0, 0);
    const s = img.width / innerWidth;
    out.push((x, y) => context.getImageData(Math.floor(x * s), Math.floor(y * s), 1, 1).data[1]);
  }
  return out;
}
// (Light pages, one of whose dots keeps the window drawing.)
const page = "data:text/html," + encodeURIComponent(`<style>@keyframes t{to{opacity:.5}}i{position:fixed;left:40%;bottom:0;width:9px;height:9px;background:#0f0;animation:t .1s infinite alternate}</style><body style="margin:0;height:100vh;overflow:hidden;background:#f4f4f6"><i></i>`);
const out = {};
for (const vertical of [false, true]) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  await wait(900);
  const [a, b, c] = [0, 1, 2].map(() => gBrowser.addTrustedTab(page));
  gBrowser.selectedTab = a;
  await wait(900);
  const sv = gBrowser.addTabSplitView([a, b]);
  await wait(300);
  if (vertical) choose("stacked");
  await stage.over();
  await wait(600);
  const bar = document.getElementById(vertical ? "sidebar-container" : "navigator-toolbox");
  const gap = () => {
    const [p, q] = [a, b].map(t => t.linkedBrowser.getBoundingClientRect()).sort((m, n) => m.left + m.top - n.left - n.top);
    return vertical ? (p.bottom + q.top) / 2 : (p.right + q.left) / 2;
  };
  // How much darker it is there than on either side, at the worst of the frames where the bar's over it.
  const line = (list, at) => {
    const along = vertical ? [40, 120, 200] : [14, 76], from = bar.getBoundingClientRect();
    const seen = list.map(f => Math.max(...along.map(l => {
      const [x, y] = vertical ? [from.left + l, at] : [at, from.top + l], [dx, dy] = vertical ? [0, 24] : [24, 0];
      return (f(x - dx, y - dy) + f(x + dx, y + dy)) / 2 - f(x, y);
    })));
    return { frames: seen.length, line: Math.round(Math.max(...seen)), often: seen.filter(v => v > 40).length };
  };
  const out_ = () => bar.getBoundingClientRect()[vertical ? "left" : "top"] >= 0;
  for (let i = 0; i < 4 && !out_(); i++) {
    vertical ? move(2, innerHeight / 4) : move(innerWidth * 0.7, 1);
    await wait(400);
    vertical ? move(100, innerHeight / 4) : move(innerWidth * 0.7, 14);
    await wait(900);
  }
  await wait(600);
  const name = vertical ? "sidebar" : "toolbar";
  out[name] = { out: out_(), ...line(await frames(() => wait(300)), gap()) };
  addToSplit(sv, c);
  await wait(200);
  await stage.over();
  await wait(1500);
  out[name].added = line(await frames(() => wait(300)), gap());
  move(innerWidth * 0.7, innerHeight * 0.7);
  await wait(700);
  gBrowser.removeTabs([a, b, c]);
  await wait(500);
}
const good = r => r.out && [r, r.added].every(l => l.frames > 3 && l.line < 40);
return { ok: good(out.toolbar) && good(out.sidebar), ...out };
