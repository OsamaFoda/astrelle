// timeout: 90
// While Veil (uBlock Origin; here a local stand-in with its ID) runs, Astrelle tells Sip (`veil` in
// Sip's storage), so Sip's own ad list steps aside: on when uBlock is installed or turned on, gone
// when it's turned off or removed. Sip's own ad setting is never touched.
const { UBLOCK, tellSip } = ChromeUtils.importESModule("chrome://aether/content/scripts/veil.mjs");
const { setSip } = ChromeUtils.importESModule("chrome://aether/content/scripts/choices.mjs");
const { sipGet } = ChromeUtils.importESModule("chrome://aether/content/scripts/sip.mjs");
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const wait = ms => new Promise(r => setTimeout(r, ms));

await setSip(true);
await wait(1500);
const before = await sipGet(["opt.trackers"]);

const dir = PathUtils.join(PathUtils.profileDir, "standin-tell");
await IOUtils.writeJSON(PathUtils.join(dir, "manifest.json"), {
  manifest_version: 2, name: "uBlock Origin (stand-in)", version: "1.0",
  browser_specific_settings: { gecko: { id: UBLOCK } },
});
const xpi = PathUtils.join(PathUtils.profileDir, "standin-tell.xpi");
const zip = Cc["@mozilla.org/zipwriter;1"].createInstance(Ci.nsIZipWriter);
zip.open(await IOUtils.getFile(xpi), 0x04 | 0x08 | 0x20);
zip.addEntryFile("manifest.json", Ci.nsIZipWriter.COMPRESSION_DEFAULT, await IOUtils.getFile(PathUtils.join(dir, "manifest.json")), false);
zip.close();
Services.prefs.setBoolPref("xpinstall.signatures.required", false);

// What Sip's storage says, once it settles (Astrelle tells Sip a second after a change).
const veilSoon = async want => {
  for (let i = 0; i < 40; i++) {
    const { veil } = await sipGet(["veil"]);
    if ((veil === true) === want) return true;
    await wait(150);
  }
  return false;
};
const out = {};
await tellSip();
out.noVeil = await veilSoon(false);
const install = await AddonManager.getInstallForFile(await IOUtils.getFile(xpi));
const addon = await install.install();
out.installed = await veilSoon(true);
await addon.disable();
out.turnedOff = await veilSoon(false);
await addon.enable();
out.turnedOn = await veilSoon(true);
await addon.uninstall();
out.removed = await veilSoon(false);
out.settingKept = JSON.stringify(await sipGet(["opt.trackers"])) === JSON.stringify(before);
return { ok: Object.values(out).every(Boolean), ...out };
