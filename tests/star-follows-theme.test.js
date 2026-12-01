// The star on Astrelle's pages (the welcome, Settings, the New Tab page, and their tabs) takes the
// colour theme's colour, and changes with it while they're open: Rose's is Astrelle's own rose
// gold. Each colour's star is a real picture.
const wait = ms => new Promise(r => setTimeout(r, ms));
const welcome = gBrowser.addTrustedTab("chrome://aether/content/welcome/welcome.html");
const settings = gBrowser.addTrustedTab("about:astrelle");
BrowserCommands.openTab();
const home = gBrowser.selectedTab;
await wait(2500);
const name = url => url.split("/").pop();
const stars = () => {
  const [w, s, h] = [welcome, settings, home].map(tab => tab.linkedBrowser.contentDocument);
  return [...[...w.querySelectorAll(".orb"), s.getElementById("logo")].map(img => name(img.src)),
    ...[w, s, h].map(doc => name(doc.querySelector('link[rel="icon"]').href))];
};
const out = {};
for (const palette of ["ocean", "rose", "graphite"]) {
  Services.prefs.setStringPref("aether.palette", palette);
  await wait(800);
  out[palette] = [...new Set(stars())];
}
Services.prefs.clearUserPref("aether.palette");
const files = await Promise.all(["nebula", "ocean", "aurora", "sunset", "graphite"].map(async p => {
  const bitmap = await createImageBitmap(await (await fetch(`chrome://aether/content/icons/star-${p}.png`)).blob());
  return bitmap.width === 512;
}));
const ok = out.ocean.join() === "star-ocean.png" && out.rose.join() === "star.png" && out.graphite.join() === "star-graphite.png" && files.every(Boolean);
return { ok, ...out, files };
