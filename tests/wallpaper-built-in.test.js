// timeout: 60
// Frosted Glass on a wallpaper: by default it's Silk, Astrelle's own, on the window and the home page
// alike. Astrelle Settings lists the theme's first, then Astrelle's own (black silk, chosen, Supernova,
// newtab-supernova.test.js, and a calm sky), with their pictures; chosen, they're on the window and the home page, whose text turns
// light on them, dark as they are, even in light mode (as here). The theme's, chosen, stays chosen. Whoever had Astrelle's earlier, busier sky
// gets the calm one in a new window.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.clearUserPref("aether.wallpaper");
const root = document.documentElement;
BrowserCommands.openTab(); // the home page, as a new tab opens it
await wait(2500);
const browser = gBrowser.selectedBrowser;
const page = () => browser.contentDocument.documentElement;
const picture = el => el.style.getPropertyValue("--aether-wallpaper").split("/").pop().replace('")', "");
const out = { byDefault: [root.getAttribute("aether-wallpaper"), page().getAttribute("aether-wallpaper")] };
const settings = gBrowser.addTrustedTab("about:astrelle");
gBrowser.selectedTab = settings;
await wait(2500);
const sdoc = settings.linkedBrowser.contentDocument;
const tiles = [...sdoc.querySelectorAll("#wallpapers [data-url]")];
const img = tiles[1]?.querySelector("img");
for (let i = 0; i < 40 && !(img?.complete && img.naturalWidth); i++) await wait(250);
out.tiles = tiles.slice(0, 4).map(t => `${t.dataset.url}:${t.querySelector("span")?.textContent}:${t.getAttribute("aria-pressed")}`);
out.thumbnailSmall = img?.naturalWidth > 0 && img.naturalWidth < 1000;
for (const i of [1, 3]) {
  tiles[i].click();
  await wait(800);
  for (let j = 0; j < 20 && !page().hasAttribute("aether-wallpaper-tone"); j++) await wait(250);
  const [r, g, b] = browser.contentWindow.getComputedStyle(browser.contentDocument.body).color.match(/\d+/g).map(Number);
  out[tiles[i].dataset.url] = [Services.prefs.getStringPref("aether.wallpaper", ""), picture(root), picture(page()),
    page().getAttribute("aether-wallpaper-tone"), r + g + b > 600 ? "light text" : `text ${r},${g},${b}`];
}
for (let i = 0; i < 40 && !root.style.getPropertyValue("--aether-wallpaper-frosted"); i++) await wait(250);
out.frosted = /^url\("file:.*\.jpg"\)$/.test(root.style.getPropertyValue("--aether-wallpaper-frosted"));
tiles[0].click();
await wait(800);
out.back = [Services.prefs.getStringPref("aether.wallpaper", "(cleared)"), root.getAttribute("aether-wallpaper"), page().getAttribute("aether-wallpaper")];
Services.prefs.setStringPref("aether.wallpaper", "astrelle");
const win = OpenBrowserWindow();
await new Promise(r => win.addEventListener("load", r, { once: true }));
await wait(1500);
out.earlierSky = Services.prefs.getStringPref("aether.wallpaper", "");
win.close();
Services.prefs.clearUserPref("aether.wallpaper");
Services.prefs.clearUserPref("aether.liquidGlass");
const ok = out.byDefault.join() === "picture,picture"
  && out.tiles.join() === "theme:Your theme:false,silk:Silk:true,supernova:Supernova:false,astrelle-calm:Calm sky (legacy):false" && out.thumbnailSmall
  && /^silk,([0-9a-f]{40}\.jpg),\1,dark,light text$/.test(out.silk.join()) // (in the theme's colour)
  && out["astrelle-calm"].join() === "astrelle-calm,astrelle-calm.jpg,astrelle-calm.jpg,dark,light text"
  && out.frosted && out.back.join() === "theme,theme,theme" && out.earlierSky === "astrelle-calm";
return { ok, ...out };
