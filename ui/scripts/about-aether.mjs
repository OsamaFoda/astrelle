// Astrelle Settings (settings/, every Astrelle setting on one page) at about:astrelle, and the ways to
// it: "Astrelle Settings" in the ≡ menu, "Astrelle" at the top of Firefox's own Settings, and
// "Astrelle Settings…" in the sidebar and toolbar right-click menus. They open it inside Firefox's
// Settings, as a section of its own beside Firefox's list of sections (about:preferences#astrelle),
// not in a tab of its own; about:astrelle still opens it alone.

import { starURL } from "./app-icon.mjs";
import { tr } from "./l10n.mjs";
import { follow } from "./palette.mjs";

const PAGE = "chrome://aether/content/settings/settings.html";
const ABOUT = "about:astrelle";
const MENUS = ["toolbar-context-menu", "sidebar-context-menu"];

// about:astrelle serves the page itself, so it keeps the page's privileges and loads in this
// (the main) process, like about:preferences. about:astrelle-welcome does the same for the welcome,
// so the address bar names Astrelle there too, not a chrome:// address.
const aboutPage = page => ({
  QueryInterface: ChromeUtils.generateQI(["nsIAboutModule"]),
  newChannel(uri, loadInfo) {
    const channel = Services.io.newChannelFromURIWithLoadInfo(Services.io.newURI(page), loadInfo);
    channel.originalURI = uri;
    return channel;
  },
  getURIFlags: () => Ci.nsIAboutModule.ALLOW_SCRIPT | Ci.nsIAboutModule.IS_SECURE_CHROME_UI,
  getChromeURI: () => Services.io.newURI(page),
});

export const WELCOME_ABOUT = "about:astrelle-welcome";
const WELCOME_PAGE = "chrome://aether/content/welcome/welcome.html";

// about:aether, from before the browser was called Astrelle, still works.
for (const [what, id, page] of [
  ["astrelle", "{0c5d8e3a-71f4-4b9e-8a26-5d3c9b7e1f42}", PAGE],
  ["aether", "{6f1c7a52-3b0e-4f0a-9d5e-ae7e1e5c2a11}", PAGE],
  ["astrelle-welcome", "{3e8b2f6d-9c41-4a7e-b5d2-71f0c4a9e683}", WELCOME_PAGE],
]) {
  try {
    const module = aboutPage(page);
    Components.manager.QueryInterface(Ci.nsIComponentRegistrar).registerFactory(
      Components.ID(id),
      `about:${what}`,
      `@mozilla.org/network/protocol/about;1?what=${what}`,
      { createInstance: iid => module.QueryInterface(iid) },
    );
  } catch {
    // Already registered this run.
  }
}

const HTML = "http://www.w3.org/1999/xhtml";
const PREFERENCES = "about:preferences#astrelle";

// To Firefox's Settings, at Astrelle's section (and one of its own sections, e.g. "protection"):
// the Settings tab already open, whichever section it's at, or a new one.
export function openSettings(win, section = null) {
  win.aetherSettingsSection = section;
  win.switchToTabHavingURI(PREFERENCES, true, { ignoreFragment: "whenComparing" });
  const page = win.gBrowser.selectedBrowser.contentDocument;
  if (page?.defaultView?.aetherShowAstrelle) page.defaultView.aetherShowAstrelle(section);
}

async function onlyOurPolicies() {
  if (Services.policies.status !== Services.policies.ACTIVE) return false;
  const ours = (await (await fetch("chrome://aether/content/policies.json")).json()).policies;
  return Object.entries(Services.policies.getActivePolicies())
    .every(([name, value]) => name in ours && JSON.stringify(value) === JSON.stringify(ours[name]));
}

