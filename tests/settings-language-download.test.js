// timeout: 60
// When Astrelle is set to a language Firefox's own menus aren't in here (as Firefox's own Language
// section leaves it: Astrelle's translation counts as enough there), Astrelle Settings' Language
// part says so and offers Mozilla's language pack (here a local stand-in), then a restart.
const { hasFirefoxStrings } = ChromeUtils.importESModule("chrome://aether/content/scripts/languages.mjs");
const wait = ms => new Promise(r => setTimeout(r, ms));
// A stand-in language pack, as Mozilla's archive serves them.
const dir = PathUtils.join(PathUtils.profileDir, "langpack-eo");
await IOUtils.writeJSON(PathUtils.join(dir, "manifest.json"), {
  manifest_version: 2, name: "Language: Esperanto", version: `${Services.appinfo.version}.1`, langpack_id: "eo",
  languages: { eo: { chrome_resources: {}, version: "1" } }, sources: { browser: { base_path: "browser/" } },
  browser_specific_settings: { gecko: { id: "langpack-eo@firefox.mozilla.org", strict_min_version: Services.appinfo.version.split(".")[0] + ".0", strict_max_version: Services.appinfo.version.split(".")[0] + ".*" } },
});
await IOUtils.makeDirectory(PathUtils.join(dir, "browser"), { ignoreExisting: true });
const xpi = PathUtils.join(PathUtils.profileDir, "eo.xpi");
const zip = Cc["@mozilla.org/zipwriter;1"].createInstance(Ci.nsIZipWriter);
zip.open(await IOUtils.getFile(xpi), 0x04 | 0x08 | 0x20);
zip.addEntryFile("manifest.json", Ci.nsIZipWriter.COMPRESSION_DEFAULT, await IOUtils.getFile(PathUtils.join(dir, "manifest.json")), false);
zip.close();
Services.prefs.setBoolPref("extensions.langpacks.signatures.required", false);
Services.prefs.setStringPref("aether.languages.packURL", Services.io.newFileURI(await IOUtils.getFile(xpi)).spec.replace("eo.xpi", "{locale}.xpi"));
Services.prefs.setStringPref("intl.locale.requested", "eo,en-US");

const sys = Services.scriptSecurityManager.getSystemPrincipal();
gBrowser.selectedTab = gBrowser.addTab("about:preferences#astrelle", { triggeringPrincipal: sys });
await wait(3000);
const page = gBrowser.selectedBrowser.contentDocument.getElementById("aether-settings").contentDocument;
const $ = id => page.getElementById(id);
const out = { offered: !$("language-status").hidden && !$("language-download").hidden, says: $("language-status").textContent, button: $("language-download").textContent };
$("language-download").click();
for (let i = 0; i < 80 && !out.installed; i++) { // up to 20 s: slower machines take longer
  await wait(250);
  out.installed = await hasFirefoxStrings("eo");
}
await wait(500);
out.restartOffered = !$("language-restart").hidden;
out.downloadGone = $("language-download").hidden;
out.afterwards = $("language-status").textContent;
const ok = out.offered && /Esperanto|esperanto/.test(out.says) && out.button === "Download" && out.installed && out.restartOffered && out.downloadGone;
return { ok, ...out };
