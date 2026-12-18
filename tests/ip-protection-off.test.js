// Mozilla's built-in VPN offer is off, and so is its add-on (scripts/ip-protection-off.mjs), which
// ran on every tab switch, holding up the frame after it, and on every request a page made.
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
await new Promise(r => setTimeout(r, 1500));
const addon = await AddonManager.getAddonByID("ipp-activator@mozilla.com");
const out = {
  addonRunning: !!addon?.isActive,
  vpnOffered: Services.prefs.getBoolPref("browser.ipProtection.enabled", false),
  locked: Services.prefs.prefIsLocked("browser.ipProtection.enabled"),
};
return { ok: !out.addonRunning && !out.vpnOffered && out.locked, ...out };
