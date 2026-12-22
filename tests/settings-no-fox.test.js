// timeout: 45
// Firefox's Settings around Astrelle's: a star by "About Astrelle", not Firefox's logo; no note about
// Firefox's own redesign; and no fox beside "Make default".
const wait = ms => new Promise(r => setTimeout(r, ms));
gBrowser.selectedTab = gBrowser.addTrustedTab("about:preferences");
await wait(4000);
const page = gBrowser.selectedBrowser.contentDocument;
const icon = await (await fetch(page.getElementById("category-about-firefox").getAttribute("iconsrc"))).text();
const card = page.getElementById("isNotDefaultPane") ?? page.getElementById("isDefaultPane");
const fox = card?.shadowRoot?.querySelector(".image-container")?.getBoundingClientRect().width;
const out = { star: icon.includes('viewBox="0 0 16 16"') && !icon.includes("Mozilla"), noNote: Services.prefs.getBoolPref("browser.settings-redesign.promo.dismissed"), card: !!card, fox };
return { ok: out.star && out.noNote && out.card && !fox, ...out };
