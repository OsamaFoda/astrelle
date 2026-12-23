// Compact mode: the sidebar (or, with top tabs, the toolbar) slides away so the page fills the
// window, and comes back, pushing the page aside, when the mouse reaches that edge or the address
// bar is focused. Toggled with Ctrl+Alt+C (⌘⌥B on a Mac; scripts/commands.mjs), its toolbar button, or "Compact Mode" in the sidebar
// and toolbar right-click menus; remembered in the aether.compactMode pref. The look is in aether.css.
//
// With tabs down the side, compact mode is the only way the sidebar hides: it's otherwise always
// there and expanded, with the address bar in it. Firefox's own sidebar button and Ctrl+Alt+Z,
// which would collapse it to icons or hide it (tabs and all), toggle compact mode instead, and
// its "Expand sidebar on hover" (in its Settings) turns compact mode on rather than running its
// own hover tracking, which fought this and made the sidebar flicker.

const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
import { tr } from "./l10n.mjs";
import { commandById, shortcutsOf } from "./commands.mjs";
import { GLIDE, MOVE } from "./motion.mjs";

const PREF = "aether.compactMode";
// How the bars come out: "push" the page aside (or down), or float "over" it (Astrelle Settings).
const REVEAL = "aether.compactReveal";
const VERTICAL_TABS = "sidebar.verticalTabs";
const VISIBILITY = "sidebar.visibility";
const MENUS = ["toolbar-context-menu", "sidebar-context-menu"];
const WIDGET = "aether-compact-mode";

// A toolbar button too, so it's easy to find. (Its shortcut, from Astrelle's list: scripts/commands.mjs.)
const tooltip = tr("astrelle-compact-mode-tooltip", { keys: shortcutsOf(commandById("compact-mode"))[0] });
try {
  CustomizableUI.createWidget({
    id: WIDGET,
    label: tr("astrelle-compact-mode"),
    tooltiptext: tooltip,
    defaultArea: CustomizableUI.AREA_NAVBAR,
    overflows: false, // always visible, never tucked into the » menu
    onCreated(node) {
      node.setAttribute("overflows", "false");
    },
    onCommand() {
      Services.prefs.setBoolPref(PREF, !Services.prefs.getBoolPref(PREF, false));
    },
  });
} catch {
  // Already created this session.
}

// Compact or not, as soon as the window has loaded (boot.sys.mjs): it's first drawn without its
// bars, rather than with them and then seen sending them away. (The rest once it's ready: init.)
export function early(win) {
  const root = win.document.documentElement;
  root.toggleAttribute("aether-compact", Services.prefs.getBoolPref(PREF, false) && !win.SidebarController?.inSingleTabWindow);
  root.toggleAttribute("aether-over", Services.prefs.getStringPref(REVEAL, "push") === "over");
  root.toggleAttribute("aether-vertical", Services.prefs.getBoolPref(VERTICAL_TABS, false));
}

