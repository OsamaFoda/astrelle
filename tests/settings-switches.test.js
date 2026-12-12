// Every switch in Astrelle Settings has its switch drawn (a row without one can't be seen to be on
// or off).
const wait = ms => new Promise(r => setTimeout(r, ms));
gBrowser.selectedTab = gBrowser.addTrustedTab("chrome://aether/content/settings/settings.html");
await wait(2500);
const doc = gBrowser.selectedBrowser.contentDocument;
const rows = [...doc.querySelectorAll("label.switch")];
const missing = rows.filter(row => !row.querySelector(":scope > .toggle")).map(row => row.querySelector("input")?.dataset.boolPref || row.querySelector("input")?.id);
return { ok: rows.length > 3 && missing.length === 0, rows: rows.length, missing };
