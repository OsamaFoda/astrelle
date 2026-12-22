// timeout: 90
// Frosted Glass, compact mode's bar out over the page: what's under it is blurred right up to the
// page's edges: its top one, under the toolbar (tabs on top), and those along the gaps between a
// split view's pages, at rest and as they change places. (It was blurred along with the nothing
// past the edge, and so half see-through there: the page's first line of text showed sharp through
// the toolbar.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", false);
Services.prefs.setStringPref("aether.compactReveal", "over");
await wait(900);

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
  // (The first can be one left over from before it began.)
  for (const [, url] of list.sort((a, b) => a[0] - b[0]).slice(1)) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const scale = img.width / innerWidth;
    // How much of the page's stripes shows along a line, at most: how far each spot is from those a
    // stripe away on both sides of it, red less blue. (Not what changes slowly along it, blurred.)
    out.push((x1, x2, y) => {
      const redness = x => {
        const [r, , b] = ctx.getImageData(Math.round(x * scale), Math.floor(y * scale), 1, 1).data;
        return r - b;
      };
      let most = 0;
      for (let x = x1 + 16; x <= x2 - 16; x += 4) most = Math.max(most, Math.abs(redness(x) - (redness(x - 16) + redness(x + 16)) / 2));
      return most;
    });
  }
  return out;
}
// Stripes 16 px wide, red and blue, and something in it always changing, for frames to look at.
const stripes = "data:text/html," + encodeURIComponent('<title>S</title><style>@keyframes t{to{opacity:.5}}i{position:fixed;right:0;bottom:0;width:9px;height:9px;background:#0f0;animation:t .1s infinite alternate}</style><body style="margin:0;height:300vh;background:repeating-linear-gradient(90deg,#f00 0 16px,#00f 16px 32px)"><i></i>');
const add = () => gBrowser.addTrustedTab(stripes);
const pageOf = tab => tab.linkedBrowser.getBoundingClientRect();
const { stage, addToSplit, choose } = window.aetherSplitView;
const out = {};
const worst = list => Math.round(Math.max(...list));

// Tabs on top: the toolbar.
const [a, b, c] = [add(), add(), add()];
gBrowser.selectedTab = a;
await wait(1200);
const toolbox = document.getElementById("navigator-toolbox");
const over = () => move(innerWidth * 0.7, 14);
for (let i = 0; i < 4 && toolbox.getBoundingClientRect().top < 0; i++) {
  move(innerWidth * 0.7, 1);
  await wait(400);
  over();
  await wait(900);
}
out.toolbar = Math.round(toolbox.getBoundingClientRect().top);
// (Clear of its tabs and buttons, and of the gaps between two pages or three, at rest.)
const x1 = innerWidth * 0.68, x2 = innerWidth * 0.84;
const top = pageOf(a).top + 5, below = toolbox.getBoundingClientRect().bottom + 30;
const row = list => ({ frames: list.length, under: worst(list.map(f => f(x1, x2, top))), beside: Math.round(Math.min(...list.map(f => f(x1, x2, below)))) });
out.atRest = row(await frames(() => wait(300)));
const trip = async act => {
  over();
  let staged = false;
  const list = await frames(async () => {
    act();
    for (let i = 0; i < 100 && (i < 12 || stage.busy); i++) {
      staged ||= !!document.getElementById("aether-stage");
      await wait(16);
    }
    await wait(120);
  });
  return { staged, ...row(list) };
};
const sv = gBrowser.addTabSplitView([a, b]);
await wait(300);
await stage.over();
await wait(600);
out.added = await trip(() => addToSplit(sv, c));
await wait(400);
out.closed = await trip(() => gBrowser.removeTab(b, { animate: true }));

// The sidebar, over two pages one above the other.
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(900);
choose("stacked");
await wait(300);
await stage.over();
const sidebar = document.getElementById("sidebar-container");
for (let i = 0; i < 4 && sidebar.getBoundingClientRect().left < 0; i++) {
  move(2, innerHeight / 2);
  await wait(400);
  move(100, innerHeight / 2);
  await wait(900);
}
const bar = sidebar.getBoundingClientRect();
out.sidebar = Math.round(bar.left);
const [upper, lower] = [a, c].map(pageOf).sort((p, q) => p.top - q.top);
out.stacked = lower.top >= upper.bottom;
const list = await frames(() => wait(300));
const along = y => worst(list.map(f => f(bar.left + 40, bar.right - 40, y)));
out.gap = { above: along(upper.bottom - 6), below: along(lower.top + 6), beside: Math.round(Math.min(...list.map(f => f(bar.right + 40, bar.right + 200, upper.bottom - 40)))) };
// (The stripes show plainly where the bar isn't: it's what's looked at.)
const good = r => r.frames > 3 && r.under < 60 && r.beside > 150;
return {
  ok: out.toolbar >= 0 && good(out.atRest) && [out.added, out.closed].every(r => r.staged && good(r)) &&
    out.sidebar >= 0 && out.stacked && out.gap.above < 30 && out.gap.below < 30 && out.gap.beside > 150,
  ...out,
};
