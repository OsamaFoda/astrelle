// dark
// In a dark theme, Astrelle's pages show its icon on its black tile, the same glass star: the icon
// holds both, and shows the black one where the page around it is dark.
const wait = ms => new Promise(r => setTimeout(r, ms));
const settings = gBrowser.addTrustedTab("about:astrelle");
gBrowser.selectedTab = settings;
await wait(2500);
const doc = settings.linkedBrowser.contentDocument;
const logo = doc.getElementById("logo");
const canvas = doc.createElement("canvas");
canvas.width = canvas.height = 64;
const ctx = canvas.getContext("2d");
ctx.drawImage(logo, 0, 0, 64, 64);
const px = ctx.getImageData(0, 0, 64, 64).data;
const at = (x, y) => [...px.slice((y * 64 + x) * 4, (y * 64 + x) * 4 + 4)];
let warm = 0;
for (let i = 0; i < px.length; i += 4) if (px[i + 3] === 255 && px[i] - px[i + 2] > 25) warm++;
const corner = at(1, 1), tile = at(11, 11);
const dark = settings.linkedBrowser.contentWindow.matchMedia("(prefers-color-scheme: dark)").matches;
gBrowser.removeTab(settings);
const ok = dark && logo.src.endsWith("/astrelle.svg") && corner[3] === 0
  && tile[3] === 255 && tile.slice(0, 3).every(v => v < 40) && warm > 200;
return { ok, dark, logo: logo.src, corner, tile, warm };