export function init(win) {
  const doc = win.document;
  const root = doc.documentElement;

  // A thin strip along the edge that reveals the hidden bar when the mouse touches it.
  const edge = doc.createElement("div");
  edge.id = "aether-edge";
  doc.getElementById("browser").append(edge);

  let leaving = 0, letGo = null; // (letGo: below, with what holds the bars out)
  const update = () => {
    // Not in a site's popup window, which has no sidebar or toolbar to hide, nor while customizing
    // the toolbar, which needs it there to drag buttons onto.
    const compact = Services.prefs.getBoolPref(PREF, false) && !win.SidebarController.inSingleTabWindow &&
      !root.hasAttribute("customizing");
    // Switched on or off, bars kept out from before go too.
    if (compact !== root.hasAttribute("aether-compact")) root.removeAttribute("aether-kept");
    // Switched on: the sidebar and toolbar leave at once, together (styles/aether.css,
    // [aether-leaving]), marked before they start so the usual pause can't take hold.
    if (compact && !root.hasAttribute("aether-compact")) {
      letGo?.();
      root.setAttribute("aether-leaving", "");
      win.clearTimeout(leaving);
      leaving = win.setTimeout(() => root.removeAttribute("aether-leaving"), 700);
      // Switched on with the mouse on the bars (its button, a menu in them): they go anyway, and
      // the mouse being there doesn't bring them back until it has left them (styles/aether.css,
      // [aether-dismissed]). Otherwise they'd stay out until the mouse moved off them.
      const bars = ["sidebar-container", "navigator-toolbox"].map(id => doc.getElementById(id));
      root.toggleAttribute("aether-dismissed", bars.some(bar => bar?.matches(":hover")));
    }
    if (!compact) root.removeAttribute("aether-dismissed");
    // Switched on, the page glides out to its new width with the bars, moved there: it takes the
    // width at once (its width changing on every frame of the glide had it laid out again on
    // every frame), from where it was.
    const page = doc.getElementById("tabbrowser-tabbox");
    const from = compact && root.hasAttribute("aether-leaving") && !root.hasAttribute("aether-compact") && page
      && win.windowUtils.getBoundsWithoutFlushing(page);
    root.toggleAttribute("aether-compact", compact);
    if (from?.width && !win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const to = page.getBoundingClientRect();
      const dx = from.left - to.left, dy = from.top - to.top;
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) page.animate([{ translate: `${dx}px ${dy}px`, offset: 0 }], { duration: MOVE, easing: GLIDE });
    }
    root.toggleAttribute("aether-over", Services.prefs.getStringPref(REVEAL, "push") === "over");
    root.toggleAttribute("aether-vertical", Services.prefs.getBoolPref(VERTICAL_TABS, false));
    doc.getElementById(WIDGET)?.toggleAttribute("checked", Services.prefs.getBoolPref(PREF, false));
    keepSidebar();
    tuckToolsAway();
  };
  const toggle = () => Services.prefs.setBoolPref(PREF, !Services.prefs.getBoolPref(PREF, false));
  const vertical = () => Services.prefs.getBoolPref(VERTICAL_TABS, false);

  const sidebar = win.SidebarController;
  const firefoxToggle = sidebar.handleToolbarButtonClick;
  sidebar.handleToolbarButtonClick = function () {
    return vertical() ? toggle() : firefoxToggle.call(this);
  };

  const firefoxExpandOnHover = sidebar.toggleExpandOnHover;
  sidebar.toggleExpandOnHover = function (enabled, ...rest) {
    return firefoxExpandOnHover.call(this, enabled && !vertical(), ...rest);
  };

  const container = doc.getElementById("sidebar-container");
  const keepSidebar = () => {
    if (!vertical() || !sidebar._state || sidebar.inSingleTabWindow) return; // Firefox hides it in a popup
    const visibility = Services.prefs.getStringPref(VISIBILITY, "always-show");
    if (visibility !== "always-show") {
      if (visibility === "expand-on-hover") Services.prefs.setBoolPref(PREF, true);
      Services.prefs.setStringPref(VISIBILITY, "always-show"); // Firefox then shows and expands it
    } else if (container.hidden || !container.hasAttribute("sidebar-launcher-expanded")) {
      sidebar._state.updateVisibility(true, true);
    }
  };
  // With top tabs Firefox keeps a strip of sidebar tools down the left; tuck it away (Ctrl+Alt+Z
  // brings it back), so the page gets the whole width under the toolbar.
  let wasVertical = null;
  const tuckToolsAway = () => {
    if (!vertical() && wasVertical !== false) win.setTimeout(() => sidebar._state?.updateVisibility(false), 300);
    wasVertical = vertical();
  };
  new win.MutationObserver(keepSidebar).observe(container, {
    attributes: true,
    attributeFilter: ["sidebar-launcher-expanded", "hidden"],
  });

  // Hidden, the sidebar waits just past the window's edge, where Firefox's check of its tool
  // buttons found none of them fitting: it hid them all, with copies in its "more tools" menu, and
  // as the sidebar slid back showed them again one by one, buttons popping in mid-glide and the
  // sidebar rebuilt on frames that came late. What that check sees while the sidebar is away or on
  // its way is now left unsaid; once it's in its place, the check looks again and is told.
  const tools = doc.querySelector("sidebar-main");
  const firefoxToolsObservers = tools?.createToolsObservers;
  if (firefoxToolsObservers) {
    const away = () => {
      const sliding = container.getAnimations().some(a => a.playState === "running" && /^(transform|translate)$/.test(a.transitionProperty));
      const r = container.getBoundingClientRect();
      return sliding || (r.width > 0 && (r.left < -0.5 || r.right > win.innerWidth + 0.5));
    };
    tools.createToolsObservers = function () {
      const Observer = win.IntersectionObserver;
      win.IntersectionObserver = class extends Observer {
        constructor(tell, options) {
          super((entries, observer) => away() || tell(entries, observer), options);
        }
      };
      try {
        return firefoxToolsObservers.call(this);
      } finally {
        win.IntersectionObserver = Observer;
      }
    };
    const lookAgain = () => {
      const observer = tools._toolsIntersectionObserver;
      for (const button of tools.allButtons ?? []) {
        if (!button.hasAttribute("view")) continue;
        observer.unobserve(button);
        observer.observe(button);
      }
    };
    tools._toolsIntersectionObserver?.disconnect();
    tools._toolsResizeObserver?.disconnect();
    tools.createToolsObservers();
    tools.requestUpdate(); // (which has the new check watch its buttons)
    container.addEventListener("transitionend", event => {
      if (event.target === container && /^(transform|translate)$/.test(event.propertyName) && !away()) lookAgain();
    });
  }

  for (const id of MENUS) {
    const menu = doc.getElementById(id);
    if (!menu) continue;
    const item = doc.createXULElement("menuitem");
    item.setAttribute("type", "checkbox");
    item.setAttribute("label", tr("astrelle-compact-mode"));
    item.setAttribute("acceltext", shortcutsOf(commandById("compact-mode"))[0]);
    item.addEventListener("command", toggle);
    menu.prepend(item);
    menu.addEventListener("popupshowing", () => {
      item.toggleAttribute("checked", Services.prefs.getBoolPref(PREF, false));
    });
  }

  // Focusing the address bar shows it for a moment (styles/aether.css, [aether-just-focused]);
  // after that only typing or its suggestions keep the bars out. Coming back to the window hands
  // the address bar its focus back by itself: then the bars stay as they were when you left, out
  // for as long as it keeps focus if they were out, and hidden if they were hidden.
  const urlbar = doc.getElementById("urlbar");
  let justFocused = 0;
  let returning = false, returned = 0, wasOut = false;
  win.addEventListener("deactivate", () => {
    returning = true;
    const bars = doc.getElementById(vertical() ? "sidebar-container" : "navigator-toolbox").getBoundingClientRect();
    // (Bars that are there because compact mode is off, or a sidebar panel is open, aren't out:
    // kept, they'd stay when it's switched on or the panel closes.)
    const forPanel = vertical() && !doc.getElementById("sidebar-box").hidden;
    // (Hidden, the top toolbar rests faded out with its last 8 px over the page's top margin.)
    wasOut = root.hasAttribute("aether-compact") && !forPanel && (vertical() ? bars.right > 0 && bars.left < win.innerWidth : bars.bottom > 8);
    // Leaving takes the address bar's focus, which would hide the bars while you're away.
    root.toggleAttribute("aether-kept", wasOut);
  });
  win.addEventListener("activate", () => {
    win.clearTimeout(returned);
    returned = win.setTimeout(() => {
      returning = false;
      // Back by clicking the page, not the address bar: now its list can go.
      if (!urlbar.hasAttribute("focused")) view.close();
      for (const { popup, anchor } of closedByLeaving.splice(0)) reopen(popup, anchor);
    }, 300);
  });

  // Dismissed bars (switched on from them) answer the mouse again once it's somewhere else, or at
  // once for the address bar's focus (Ctrl+L) or a menu opened from them.
  const undismiss = () => root.removeAttribute("aether-dismissed");
  win.addEventListener("mousemove", e => root.hasAttribute("aether-dismissed") && !inBars(e.target) && undismiss(), true);
  win.addEventListener("popupshown", e => inBars(e.target.triggerNode ?? e.target.anchorNode) && undismiss(), true);
  doc.getElementById("urlbar")?.addEventListener("focus", undismiss, true);

  // Bars kept out stay out until you've been and gone from them, clicked elsewhere (the address
  // bar losing focus, below), or switched tabs.
  const release = () => doc.hasFocus() && root.removeAttribute("aether-kept");
  for (const id of ["sidebar-container", "navigator-toolbox"]) doc.getElementById(id)?.addEventListener("mouseleave", release);
  win.addEventListener("mousedown", e => inBars(e.target) || release(), true);
  win.gBrowser.tabContainer.addEventListener("TabSelect", release);

  // Switching to another app closes menus and panels (the desktop does it, and Astrelle can't stop
  // it), so the ones opened from a button there open again when you come back. (Right-click menus
  // can't: they belong to the click that opened them.)
  const closedByLeaving = [];
  let recentlyClosed = [];
  // Not the ones that come and go by themselves: tooltips, tab and tab group previews, the
  // "Saved" hint, the address bar's.
  const passing = popup => popup.localName === "tooltip" || popup.getAttribute("role") === "tooltip" ||
    ["tabgroup-preview-panel", "confirmation-hint"].includes(popup.id) || popup.closest?.("#urlbar");
  const anchors = new WeakMap(); // Firefox forgets a popup's anchor before it says it's closed
  win.addEventListener("popupshowing", e => {
    if (e.target.anchorNode) anchors.set(e.target, e.target.anchorNode);
    // Back by opening something else: that's what you came back for.
    if (!passing(e.target)) closedByLeaving.length = 0;
  }, true);
  // Not one closed by choosing something in it, like New window, which then takes you away.
  // (Panels close on the click, before its command; Enter in them clicks too.)
  let chose = 0;
  for (const type of ["mouseup", "click", "command"]) {
    win.addEventListener(type, e => e.target.closest?.("panel, menupopup") && (chose = Date.now()), true);
  }
  win.addEventListener("popuphidden", e => {
    const popup = e.target, anchor = anchors.get(popup);
    if (!anchor || passing(popup) || Date.now() - chose < 500) return;
    recentlyClosed.push({ popup, anchor, when: Date.now() });
    recentlyClosed = recentlyClosed.filter(c => Date.now() - c.when < 500);
  }, true);
  win.addEventListener("deactivate", () => {
    closedByLeaving.push(...recentlyClosed.filter(c => Date.now() - c.when < 500));
    recentlyClosed = [];
  });
  const reopen = (popup, anchor) => {
    if (!anchor.isConnected) return;
    if (popup.id === "appMenu-popup") win.PanelUI.show();
    else if (popup.querySelector("panelmultiview")) win.PanelMultiView.openPopup(popup, anchor, { position: "bottomleft topleft" }).catch(() => {});
    else if ("open" in anchor && anchor.getAttribute("type") === "menu") anchor.open = true;
    else popup.openPopup(anchor, { position: "bottomleft topleft" });
  };

  // The address bar's list of suggestions stays open while you're away from the window, rather
  // than closing because the window lost focus.
  const view = win.gURLBar.view;
  const close = view.close;
  view.close = function (...args) {
    if (!doc.hasFocus()) return;
    return close.apply(this, args);
  };
  urlbar?.addEventListener("focus", () => {
    win.clearTimeout(justFocused);
    if (returning) {
      urlbar.toggleAttribute("aether-just-focused", wasOut); // until it loses focus
      return;
    }
    // (Not with the search floating, which comes out to the middle when you go to search: a new
    // tab or window puts the cursor there by itself, and the bars came out for nothing.)
    if (Services.prefs.getBoolPref("aether.urlbar.float", true)) return;
    urlbar.setAttribute("aether-just-focused", "");
    justFocused = win.setTimeout(() => urlbar.removeAttribute("aether-just-focused"), 2500);
  }, true);
  urlbar?.addEventListener("blur", () => {
    if (!returning) release();
    win.clearTimeout(justFocused);
    urlbar.removeAttribute("aether-just-focused");
  }, true);

  // A menu or panel opened from the sidebar or toolbar (a right-click, the containers menu of "+",
  // a tab group's name and colour) is a window of its own, so using it takes the mouse off them:
  // hold them out until it closes.
  const toolbox = doc.getElementById("navigator-toolbox");
  // (In full screen the toolbar is Firefox's own, along the top, apart from the sidebar.)
  const inBars = node => {
    const toolbar = root.hasAttribute("inFullscreen") ? null : toolbox;
    for (let n = node; n; n = n.parentNode ?? n.host) {
      if (n === container || n === toolbar) return true;
    }
    return false;
  };
  const held = new Set();
  const hold = () => root.toggleAttribute("aether-hold", held.size > 0);
  win.addEventListener("popupshown", event => {
    const popup = event.target;
    const from = popup.triggerNode ?? popup.anchorNode;
    // (Not one opened from the floating search, as its trust button's, the site's permissions and
    // Veil: it floats out of the toolbar, over the page, and the sidebar came out behind it.)
    if (!passing(popup) && inBars(from) && !from?.closest?.("#urlbar[aether-floating]")) {
      held.add(popup);
      hold();
    }
  }, true);
  win.addEventListener("popuphidden", event => {
    if (held.delete(event.target)) hold();
  }, true);
  // So does dragging something out of them (a tab, to move it): while it's dragged the mouse isn't
  // seen to be on them, and they'd slide away from under it.
  const DRAG = "drag";
  win.addEventListener("dragstart", event => {
    if (inBars(event.target)) {
      held.add(DRAG);
      hold();
    }
  }, true);
  win.addEventListener("dragend", () => {
    if (held.delete(DRAG)) hold();
  }, true);
  // Their end can go unheard (what was dragged, or the menu, taken out of the window meanwhile), and
  // the bars then stayed out for good, compact mode switched off and on again or not. So as the mouse
  // moves, which it isn't seen to while something's dragged, only what's really still going holds them.
  letGo = () => {
    if (!held.size) return;
    let dragging = false;
    try {
      dragging = !!Cc["@mozilla.org/widget/dragservice;1"].getService(Ci.nsIDragService).getCurrentSession(win);
    } catch {} // (none to be had without a screen, as in the tests)
    for (const what of held) {
      if (what === DRAG ? !dragging : what.localName && (!what.isConnected || what.state === "closed")) held.delete(what);
    }
    hold();
  };
  win.addEventListener("mousemove", letGo, true);
  // And a page whose glass hasn't heard they're leaving (scripts/hover-glass.mjs), a moment.
  win.addEventListener("AstrelleBarsHold", event => {
    held.add(event.detail);
    hold();
  });
  win.addEventListener("AstrelleBarsRelease", event => {
    if (held.delete(event.detail)) hold();
  });

  new win.MutationObserver(update).observe(root, { attributes: true, attributeFilter: ["customizing"] });
  Services.prefs.addObserver(PREF, update);
  Services.prefs.addObserver(VERTICAL_TABS, update);
  Services.prefs.addObserver(REVEAL, update);
  win.addEventListener("unload", () => {
    Services.prefs.removeObserver(PREF, update);
    Services.prefs.removeObserver(VERTICAL_TABS, update);
    Services.prefs.removeObserver(REVEAL, update);
  }, { once: true });
  update();
}
