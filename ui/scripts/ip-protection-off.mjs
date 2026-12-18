// Mozilla's built-in VPN offer (IP Protection) is off (policies.json, IPProtectionAvailable), and so
// is the add-on that comes with Firefox to look out for sites the VPN might break ("IPP
// Activator"): it ran whatever the setting, on every tab switch (11 to 16 ms of the first frame
// after it, the tab highlight waiting) and on every request a page made. A system add-on is only
// switched off by the browser itself; once, and it stays off.

const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");

const ID = "ipp-activator@mozilla.com";
let done = false;

export function init() {
  if (done) return;
  done = true;
  // (Not waited for: the windows' other scripts go on meanwhile.)
  AddonManager.getAddonByID(ID).then(addon => {
    if (addon?.isActive) return addon.disable({ allowSystemAddons: true });
  }).catch(e => console.error("Astrelle: the IP Protection add-on is still on", e));
}
