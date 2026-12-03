// timeout: 60
// With Mozilla's Arabic language pack, the menus you see most say Astrelle's words (as Astrelle's
// own text does): tabs علامة تبويب, not the pack's لسان; bookmarks الإشارات المرجعية, not العلامات
// (scripts/langpack-brand.mjs serves ui/locales/ar/browser/ in the pack's place). The pack's
// other files still work. Here a stand-in Arabic pack, as Mozilla's are made.
const wait = ms => new Promise(r => setTimeout(r, ms));
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const dir = PathUtils.join(PathUtils.profileDir, "langpack-ar");
const major = Services.appinfo.version.split(".")[0];
const files = {
  "manifest.json": JSON.stringify({
    manifest_version: 2, name: "Language: Arabic", version: `${Services.appinfo.version}.1`, langpack_id: "ar",
    languages: { ar: { chrome_resources: {}, version: "1" } }, sources: { browser: { base_path: "browser/" } },
    browser_specific_settings: { gecko: { id: "langpack-ar@firefox.mozilla.org", strict_min_version: `${major}.0`, strict_max_version: `${major}.*` } },
  }),
  "browser/localization/ar/branding/brand.ftl": "-brand-short-name = Firefox\n-brand-product-name = Firefox\n",
  "browser/localization/ar/browser/tabbrowser.ftl": "tabbrowser-empty-tab-title = لسان جديد\n",
  "browser/localization/ar/browser/places.ftl": "places-edit-bookmark =\n    .label = حرّر العلامة…\n",
  "browser/localization/ar/browser/pack-only.ftl": "pack-only = مرحبًا\n",
};
const xpi = PathUtils.join(PathUtils.profileDir, "ar.xpi");
const zip = Cc["@mozilla.org/zipwriter;1"].createInstance(Ci.nsIZipWriter);
zip.open(await IOUtils.getFile(xpi), 0x04 | 0x08 | 0x20);
for (const [name, text] of Object.entries(files)) {
  const path = PathUtils.join(dir, ...name.split("/"));
  await IOUtils.makeDirectory(PathUtils.parent(path), { ignoreExisting: true });
  await IOUtils.writeUTF8(path, text);
  zip.addEntryFile(name, Ci.nsIZipWriter.COMPRESSION_DEFAULT, await IOUtils.getFile(path), false);
}
zip.close();
Services.prefs.setBoolPref("extensions.langpacks.signatures.required", false);
const install = await AddonManager.getInstallForFile(await IOUtils.getFile(xpi));
await new Promise(resolve => { install.addListener({ onInstallEnded: resolve, onInstallFailed: resolve }); install.install(); });
await wait(1000);
const ar = new Localization(["browser/tabbrowser.ftl", "browser/places.ftl", "browser/pack-only.ftl"], false, undefined, ["ar"]);
const [tab, plain] = await ar.formatValues([{ id: "tabbrowser-empty-tab-title" }, { id: "pack-only" }]);
const [bookmark] = await ar.formatMessages([{ id: "places-edit-bookmark" }]);
const edit = bookmark?.attributes?.find(a => a.name === "label")?.value;
return { ok: tab === "علامة تبويب جديدة" && /الإشارة المرجعية/.test(edit ?? "") && plain === "مرحبًا", tab, edit, plain };
