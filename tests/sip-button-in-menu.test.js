// timeout: 45
// Sip's button is in the add-ons menu with every other add-on's, even for a profile whose toolbar
// layout once put it on the toolbar; "Show Sip in the toolbar" (Astrelle Settings) puts it there.
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
const { showSipButton } = ChromeUtils.importESModule("chrome://aether/content/scripts/sip.mjs");
const wait = ms => new Promise(r => setTimeout(r, ms));
const ID = "sip_osamafoda_github_io-browser-action";
Services.prefs.setIntPref("aether.toolbarLayout", 2);
const win = OpenBrowserWindow();
await new Promise(r => win.addEventListener("load", r, { once: true }));
// Astrelle sets a window's toolbar up as its start finishes (scripts/toolbar.mjs), which on a slow
// machine (CI's) came after the button was asked for, and put it back in the menu.
if (!win.gBrowserInit?.delayedStartupFinished) {
  await new Promise(r => Services.obs.addObserver(function done(subject) {
    if (subject !== win) return;
    Services.obs.removeObserver(done, "browser-delayed-startup-finished");
    r();
  }, "browser-delayed-startup-finished"));
}
await wait(500);
const xpi = PathUtils.join(Services.env.get("ASTRELLE_UI"), "extensions", "sip@osamafoda.github.io.xpi"); // the ui/ being checked
await AddonManager.installTemporaryAddon(new FileUtils.File(xpi));
await wait(2000);
const area = CustomizableUI.getPlacementOfWidget(ID)?.area;
showSipButton();
await wait(300);
const asked = CustomizableUI.getPlacementOfWidget(ID)?.area;
win.close();
return { ok: area === CustomizableUI.AREA_ADDONS && asked === CustomizableUI.AREA_NAVBAR, area, asked, layout: Services.prefs.getIntPref("aether.toolbarLayout") };
