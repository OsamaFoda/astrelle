// timeout: 60
// Veil where you'd look for it: the address bar's shield opens a panel that says "Veil is on guard"
// (not Firefox's "Astrelle is on guard") and how much Veil blocked on the page, the count on its
// button, in a card in the theme's colour; the address bar's icon is Veil's eye, closed while it
// guards, open when it's off for the page; its button, in the add-ons menu with every other add-on's
// (the sidebar's foot keeps just its tools), is that eye too, named Veil. Without Veil, the panel
// says it's off. (A stand-in for uBlock Origin here: an add-on with its id, putting 12 on its button.)
const wait = ms => new Promise(r => setTimeout(r, ms));
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
Services.prefs.setBoolPref("browser.urlbar.trustPanel.featureGate", true);
const panelSays = async () => {
  await gTrustPanelHandler.showPopup({ event: null, reason: "test" });
  await wait(800);
  const panel = document.getElementById("trustpanel-popup");
  const veil = panel.querySelector(".aether-veil");
  const said = { header: veil?.querySelector(".aether-veil-header")?.value, text: veil?.querySelector(".aether-veil-description")?.value,
    firefoxHidden: !document.getElementById("trustpanel-header")?.checkVisibility() };
  panel.hidePopup();
  await wait(300);
  return said;
};
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(1000);
const without = await panelSays();

const add = async (id, name, background) => {
  const dir = PathUtils.join(PathUtils.profileDir, "veil-" + name);
  await IOUtils.makeDirectory(dir, { ignoreExisting: true });
  await IOUtils.writeUTF8(PathUtils.join(dir, "bg.js"), background);
  await IOUtils.writeUTF8(PathUtils.join(dir, "manifest.json"), JSON.stringify({ manifest_version: 2, name, version: "1.0",
    browser_specific_settings: { gecko: { id } }, background: { scripts: ["bg.js"] },
    browser_action: { default_title: name, default_area: "navbar" } }));
  return AddonManager.installTemporaryAddon(await IOUtils.getFile(dir));
};
await add("uBlock0@raymondhill.net", "uBlock Origin", "browser.browserAction.setBadgeText({ text: '12' });");
for (const name of ["one", "two", "three", "four", "five"]) await add(`${name}@veil.example`, name, "");
await wait(2500);
// (The add-ons menu's buttons are drawn once it's opened.)
await gUnifiedExtensions.togglePanel();
await wait(800);
const node = document.getElementById("ublock0_raymondhill_net-browser-action");
const button = node.querySelector(".unified-extensions-item-action-button");
const icon = getComputedStyle(button).getPropertyValue("--webextension-toolbar-image");
const out = {
  without,
  with: await panelSays(),
  ownIcon: icon.includes("veil.svg"),
  named: button.getAttribute("tooltiptext")?.includes("Veil") && !button.getAttribute("tooltiptext").includes("uBlock"),
  inMenu: ["ublock0_raymondhill_net", "one_veil_example", "five_veil_example"].every(id => CustomizableUI.getPlacementOfWidget(`${id}-browser-action`)?.area === CustomizableUI.AREA_ADDONS),
  footClean: [...document.querySelectorAll("#nav-bar-customization-target > [id$='-browser-action']")].every(e => !e.checkVisibility()),
};
// The address bar's icon for a safe site, and the card's colour (both as Firefox would set them).
const trust = document.getElementById("trust-icon-container");
trust.classList.add("secure");
const eye = () => getComputedStyle(trust).listStyleImage;
out.addressBarEye = eye().includes("veil.svg");
const panel = document.getElementById("trustpanel-popup");
panel.setAttribute("tracking-protection", "enabled");
out.cardInTheme = getComputedStyle(panel).getPropertyValue("--trustpanel-background").includes("color-mix");
panel.removeAttribute("tracking-protection");
// Switched off for the page (uBlock's picture for that ends "-off"), its eye opens.
const style = button.getAttribute("style") ?? "";
button.setAttribute("style", `${style}; --ublock-test: url("img/icon_16-off.png")`);
await wait(200);
out.eyeOpens = getComputedStyle(button).getPropertyValue("--webextension-toolbar-image").includes("veil-open.svg");
out.addressBarEyeOpens = eye().includes("veil-open.svg");
button.setAttribute("style", style);
await wait(200);
out.eyeCloses = eye().includes("veil.svg") && !eye().includes("veil-open");
trust.classList.remove("secure");
document.getElementById("unified-extensions-panel")?.hidePopup();
Services.prefs.clearUserPref("browser.urlbar.trustPanel.featureGate");
const ok = out.without.header === "Veil is off" && out.with.header === "Veil is on guard" && out.with.text === "Veil blocked 12 ads and trackers on this page."
  && out.with.firefoxHidden && out.ownIcon && out.named && out.inMenu && out.footClean && out.eyeOpens && out.addressBarEye && out.addressBarEyeOpens && out.eyeCloses && out.cardInTheme;
return { ok, ...out };
