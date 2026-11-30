// Firefox's own pages (the About window, the address bar on Astrelle's pages) show the brand icon
// from chrome://branding/, which chrome.manifest points at Astrelle's icon. Everything it points at
// exists (the brand icons once pointed at an icon that had been removed, and showed nothing), and
// it's the glass star alone: clear around it and through the hole in its middle.
const manifest = await (await fetch("chrome://aether/content/chrome.manifest")).text();
const overrides = [...manifest.matchAll(/^override\s+(\S+)\s+(chrome:\/\/aether\/\S+)/gm)].map(m => ({ from: m[1], to: m[2] }));
const missing = [];
for (const { to } of overrides) {
  const found = await fetch(to).then(r => r.ok && r.text()).catch(() => "");
  if (!found) missing.push(to);
}
const load = src => new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});
const brand = overrides.filter(o => o.from.startsWith("chrome://branding/content/"));
const broken = [];
for (const { from } of brand) if (!(await load(from))) broken.push(from);

// The star drawn small: clear at the corner and in its middle, its warm glass between.
const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
canvas.width = canvas.height = 64;
const ctx = canvas.getContext("2d");
const logo = await load("chrome://branding/content/about-logo.png");
if (logo) ctx.drawImage(logo, 0, 0, 64, 64);
const px = ctx.getImageData(0, 0, 64, 64).data;
const at = (x, y) => [...px.slice((y * 64 + x) * 4, (y * 64 + x) * 4 + 4)];
let warm = 0;
for (let i = 0; i < px.length; i += 4) if (px[i + 3] === 255 && px[i] - px[i + 2] > 25) warm++;
const corner = at(1, 1), middle = at(32, 32);
const ok = brand.length >= 10 && !missing.length && !broken.length && !!logo
  && corner[3] === 0 && middle[3] < 40 && warm > 150;
return { ok, overrides: overrides.length, brand: brand.length, missing, broken, corner, middle, warm };
