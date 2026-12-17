// timeout: 60
// Frosted Glass, compact mode set to Hover: switching to another tab while the sidebar is out, the
// glass's colour fades from the last page's to the new one's (scripts/hover-glass.mjs), not in a
// blink.
// (Its pictures: aether.liveGlass is off here, as for a page that can't blur itself.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (x, y) => synthesizeMouseEvent("mousemove", x, y, {}, { isDOMEventSynthesized: true });
Services.prefs.setBoolPref("aether.liveGlass", false);
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.setBoolPref("aether.compactMode", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setStringPref("aether.compactReveal", "over");
const page = colour => "data:text/html," + encodeURIComponent(`<body style="margin:0;background:${colour}">`);
const green = gBrowser.addTrustedTab(page("lime"));
const red = gBrowser.addTrustedTab(page("red"));
gBrowser.selectedTab = green;
move(innerWidth / 2, innerHeight / 2);
await wait(1500);
move(2, innerHeight / 2); await wait(400); move(100, innerHeight / 2); await wait(900);
const sidebar = document.getElementById("sidebar-container");
const y = sidebar.getBoundingClientRect().top + sidebar.offsetHeight * 0.85;
const colourAt = () => {
  const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  c.width = c.height = 2;
  const context = c.getContext("2d");
  context.drawWindow(window, 100, y, 2, 2, "white");
  const [r, g] = context.getImageData(0, 0, 1, 1).data;
  return { r, g };
};
const start = colourAt();
gBrowser.selectedTab = red;
await wait(300);
const middle = colourAt();
await wait(1200);
const end = colourAt();
move(innerWidth / 2, innerHeight / 2);
const ok = start.g > start.r && end.r > end.g
  && middle.r > start.r + 10 && middle.r < end.r - 10; // partway: redder than before, less than after
return { ok, start, middle, end };
