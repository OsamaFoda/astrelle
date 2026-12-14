// One search, floating, as Zen has it: as soon as you go to search in the address bar (you type
// or paste in it, click in it, open its suggestions, or ask for it: Ctrl+L), it leaves its place
// in the sidebar (or on top) and glides to the middle of the window, wider, over the page, which
// dims; Enter, Esc or a click anywhere else (which does what it would), and it glides back. Not when
// Firefox puts the cursor in it for you (a new tab, the start): it waits in its place till you type. It's Firefox's own address bar, so everything it finds comes with it: history,
// bookmarks, open tabs, search suggestions, the search engines' shortcuts, quick actions. And in
// compact mode the bars stay away while you type (styles/aether.css).
//
// The glide, on the graphics card: its box moves and stretches from where it was to where it's
// going, and what's in it (the words, the buttons) only moves and fades in as the box arrives,
// never stretched; the suggestions under it fade in as the box grows down to them. With reduced
// motion, it's simply there. Off in Astrelle Settings ("Floating search", aether.urlbar.float).

import { moveAndStretch } from "./motion.mjs";

// Unhurried, and seen all the way: it gathers speed and slows evenly, never darting across.
const CALM = "cubic-bezier(0.4, 0, 0.2, 1)";

const PREF = "aether.urlbar.float";

