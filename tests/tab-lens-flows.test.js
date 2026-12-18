// The tab highlight flows to the tab you switch to like a drop (scripts/tab-lens.mjs, flow): its
// leading edge gets there first and its trailing edge follows, so on the way it's stretched out
// along its path, though never past half its own size again, and it ends exactly as the tab's own
// glass, its size and its place. (It slid there in one rigid piece; it felt stiff.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const tabs = [add("A"), add("B"), add("C"), add("D")];
gBrowser.selectedTab = tabs[0];
await wait(1200);
const to = tabs[3];
const glass = to.querySelector(".tab-background");
gBrowser.selectedTab = to;
const boxes = [];
const started = performance.now();
while (performance.now() - started < 700) {
  await frame();
  const r = glass.getBoundingClientRect();
  boxes.push({ top: r.top, bottom: r.bottom, height: r.height });
}
await wait(300);
const rest = glass.getBoundingClientRect();
const tallest = Math.max(...boxes.map(b => b.height));
// When the leading (bottom) and trailing (top) edges each first come within a pixel of where they rest.
const arrives = edge => boxes.findIndex(b => Math.abs(b[edge] - rest[edge]) < 1);
const out = {
  stretched: tallest > rest.height * 1.2,
  capped: tallest <= rest.height * 1.6,
  leadFirst: arrives("bottom") >= 0 && arrives("top") > arrives("bottom"),
  settled: Math.abs(boxes.at(-1).top - rest.top) < 0.5 && Math.abs(boxes.at(-1).height - rest.height) < 0.5,
};
return { ok: Object.values(out).every(Boolean), ...out, tallest: Math.round(tallest), rest: Math.round(rest.height) };
