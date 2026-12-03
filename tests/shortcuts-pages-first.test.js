// timeout: 60
// Astrelle's shortcuts leave a page its keys first, as Firefox's own do: a real key press (made the way
// a keyboard makes one) on a page goes to the page, and comes back to Astrelle only if the page left
// it alone; in the browser's own parts (the address bar) it acts at once. A key that types something
// else with Ctrl+Alt held (Polish ć: AltGr's work on Windows) is typing, not a shortcut; in a layout
// whose letters aren't Latin (Russian), the key in that place is.
// And the shortcuts written in Settings are this computer's keys.
const wait = ms => new Promise(r => setTimeout(r, ms));
const dir = PathUtils.join(PathUtils.profileDir, "keys");
await IOUtils.makeDirectory(dir, { ignoreExisting: true });
await IOUtils.writeUTF8(PathUtils.join(dir, "plain.html"), "<!doctype html><title>plain</title><input autofocus>");
await IOUtils.writeUTF8(PathUtils.join(dir, "keeps.html"),
  `<!doctype html><title>keeps</title><input autofocus><script>addEventListener("keydown", e => { if (e.ctrlKey && e.altKey) e.preventDefault(); }, true);</script>`);
const page = name => gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, name)));

const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
tip.beginInputTransactionForTests(window);
const MODIFIERS = [{ key: "Control", code: "ControlLeft", keyCode: KeyEvent.DOM_VK_CONTROL }, { key: "Alt", code: "AltLeft", keyCode: KeyEvent.DOM_VK_ALT }];
function press(key, code) {
  for (const m of MODIFIERS) tip.keydown(new KeyboardEvent("", m));
  const k = new KeyboardEvent("", { key, code, keyCode: KeyEvent.DOM_VK_C });
  tip.keydown(k);
  tip.keyup(k);
  for (const m of [...MODIFIERS].reverse()) tip.keyup(new KeyboardEvent("", m));
}
const compact = () => Services.prefs.getBoolPref("aether.compactMode", false);
async function after(setup, key = "c", code = "KeyC") {
  Services.prefs.setBoolPref("aether.compactMode", false);
  await setup();
  press(key, code);
  await wait(600);
  return compact();
}
const onPage = name => async () => {
  gBrowser.selectedTab = page(name);
  await wait(1500);
  gBrowser.selectedBrowser.focus();
  await wait(200);
};
const out = {};
out.pageLeftItAlone = await after(onPage("plain.html"));
out.pageKeptIt = !(await after(onPage("keeps.html")));
out.typingNotShortcut = !(await after(onPage("plain.html"), "ć"));
out.russianLayout = await after(onPage("plain.html"), "с");
out.inAddressBar = await after(async () => { gURLBar.focus(); await wait(200); });
// Written in Settings: this computer's keys, not a placeholder.
gBrowser.selectedTab = gBrowser.addTrustedTab("about:preferences#astrelle");
await wait(3000);
const settings = gBrowser.selectedBrowser.contentDocument.getElementById("aether-settings").contentDocument;
const written = id => settings.querySelector(`[data-l10n-id="${id}"]`)?.textContent ?? "";
out.settingsKeys = [written("settings-hide-the-bars-so-pages"), written("settings-a-row-of-your-bookmarks")].map(t => t.slice(-14));
const keysShown = out.settingsKeys.every(t => /Ctrl\+(Alt|Shift)\+[BC]/.test(t) && !t.includes("$"));
Services.prefs.clearUserPref("aether.compactMode");
return { ok: out.pageLeftItAlone && out.pageKeptIt && out.typingNotShortcut && out.russianLayout && out.inAddressBar && keysShown, ...out };