export function init(win) {
  const doc = win.document;
  const urlbar = doc.getElementById("urlbar");
  if (!urlbar) return;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");

  const scrim = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
  scrim.id = "aether-urlbar-scrim";
  scrim.hidden = true;
  doc.documentElement.append(scrim);
  // (A click outside it goes through to what's there, a shortcut on the New Tab page say: the
  // address bar loses the focus and glides back, styles/aether.css.)

  const box = () => urlbar.querySelector(".urlbar-background");
  const row = () => urlbar.querySelector(".urlbar-input-container");
  const list = () => urlbar.querySelector(".urlbarView");

  // The box's glide: from a rectangle to where it's laid out now, moved and stretched, then let
  // go. Where it's seen meanwhile is between the two, as far as the glide has gone.
  let boxGlide = null, boxFrom = null, boxTo = null;
  const glideBox = (from, duration) => {
    boxGlide?.cancel();
    boxGlide = null;
    boxTo = box()?.getBoundingClientRect();
    if (reducedMotion.matches || !from?.width || !boxTo?.width) return;
    const [dx, dy] = [from.left - boxTo.left, from.top - boxTo.top];
    const [sx, sy] = [from.width / boxTo.width, from.height / boxTo.height];
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    boxFrom = from;
    boxGlide = box().animate([{ transform: moveAndStretch(box(), dx, dy, sx, sy) }, { transform: "none" }], { duration, easing: CALM });
    // Its big soft shadow (floating, styles/aether.css) waits till it's there, then fades in: drawn
    // again at every size on the way, it cost frames.
    if (urlbar.hasAttribute("aether-floating")) {
      box().animate([{ opacity: 0 }, { opacity: 0, offset: duration / (duration + 180) }, { opacity: 1 }],
        { duration: duration + 180, pseudoElement: "::after" });
    }
  };
  const boxSeen = () => {
    const p = boxGlide?.playState === "running" ? boxGlide.effect.getComputedTiming().progress : null;
    if (p === null || p === undefined) return boxTo;
    const at = key => boxFrom[key] + (boxTo[key] - boxFrom[key]) * p;
    return { left: at("left"), top: at("top"), width: at("width"), height: at("height") };
  };
  // What's in the box (the words, the buttons) only moves, a little way with it, fading in as the
  // box arrives, once it's grown big enough to hold it (from a split pane's Search, a small
  // button, it had stuck out of it): never stretched.
  const glideRow = (from, duration) => {
    const to = row()?.getBoundingClientRect();
    if (reducedMotion.matches || !from?.width || !to?.width) return;
    const [dx, dy] = [from.left - to.left, from.top + from.height / 2 - (to.top + to.height / 2)];
    row().animate([{ opacity: 0, transform: `translate(${dx / 6}px, ${dy / 6}px)` }, { opacity: 1, transform: "none" }],
      { duration: duration * 0.38, delay: duration * 0.62, easing: CALM, fill: "backwards" });
  };

  let origin = null; // where it floats out of, this once: a split pane's Search (below)
  let returnTo = null; // and that Search, which it goes back into
  // Back into a split pane's Search it came out of: its box shrinks into the button, fading as it
  // gets there (the pane's bar out meanwhile, to be seen), then is back in its own place.
  const shrinkInto = (from, button, duration) => {
    const bar = button.closest(".aether-pane-bar");
    if (bar) {
      bar.setAttribute("aether-hint", "");
      win.setTimeout(() => bar.removeAttribute("aether-hint"), duration + 500);
    }
    // Where the button will be, its bar out (it may be on its way in, or still hidden): its own
    // place in the bar, which is where it is.
    const b = bar?.getBoundingClientRect();
    const into = b ? { left: b.left + button.offsetLeft, top: b.top + button.offsetTop, width: button.offsetWidth, height: button.offsetHeight }
      : button.getBoundingClientRect();
    boxGlide?.cancel();
    boxGlide = null;
    boxTo = box()?.getBoundingClientRect();
    if (reducedMotion.matches || !from?.width || !boxTo?.width || !into.width) return;
    const at = q => moveAndStretch(box(), q.left - boxTo.left, q.top - boxTo.top, q.width / boxTo.width, q.height / boxTo.height);
    const end = duration / (duration + 220);
    boxGlide = box().animate([
      { transform: at(from), opacity: 1, easing: CALM },
      { opacity: 1, offset: end * 0.6 },
      { transform: at(into), opacity: 0, offset: end },
      { transform: "none", opacity: 0, offset: end + 0.0001, easing: "ease-out" },
      { transform: "none", opacity: 1 },
    ], { duration: duration + 220 });
  };
  const floatUp = () => {
    if (urlbar.hasAttribute("aether-floating") || !Services.prefs.getBoolPref(PREF, true)) return;
    const [fromBox, fromRow] = origin ? [origin, origin] : [box()?.getBoundingClientRect(), row()?.getBoundingClientRect()];
    if (!origin) returnTo = null;
    origin = null;
    urlbar.setAttribute("aether-floating", "");
    scrim.hidden = false;
    if (!reducedMotion.matches) scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-in-out" });
    glideBox(fromBox, 700);
    glideRow(fromRow, 700);
  };
  const settle = () => {
    if (!urlbar.hasAttribute("aether-floating")) return;
    const [fromBox, fromRow] = [box()?.getBoundingClientRect(), row()?.getBoundingClientRect()];
    const button = returnTo?.isConnected && returnTo.checkVisibility() ? returnTo : null;
    returnTo = null;
    urlbar.removeAttribute("aether-floating");
    if (button) shrinkInto(fromBox, button, 460);
    else glideBox(fromBox, 520);
    glideRow(fromRow, 520);
    if (reducedMotion.matches) {
      scrim.hidden = true;
      return;
    }
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in-out" })
      .finished.then(() => !urlbar.hasAttribute("aether-floating") && (scrim.hidden = true), () => {});
  };

  urlbar.addEventListener("input", floatUp, true);
  urlbar.addEventListener("mousedown", event => {
    if (event.button === 0 && event.target.closest?.(".urlbar-input-box")) floatUp();
  }, true);
  // Its suggestions opening or closing under it as it floats: the box goes on from where it's seen
  // to its new size (it may still be on its way), and they fade in as it reaches them.
  new win.MutationObserver(() => {
    if (!urlbar.hasAttribute("aether-floating")) {
      if (urlbar.hasAttribute("open")) floatUp();
      return;
    }
    glideBox(boxSeen(), 380);
    if (urlbar.hasAttribute("open") && !reducedMotion.matches) {
      list()?.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }],
        { duration: 180, delay: 270, easing: CALM, fill: "backwards" });
    }
  }).observe(urlbar, { attributes: true, attributeFilter: ["open"] });
  // (Ctrl+L, F6, Alt+D: after Firefox has put the cursor there.)
  doc.getElementById("Browser:OpenLocation")?.addEventListener("command", floatUp);
  // Back once the focus has left it altogether: not to its own parts (the search engine
  // switcher's button and menu are inside it), nor while a menu or panel of its own is open (the
  // site's permissions, Veil's), opened from it as it floats: once that's closed, if the focus
  // isn't back in it.
  const ownPopupOpen = () => [...doc.querySelectorAll("panel[panelopen], menupopup[open]")]
    .some(popup => popup.anchorNode && urlbar.contains(popup.anchorNode));
  const leftAltogether = () => !urlbar.hasAttribute("focused") && !urlbar.contains(doc.activeElement)
    && !urlbar.querySelector(".searchmode-switcher-panel-list[open]") && !ownPopupOpen();
  urlbar.addEventListener("blur", () => win.setTimeout(() => leftAltogether() && settle(), 0), true);
  doc.addEventListener("popuphidden", () => urlbar.hasAttribute("aether-floating") && win.setTimeout(() => leftAltogether() && settle(), 0), true);
  // A click anywhere else puts it back: on the page (which then has the focus), and on the bars
  // and sidebar around it too, which take no focus, so it had kept it and stayed. Not in its own
  // menus and panels.
  win.addEventListener("mousedown", event => {
    if (!urlbar.hasAttribute("aether-floating")) return;
    const path = event.composedPath();
    if (path.includes(urlbar) || path.some(node => ["menupopup", "panel", "menu"].includes(node.localName))) return;
    win.gBrowser.selectedBrowser.focus();
  }, true);
  // A split pane's own Search, in its bar (scripts/split-view.mjs), once that pane is the tab
  // you're on: it floats out of that button, for that pane. (Not floating: the cursor goes to the
  // address bar, as Ctrl+L.)
  urlbar.addEventListener("AetherSearchFrom", event => {
    const button = event.detail;
    origin = Services.prefs.getBoolPref(PREF, true) ? button.getBoundingClientRect() : null;
    returnTo = origin ? button : null;
    win.gURLBar.select();
    floatUp();
  });
  // Esc that has nothing else to do (no suggestions to close, nothing typed to undo): back to the
  // page, as in Zen. Firefox's own Escs first.
  urlbar.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !urlbar.hasAttribute("aether-floating")) return;
    const idle = !win.gURLBar.view.isOpen && !(win.gURLBar.valueIsTyped && win.gURLBar.value);
    if (idle) win.setTimeout(() => urlbar.hasAttribute("aether-floating") && win.gBrowser.selectedBrowser.focus(), 0);
  }, true);
  // Going full screen, or customizing the toolbars: back in its place; and so when it's switched
  // off (Astrelle Settings, "Floating search").
  win.addEventListener("fullscreen", settle);
  win.addEventListener("beforecustomization", settle);
  const switched = () => !Services.prefs.getBoolPref(PREF, true) && settle();
  Services.prefs.addObserver(PREF, switched);
  win.addEventListener("unload", () => Services.prefs.removeObserver(PREF, switched), { once: true });
  warmFirstSearch(win);
}

// The address bar's first search loaded the code its results need as it floated out: frames lost,
// once. Loaded beforehand instead, when the browser has nothing else to do: code only, no search is
// made and nothing is sent.
const FIRST_SEARCH = [
  "moz-src:///browser/components/urlbar/UrlbarTokenizer.sys.mjs",
  "chrome://browser/content/urlbar/UrlbarResult.mjs",
  "moz-src:///browser/components/urlbar/QuickActionsLoaderDefault.sys.mjs",
  "resource://gre/modules/KeywordUtils.sys.mjs",
  "resource://gre/modules/UrlUtils.sys.mjs",
  "resource://gre/modules/ExtensionSearchHandler.sys.mjs",
  "resource://gre/modules/components-utils/JsonSchemaValidator.sys.mjs",
];
let warmed = false;

function warmFirstSearch(win) {
  if (warmed) return;
  warmed = true;
  win.setTimeout(() => ChromeUtils.idleDispatch(() => {
    for (const url of FIRST_SEARCH) {
      try {
        ChromeUtils.importESModule(url);
      } catch {} // (moved in a newer Firefox: its first search loads it, as before)
    }
  }, { timeout: 10000 }), 1000);
}
