// Astrelle Settings' tour: a word on each part, in order, with the part under it; Back, a part picked
// by hand and the end of it work; and the welcome's tour opens it.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async what => { for (let i = 0; i < 100 && !what(); i++) await wait(80); return Boolean(what()); };
const welcome = gBrowser.selectedTab = gBrowser.addTrustedTab("about:astrelle-welcome");
await until(() => welcome.linkedBrowser.contentDocument?.querySelector("main[data-step]"));
await wait(800);
welcome.linkedBrowser.contentDocument.getElementById("tour-settings").click();
const page = () => gBrowser.selectedBrowser.contentDocument?.getElementById("aether-settings")?.contentDocument;
const out = { opens: await until(() => page()?.querySelector("#tour:not([hidden])")) };
const doc = page(), $ = id => doc.getElementById(id);
const part = () => doc.querySelector("nav.jump a[current]").getAttribute("href").slice(1);
const seen = [], words = new Set();
for (let i = 0; i < 7; i++) {
  await wait(500);
  seen.push(part());
  words.add($("tour-text").textContent.trim());
  if (i === 2) { $("tour-back").click(); await wait(400); out.back = part() === "look"; $("tour-next").click(); await wait(400); }
  if (i < 6) $("tour-next").click();
}
out.all = seen.join() === "layout,look,protection,sip,language,shortcuts,more" && words.size === 7 && !words.has("");
doc.querySelector('nav.jump a[href="#sip"]').click();
await wait(400);
out.follows = $("tour-count").textContent.includes("4");
doc.querySelector('nav.jump a[href="#more"]').click();
await wait(400);
$("tour-next").click();
out.ends = $("tour").hidden && !$("tour-start").hidden;
return { ok: Object.values(out).every(Boolean), ...out, seen };
