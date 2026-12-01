// Veil where you'd look for it. Its button (uBlock Origin's, at the sidebar's foot or on the toolbar)
// is Veil's closed eye in the colour theme's colour, open while it's off for the page
// (styles/aether.css), named Veil; and the panel the
// address bar's shield opens, where Firefox said "Astrelle is on guard" for its own tracking
// protection, says Veil is: how much it blocked on the page (the count on its button), and a
// button for Veil on this site, which opens its own panel (uBlock's, with its switch for the
// site). Firefox's tracking protection stays below, as it was. Without Veil on, the panel says so,
// with a way to turn it on.

const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
import { tr } from "./l10n.mjs";
import { UBLOCK, UBLOCK_WIDGET } from "./veil.mjs";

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
    const off = /-off\b/.test(target.closest("toolbaritem, toolbarbutton")?.getAttribute("style") ?? "");
    target.closest("toolbaritem, toolbarbutton")?.toggleAttribute("aether-veil-off", off);
  };
  const watched = new WeakSet();
  const watch = () => {
    const target = button();
    if (!target || watched.has(target)) return;
    watched.add(target);
    name(target);
    new win.MutationObserver(() => name(target)).observe(target.closest("toolbaritem, toolbarbutton") ?? target,
      { attributes: true, subtree: true, attributeFilter: ["tooltiptext", "style"] });
  };
  watch();
  const listener = { onWidgetAfterCreation: id => id === UBLOCK_WIDGET && win.setTimeout(watch), onWidgetAdded: id => id === UBLOCK_WIDGET && win.setTimeout(watch) };
  CustomizableUI.addListener(listener);
  win.addEventListener("unload", () => CustomizableUI.removeListener(listener), { once: true });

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
          // Its own panel, as a click on its button opens it.
          const target = button();
          target?.dispatchEvent(new win.CustomEvent("command", { bubbles: true, cancelable: true }));
        } else {
          win.switchToTabHavingURI("about:astrelle#protection", true, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
        }
      });
      veil.append(action);
      card.append(veil);
    }
    const addon = await AddonManager.getAddonByID(UBLOCK);
    const on = !!addon?.isActive;
    const target = button();
    const paused = on && target?.closest("toolbaritem, toolbarbutton")?.hasAttribute("aether-veil-off");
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
