// Veil where you'd look for it. Its button (uBlock Origin's, at the sidebar's foot or on the toolbar)
// is Veil's closed eye in the colour theme's colour, open while it's off for the page
// (styles/aether.css), named Veil; so is the address bar's icon for the page, in place of Firefox's
// shield (:root[aether-veil], "guard" or "open"); and the panel the
// address bar's shield opens, where Firefox said "Astrelle is on guard" for its own tracking
// protection, says Veil is: how much it blocked on the page (the count on its button), and a
// button for Veil on this site, which opens its own panel (uBlock's, with its switch for the
// site). Firefox's tracking protection stays below, as it was. Without Veil on, the panel says so,
// with a way to turn it on.

const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
import { tr } from "./l10n.mjs";
import { UBLOCK, UBLOCK_WIDGET } from "./veil.mjs";
import { openSettings } from "./about-aether.mjs";

const XUL = "http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul";

export function init(win) {
  const doc = win.document;
  const button = () => {
    const node = CustomizableUI.getWidget(UBLOCK_WIDGET)?.forWindow(win)?.node;
    return node?.querySelector(".unified-extensions-item-action-button") ?? node;
  };

  // Its button: named Veil (uBlock names it after itself), and marked while it's switched off for
  // the page, when its eye opens (uBlock's own picture turns grey then: a file ending "-off").
  const name = target => {
    const tip = target.getAttribute("tooltiptext");
    if (tip?.includes("uBlock Origin")) target.setAttribute("tooltiptext", tip.replaceAll("uBlock Origin", tr("astrelle-veil")));
    const off = /-off\b/.test(target.getAttribute("style") ?? ""); // (its picture is on the button)
    target.closest("toolbaritem")?.toggleAttribute("aether-veil-off", off);
    showState();
  };
  // The address bar's eye: closed while Veil guards this page, open when it's paused or off.
  let on = false;
  const showState = () => {
    const paused = button()?.closest("toolbaritem")?.hasAttribute("aether-veil-off");
    // (Only when it changes: a change here, on the window itself, has every part of it looked at
    // again, and this is asked on every tab switch.)
    const state = on && !paused ? "guard" : "open";
    if (doc.documentElement.getAttribute("aether-veil") !== state) doc.documentElement.setAttribute("aether-veil", state);
  };
  const checkOn = async () => {
    on = !!(await AddonManager.getAddonByID(UBLOCK))?.isActive;
    showState();
  };
  const addons = { onEnabled: checkOn, onDisabled: checkOn, onInstalled: checkOn, onUninstalled: checkOn, onOperationCancelled: checkOn };
  AddonManager.addAddonListener(addons);
  win.addEventListener("unload", () => AddonManager.removeAddonListener(addons), { once: true });
  checkOn();

  const watched = new WeakSet();
  const watch = () => {
    const target = button();
    if (!target || watched.has(target)) return;
    watched.add(target);
    name(target);
    new win.MutationObserver(() => name(target)).observe(target.closest("toolbaritem") ?? target,
      { attributes: true, subtree: true, attributeFilter: ["tooltiptext", "style"] });
  };
  watch();
  const listener = { onWidgetAfterCreation: id => id === UBLOCK_WIDGET && win.setTimeout(watch), onWidgetAdded: id => id === UBLOCK_WIDGET && win.setTimeout(watch) };
  CustomizableUI.addListener(listener);
  win.addEventListener("unload", () => CustomizableUI.removeListener(listener), { once: true });
  // And again on every tab switched to and page loaded: its button can be made after all that (in
  // the add-ons menu), and its picture changes for the page you're on; the eye follows.
  const again = () => {
    watch();
    const target = button();
    if (target) name(target);
    else showState();
  };
  win.gBrowser.tabContainer.addEventListener("TabSelect", () => win.setTimeout(again, 50));
  win.gBrowser.addProgressListener({ onLocationChange: () => win.setTimeout(again, 50) });

  // The panel: Veil's words in place of Firefox's "on guard" ones, in the same card.
  doc.addEventListener("popupshowing", async event => {
    const panel = event.target;
    if (panel.id !== "trustpanel-popup") return;
    const card = doc.getElementById("trustpanel-graphic-section-text");
    if (!card) return;
    let veil = card.querySelector(".aether-veil");
    if (!veil) {
      veil = doc.createXULElement("vbox");
      veil.className = "aether-veil";
      veil.append(
        Object.assign(doc.createXULElement("label"), { className: "trustpanel-header aether-veil-header" }),
        Object.assign(doc.createXULElement("label"), { className: "aether-veil-description" }),
      );
      const action = doc.createElementNS("http://www.w3.org/1999/xhtml", "moz-button");
      action.className = "aether-veil-action";
      action.addEventListener("click", () => {
        const open = panel.hasAttribute("aether-veil");
        panel.hidePopup();
        if (open) {
          // Its own panel, as a click on its button opens it (in the add-ons menu, that first).
          const target = button();
          const inMenu = CustomizableUI.getPlacementOfWidget(UBLOCK_WIDGET)?.area === CustomizableUI.AREA_ADDONS;
          (inMenu ? win.gUnifiedExtensions.openPanel(null, "extension_browser_action_popup") : Promise.resolve())
            .then(() => target?.dispatchEvent(new win.CustomEvent("command", { bubbles: true, cancelable: true })));
        } else {
          openSettings(win, "protection");
        }
      });
      veil.append(action);
      card.append(veil);
    }
    const addon = await AddonManager.getAddonByID(UBLOCK);
    const on = !!addon?.isActive;
    const target = button();
    const paused = on && target?.closest("toolbaritem")?.hasAttribute("aether-veil-off");
    const count = target?.getAttribute("badge") || "0";
    panel.toggleAttribute("aether-veil", on);
    panel.toggleAttribute("aether-veil-open", !on || paused); // its eye, open
    const [header, description] = veil.querySelectorAll("label");
    header.value = on ? tr("astrelle-veil-on-guard") : tr("astrelle-veil-off");
    description.value = !on ? tr("astrelle-veil-off-description")
      : paused ? tr("astrelle-veil-paused")
      : tr("astrelle-veil-blocked", { count: /^\d+$/.test(count) ? Number(count) : count });
    veil.querySelector("moz-button").label = on ? tr("astrelle-veil-site") : tr("astrelle-veil-turn-on");
  }, true);
}
