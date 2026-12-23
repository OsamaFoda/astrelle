// Applies Astrelle's interface to every browser window: stylesheets as soon as a window's
// document exists, how it looks (EARLY) once it's loaded, both before it's first drawn (so there's
// no flash of plain Firefox), and the rest of the scripts once the window is ready.

const BASE = "chrome://aether/content/";
const BROWSER_WINDOW = "chrome://browser/content/browser.xhtml";

const STYLES = ["styles/palettes.css", "styles/aether.css"];
// The scripts with a part that sets how a window looks (`early`): its colours, Frosted Glass, the
// wallpaper, compact mode, where "+ New Tab" and the address bar are, the sidebar's tools' tile.
// Run when the window has loaded, before it's first drawn; importing them then also puts their
// toolbar buttons there from the start. (The address bar's last: it measures the toolbar, buttons
// and all.)
const EARLY = ["scripts/palette.mjs", "scripts/liquid-glass.mjs", "scripts/wallpaper.mjs", "scripts/compact-mode.mjs", "scripts/new-tab-position.mjs", "scripts/split-view.mjs", "scripts/workspaces.mjs", "scripts/sidebar-panels.mjs", "scripts/sidebar-urlbar.mjs", "scripts/notification-bars.mjs"];
const SCRIPTS = ["scripts/app-icon.mjs", "scripts/floating-urlbar.mjs", "scripts/tab-close.mjs", "scripts/tab-open.mjs", "scripts/tab-pin.mjs", "scripts/tab-lens.mjs", "scripts/loading-star.mjs", "scripts/new-tab-position.mjs", "scripts/compact-mode.mjs", "scripts/hover-glass.mjs", "scripts/newtab.mjs", "scripts/peek.mjs", "scripts/workspaces.mjs", "scripts/own-pins.mjs", "scripts/split-view.mjs", "scripts/tab-drag.mjs", "scripts/media-controls.mjs", "scripts/video-dock.mjs", "scripts/quiet-restore.mjs", "scripts/notification-bars.mjs", "scripts/liquid-glass.mjs", "scripts/wallpaper.mjs", "scripts/sip.mjs", "scripts/welcome.mjs", "scripts/languages.mjs", "scripts/updates.mjs", "scripts/veil.mjs", "scripts/veil-panel.mjs", "scripts/about-aether.mjs", "scripts/customize-sidebar.mjs", "scripts/sidebar-panels.mjs", "scripts/toolbar.mjs", "scripts/site-endings.mjs", "scripts/command-palette.mjs", "scripts/closed-tabs-menu.mjs", "scripts/hide-items.mjs", "scripts/ip-protection-off.mjs"];

// The brand name in Firefox's Fluent strings (branding/brand.ftl), from ui/branding/ (see
// chrome.manifest). It's the only file there, so Firefox doesn't look in ui/ for the others.
// Astrelle's own strings (ui/locales/<folder>/astrelle/*.ftl), one source per translation, each
// serving the Firefox languages it's for (scripts/astrelle-locales.mjs); for anything else
// Firefox falls back to English. English also has Astrelle's names for Firefox's features
// (toolkit/branding/brandings.ftl); with a language pack, the pack's language gets its own
// (scripts/langpack-brand.mjs, which also rebrands each pack as it starts, before any window).
const { TRANSLATIONS } = ChromeUtils.importESModule(BASE + "scripts/astrelle-locales.mjs");
const STRINGS = ["browser", "newtab", "settings", "welcome"];
ChromeUtils.importESModule(BASE + "scripts/langpack-brand.mjs").init();
L10nRegistry.getInstance().registerSources([
  new L10nFileSource("astrelle-brand", "app", Services.locale.packagedLocales, BASE, {}, [BASE + "branding/brand.ftl"]),
  ...Object.entries(TRANSLATIONS).map(([folder, locales]) => {
    const path = `${BASE}locales/${folder}/`;
    const files = STRINGS.map(file => `${path}astrelle/${file}.ftl`);
    if (folder === "en-US") files.push(`${path}toolkit/branding/brandings.ftl`);
    return new L10nFileSource(`astrelle-${folder}`, "app", locales, path, {}, files);
  }),
]);

// Icons in sight from the start that came a few pictures after their buttons, asked for only as the
// buttons were made: Astrelle's own (Split View's and Compact Mode's at the sidebar's foot, made as
// the window loads, EARLY; the private window's by "+ New Tab") and the sidebar's tools' on their
// tile there (Firefox makes those a moment after the window is first drawn). Asked for with the
// window's own, they're drawn with their buttons.
const ICONS = ["chrome://browser/skin/split-view-left-16.svg", "chrome://browser/skin/sidebar-collapsed.svg", "chrome://browser/skin/privateBrowsing.svg",
  "chrome://global/skin/icons/settings.svg", "chrome://global/skin/icons/highlights.svg", "chrome://browser/skin/synced-tabs.svg",
  "chrome://browser/skin/history.svg", "chrome://browser/skin/bookmark-hollow.svg"];

function addStyles(win) {
  for (const sheet of STYLES) {
    win.windowUtils.loadSheetUsingURIString(BASE + sheet, win.windowUtils.AUTHOR_SHEET);
  }
  for (const url of ICONS) new win.Image().src = url;
}

function lookEarly(win) {
  for (const script of EARLY) {
    try {
      ChromeUtils.importESModule(BASE + script).early?.(win);
    } catch (e) {
      console.error(`Astrelle: ${script} failed early`, e);
    }
  }
  // Nothing moves in a window that hasn't been drawn yet: what changed just now is where it ends
  // (compact mode's bars away), not seen gliding there from where Firefox had first laid it out.
  for (const animation of win.document.getAnimations()) {
    if (animation.transitionProperty) animation.finish();
  }
}

async function runScripts(win) {
  for (const script of SCRIPTS) {
    try {
      const module = ChromeUtils.importESModule(BASE + script);
      await module.init?.(win);
    } catch (e) {
      console.error(`Astrelle: ${script} failed`, e);
    }
  }
}

Services.obs.addObserver(subject => {
  subject.addEventListener("DOMContentLoaded", () => {
    if (subject.location.href !== BROWSER_WINDOW) return;
    addStyles(subject);
    // (After Firefox's own start on load, which has the sidebar in its place by then.)
    subject.addEventListener("load", () => lookEarly(subject), { once: true });
  }, { once: true });
}, "domwindowopened");

Services.obs.addObserver(win => runScripts(win), "browser-delayed-startup-finished");