// Astrelle's section in Firefox's Settings: the page in a frame beside Firefox's list, in place of
// Firefox's own sections while it's chosen, "Astrelle" marked in the list as Firefox marks its own.
function addSection(win, page) {
  const nav = page.getElementById("categories");
  const firefox = page.getElementById("mainPrefPane");
  if (!nav || !firefox || page.getElementById("category-aether")) return;
  // The theme's colour here too, so the two halves of the page are one.
  for (const sheet of ["palettes", "firefox-settings"]) {
    (page.head ?? page.documentElement).append(Object.assign(page.createElementNS(HTML, "link"),
      { rel: "stylesheet", href: `chrome://aether/content/styles/${sheet}.css` }));
  }
  follow(page, page.defaultView);
  const button = page.createElement("moz-page-nav-button");
  button.id = "category-aether";
  button.setAttribute("view", "paneAstrelle");
  button.setAttribute("iconsrc", starURL());
  button.textContent = "Astrelle";
  nav.prepend(button);
  // Firefox's logo by its "Settings" heading (Astrelle's star, rose gold): with "Astrelle" just under
  // it, in the theme's colour, it was a second star, and another colour. The heading stands alone.
  // (Its insides are made a moment after the page.)
  page.defaultView.customElements.whenDefined("moz-page-nav").then(() => nav.updateComplete).then(() => {
    const style = page.createElementNS(HTML, "style");
    style.textContent = ".logo { display: none !important; }";
    nav.shadowRoot?.append(style);
  });

  // Firefox's "Your browser is being managed by your organization": Astrelle's own policies (its
  // search engine, no telemetry: ui/policies.json) are no organization's, so it shows only when
  // there are others, or other settings for them. (about:policies still lists them.)
  onlyOurPolicies().then(ours => {
    if (!ours) return;
    const style = page.createElementNS(HTML, "style");
    style.textContent = "#policies-container-content { display: none !important; }";
    (page.head ?? page.documentElement).append(style);
  }, error => console.error("Astrelle: policies", error));

  const frame = page.createElementNS(HTML, "iframe");
  frame.id = "aether-settings";
  frame.hidden = true;
  frame.style.cssText = "border: none; width: 100%; min-height: 400px; background: transparent";
  firefox.after(frame);

  const jump = section => {
    if (!section) return;
    const go = () => frame.contentWindow?.aetherShowSection?.(section);
    // (Until its page has come, the frame holds a blank one, complete too.)
    if (frame.contentWindow?.aetherShowSection) go();
    else frame.addEventListener("load", () => win.setTimeout(go, 300), { once: true });
  };
  const show = section => {
    if (!frame.getAttribute("src")) frame.setAttribute("src", ABOUT); // loaded the first time it's chosen
    firefox.hidden = true;
    frame.hidden = false;
    nav.currentView = "paneAstrelle";
    page.querySelector(".main-content")?.scrollTo(0, 0);
    jump(section);
  };
  const hide = () => {
    if (frame.hidden) return;
    frame.hidden = true;
    firefox.hidden = false;
  };
  page.defaultView.aetherShowAstrelle = show;
  button.addEventListener("click", clicked => {
    clicked.stopImmediatePropagation(); // not Firefox's: it knows no such section
    show(null);
  }, true);
  // Any of Firefox's own sections, or a search of its settings, takes its place again.
  nav.addEventListener("click", event => {
    if (event.target !== button && event.target.closest?.("moz-page-nav-button")) hide();
  }, true);
  page.getElementById("searchInput")?.addEventListener("input", hide);
  // Opened at Astrelle's section: once Firefox has shown its own first.
  if (page.location.hash === "#astrelle") {
    page.defaultView.addEventListener("load", () => win.setTimeout(() => {
      show(win.aetherSettingsSection);
      win.aetherSettingsSection = null; // (for this opening of it, not for one from its pinned tab)
    }, 0), { once: true });
  }
}

export function init(win) {
  const doc = win.document;
  const open = () => openSettings(win);

  for (const id of MENUS) {
    const menu = doc.getElementById(id);
    if (!menu) continue;
    const item = doc.createXULElement("menuitem");
    item.setAttribute("label", tr("astrelle-settings-menu"));
    item.addEventListener("command", open);
    menu.prepend(item);
  }

  // The ≡ menu is built the first time it opens.
  win.addEventListener("ViewShowing", event => {
    if (event.target.id !== "appMenu-mainView" || doc.getElementById("appMenu-aether-settings")) return;
    const item = doc.createXULElement("toolbarbutton");
    item.id = "appMenu-aether-settings";
    item.className = "subviewbutton";
    item.setAttribute("label", tr("astrelle-settings"));
    item.addEventListener("command", () => {
      win.PanelUI.hide();
      open();
    });
    doc.getElementById("appMenu-settings-button")?.before(item);
  }, true);

  // Firefox's Settings page loads in this process, so its events reach the window.
  win.addEventListener("DOMContentLoaded", event => {
    const page = event.target;
    if (/^about:(preferences|settings)/.test(page.documentURI ?? "")) addSection(win, page);
  }, true);
}
