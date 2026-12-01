// Astrelle Settings' tabs move as the browser's do: picking another part, the glass under the tab
// glides to it (it's moving, then rests on the tab picked), and the part you were on slides away
// as the new one comes in, then is put away.
const wait = ms => new Promise(r => setTimeout(r, ms));
gBrowser.selectedTab = gBrowser.addTrustedTab("about:astrelle");
await wait(2500);
const doc = gBrowser.selectedBrowser.contentDocument;
const lens = doc.querySelector(".jump-lens");
const veil = doc.querySelector('nav.jump a[href="#protection"]');
veil.click();
const glides = lens.getAnimations().length > 0;
const bothMove = doc.getElementById("layout").getAnimations().length > 0 && doc.getElementById("protection").getAnimations().length > 0;
await wait(800);
const a = lens.getBoundingClientRect(), b = veil.getBoundingClientRect();
const rests = Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1;
const swapped = doc.getElementById("layout").hidden && !doc.getElementById("protection").hidden && !doc.getElementById("layout").style.position;
return { ok: glides && bothMove && rests && swapped, glides, bothMove, rests, swapped };
