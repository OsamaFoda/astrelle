// Firefox's Settings don't say "Your browser is being managed by your organization" for Astrelle's
// own policies (ui/policies.json), the only ones here.
const wait = ms => new Promise(r => setTimeout(r, ms));
const sys = Services.scriptSecurityManager.getSystemPrincipal();
gBrowser.selectedTab = gBrowser.addTab("about:preferences", { triggeringPrincipal: sys });
await wait(2500);
const page = gBrowser.selectedBrowser.contentDocument;
const banner = page.getElementById("policies-container-content");
const out = { policiesActive: Services.policies.status === Services.policies.ACTIVE, bannerExists: !!banner,
  bannerShown: !!banner && page.defaultView.getComputedStyle(banner).display !== "none" && !banner.hidden };
return { ok: out.policiesActive && out.bannerExists && !out.bannerShown, ...out };
