// Astrelle Settings has a switch for the daily check for a newer Astrelle (scripts/updates.mjs),
// on at first; turning it off sets aether.updates.check, which stops the check.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.clearUserPref("aether.updates.check");
const tab = gBrowser.addTrustedTab("about:astrelle");
gBrowser.selectedTab = tab;
await wait(2500);
const doc = tab.linkedBrowser.contentDocument;
const box = doc.querySelector('input[data-bool-pref="aether.updates.check"]');
const label = box && doc.querySelector('[data-l10n-id="settings-check-updates"]').textContent;
const onAtFirst = !!box && box.checked;
box?.click();
await wait(300);
const off = Services.prefs.getBoolPref("aether.updates.check", true) === false;
box?.click();
await wait(300);
const back = Services.prefs.getBoolPref("aether.updates.check", false) === true;
gBrowser.removeTab(tab);
Services.prefs.setBoolPref("aether.updates.check", false); // test browsers never ask GitHub
return { ok: onAtFirst && off && back && label === "Tell me about new versions", onAtFirst, off, back, label };
