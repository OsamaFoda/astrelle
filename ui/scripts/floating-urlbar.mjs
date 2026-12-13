// One search, floating, as Zen has it: as soon as you go to search in the address bar (you type
// or paste in it, click in it, open its suggestions, or ask for it: Ctrl+L), it leaves its place
// in the sidebar (or on top) and glides to the middle of the window, wider, over the page, which
// dims; Enter, Esc or a click on the page (which does what it would), and it glides back. Not when
// Firefox puts the cursor in it for you (a new tab, the start): it waits in its place till you type. It's Firefox's own address bar, so everything it finds comes with it: history,
// bookmarks, open tabs, search suggestions, the search engines' shortcuts, quick actions. And in
// compact mode the bars stay away while you type (styles/aether.css).
//
// The glide is the bar's own move and stretch, on the graphics card, on the tab highlight's
// spring; with reduced motion, it's simply there. Off in Astrelle Settings ("Floating search",
// aether.urlbar.float).

import { SPRING } from "./tab-lens.mjs";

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

  // From where it was to where it is now: moved and stretched there, then let go.
  const glide = (from, duration) => {
    const to = urlbar.getBoundingClientRect();
    if (reducedMotion.matches || !from.width || !to.width) return;
    const dx = from.left - to.left, dy = from.top - to.top;
    const sx = from.width / to.width, sy = from.height / to.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01) return;
    urlbar.animate([{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
                    { transformOrigin: "0 0", transform: "none" }], { duration, easing: SPRING });
  };

  const floatUp = () => {
    if (urlbar.hasAttribute("aether-floating") || !Services.prefs.getBoolPref(PREF, true)) return;
    const from = urlbar.getBoundingClientRect();
    urlbar.setAttribute("aether-floating", "");
    scrim.hidden = false;
    if (!reducedMotion.matches) scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    glide(from, 420);
  };
  const settle = () => {
    if (!urlbar.hasAttribute("aether-floating")) return;
    const from = urlbar.getBoundingClientRect();
    urlbar.removeAttribute("aether-floating");
    glide(from, 340);
    if (reducedMotion.matches) {
      scrim.hidden = true;
      return;
    }
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in" })
      .finished.then(() => !urlbar.hasAttribute("aether-floating") && (scrim.hidden = true), () => {});
  };

  urlbar.addEventListener("input", floatUp, true);
  urlbar.addEventListener("mousedown", event => {
    if (event.button === 0 && event.target.closest?.(".urlbar-input-box")) floatUp();
  }, true);
  new win.MutationObserver(() => urlbar.hasAttribute("open") && floatUp())
    .observe(urlbar, { attributes: true, attributeFilter: ["open"] });
  // (Ctrl+L, F6, Alt+D: after Firefox has put the cursor there.)
  doc.getElementById("Browser:OpenLocation")?.addEventListener("command", floatUp);
  // Back once the focus has left it altogether: not to its own parts (the search engine
  // switcher's button and menu are inside it).
  urlbar.addEventListener("blur", () => win.setTimeout(() => {
    if (urlbar.hasAttribute("focused") || urlbar.contains(doc.activeElement)
        || urlbar.querySelector(".searchmode-switcher-panel-list[open]")) return;
    settle();
  }, 0), true);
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
}
