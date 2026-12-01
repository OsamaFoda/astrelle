// timeout: 60
// Astrelle Settings opens inside Firefox's Settings, as a section of its own beside Firefox's list
// (not a tab of its own): "Astrelle" marked in the list, Firefox's own sections out of the way,
// the page as long as it is (Firefox's page scrolls through it, not a frame). Another of Firefox's sections
// takes its place, and "Astrelle" brings it back. Opened again from a menu, the same tab is used.
// Firefox's logo by the "Settings" heading is left out: "Astrelle" has the one star.
const wait = ms => new Promise(r => setTimeout(r, ms));
const { openSettings } = ChromeUtils.importESModule("chrome://aether/content/scripts/about-aether.mjs");
const tabsBefore = gBrowser.tabs.length;
openSettings(window);
await wait(3500);
const tab = gBrowser.selectedTab;
const page = tab.linkedBrowser.contentDocument;
const frame = page.getElementById("aether-settings");
const nav = page.getElementById("categories");
const state = () => ({ astrelle: !frame.hidden, firefox: !page.getElementById("mainPrefPane").hidden, current: nav.currentView });
const out = {
  address: page.documentURI,
  opened: state(),
  inside: frame.contentDocument?.documentElement.hasAttribute("embedded") && !!frame.contentDocument.getElementById("protection"),
  fullLength: Math.abs(frame.getBoundingClientRect().height - frame.contentDocument.querySelector(".settings").scrollHeight) < 2,
  // One star: "Astrelle"'s, not Firefox's rose-gold logo by the "Settings" heading as well.
  oneStar: !nav.shadowRoot?.querySelector(".logo")?.checkVisibility(),
};
page.getElementById("category-home").click();
await wait(800);
out.firefoxSection = state();
page.getElementById("category-aether").click();
await wait(800);
out.back = state();
page.getElementById("category-home").click();
await wait(500);
openSettings(window, "protection");
await wait(1500);
out.again = { ...state(), sameTab: gBrowser.selectedTab === tab, newTabs: gBrowser.tabs.length - tabsBefore };
const ok = out.address.startsWith("about:preferences") && out.opened.astrelle && !out.opened.firefox && out.opened.current === "paneAstrelle"
  && out.inside && out.fullLength && out.oneStar && !out.firefoxSection.astrelle && out.firefoxSection.firefox && out.back.astrelle && !out.back.firefox
  && out.again.astrelle && out.again.sameTab && out.again.newTabs === 1;
return { ok, ...out };
