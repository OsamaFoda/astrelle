// timeout: 90
// Silk, the default wallpaper, takes the colour theme's colour: the light on its folds is blue in
// Ocean and rose gold in Rose (made once per theme and kept), and Graphite has Silk's own silver.
// The home page shows the same picture as the window.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("aether.liquidGlass", true);
Services.prefs.clearUserPref("aether.wallpaper");
BrowserCommands.openTab();
const page = () => gBrowser.selectedBrowser.contentDocument.documentElement;
const root = document.documentElement;
const picture = el => el.style.getPropertyValue("--aether-wallpaper").replace(/^url\("|"\)$/g, "");
// The average colour of the picture's lit parts.
const light = async url => {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob());
  const canvas = new OffscreenCanvas(96, 54);
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, 0, 0, 96, 54);
  const p = context.getImageData(0, 0, 96, 54).data;
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i] + p[i + 1] + p[i + 2] > 150) { sum[0] += p[i]; sum[1] += p[i + 1]; sum[2] += p[i + 2]; n++; }
  }
  return sum.map(v => Math.round(v / n));
};
const out = {};
for (const palette of ["ocean", "rose", "graphite"]) {
  Services.prefs.setStringPref("aether.palette", palette);
  const before = picture(root);
  for (let i = 0; i < 80 && picture(root) === before; i++) await wait(250);
  await wait(500);
  const url = picture(root);
  out[palette] = { file: url.split("/").pop(), light: await light(url), samePage: picture(page()) === url };
}
const [ocean, rose, graphite] = [out.ocean.light, out.rose.light, out.graphite.light];
Services.prefs.clearUserPref("aether.palette");
Services.prefs.clearUserPref("aether.liquidGlass");
const ok = ocean[2] > ocean[0] + 20 && rose[0] > rose[2] + 10 && Math.abs(graphite[0] - graphite[2]) < 16
  && out.graphite.file === "silk.jpg" && out.ocean.file !== out.rose.file && Object.values(out).every(o => o.samePage);
return { ok, ...out };
