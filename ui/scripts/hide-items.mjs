// Hide distracting items (as Safari does): right-click a banner, a pop-up or anything in the way,
// choose "Hide this", and it's gone, on this site, next time too. "Show what you hid on this site"
// brings it all back. The choices are kept per site in astrelle-hidden.json in the profile (not
// from private windows: there, things are hidden for now only).
//
// The page side runs in the pages' own processes, which are sandboxed and can't read Astrelle's
// files; so it's handed over as a frame script whose code is in its own address (pageSide below).
import { tr } from "./l10n.mjs";
import { commandById, shortcutsOf } from "./commands.mjs";

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");

const FILE = () => PathUtils.join(PathUtils.profileDir, "astrelle-hidden.json");
const MSG = "Astrelle:HideItems:";
let rules = {}; // site -> selectors
const loading = IOUtils.readJSON(FILE()).then(read => (rules = read), () => {});
const save = () => IOUtils.writeJSON(FILE(), rules, { tmpPath: FILE() + ".tmp" });

// In each page: what was right-clicked, hidden when "Hide this" is chosen; and what was hidden on
// the site before, hidden again as it loads, by a style sheet of the browser's own (which a page's
// rules can't stop).
function pageSide() {
  let target = null, uri = null, hidden = [];
  const web = () => /^https?:$/.test(content.location.protocol);
  // What "this" is: a banner or pop-up's whole box (the outermost fixed or sticky one around what
  // was clicked, unless it covers most of the page), else the box it's in, not a word of it.
  const pick = node => {
    let el = node?.nodeType === 1 ? node : node?.parentElement;
    if (!el) return null;
    const doc = el.ownerDocument, win = doc.defaultView;
    const top = e => !e || e === doc.body || e === doc.documentElement;
    const area = e => { const r = e.getBoundingClientRect(); return r.width * r.height; };
    const most = win.innerWidth * win.innerHeight * 0.6;
    let floating = null;
    for (let e = el; !top(e); e = e.parentElement) {
      const position = win.getComputedStyle(e).position;
      if ((position === "fixed" || position === "sticky") && area(e) < most) floating = e;
    }
    if (floating) return floating;
    while (!top(el.parentElement) && area(el) < 40 * 40) el = el.parentElement;
    return top(el) ? null : el;
  };
  // A selector that finds it again next time: from the nearest stable id, else from the top.
  const selectorOf = el => {
    const doc = el.ownerDocument, escape = doc.defaultView.CSS.escape;
    const parts = [];
    for (let e = el; e && e !== doc.documentElement; e = e.parentElement) {
      if (e.id && !/\d{3,}/.test(e.id) && doc.querySelectorAll(`#${escape(e.id)}`).length === 1) {
        parts.unshift(`#${escape(e.id)}`);
        break;
      }
      let n = 1;
      for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.localName === e.localName) n++;
      parts.unshift(`${e.localName}:nth-of-type(${n})`);
    }
    return parts.join(" > ");
  };
  let sheetSelectors = [];
  const sheet = selectors => {
    sheetSelectors = selectors;
    const utils = content.windowUtils;
    if (uri) try { utils.removeSheetUsingURIString(uri, utils.AUTHOR_SHEET); } catch {}
    uri = selectors.length ? "data:text/css," + encodeURIComponent(selectors.map(s => `${s}{display:none!important}`).join("\n")) : null;
    if (uri) utils.loadSheetUsingURIString(uri, utils.AUTHOR_SHEET);
  };
  // Gone as dust (Safari's "snap"): captured once, small (dust needs no detail), its pixels
  // scattered over a few layers, the left side's in the first, and the layers drifting off and
  // fading one after another: moving and fading only, which the graphics card does. Brought back,
  // the same in reverse: the dust gathers into place, then it's there. With reduced motion asked
  // for, a short fade either way.
  const pictures = new WeakMap(); // what each was like when it went: for its way back
  const reduced = () => content.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = el => {
    const r = el.getBoundingClientRect(), win = el.ownerDocument.defaultView;
    const x = Math.max(0, r.left), y = Math.max(0, r.top);
    return { x, y, w: Math.min(r.right, win.innerWidth) - x, h: Math.min(r.bottom, win.innerHeight) - y };
  };
  const dust = (doc, { pixels, cw, ch }, { x, y, w, h }, back) => {
    const win = doc.defaultView, LAYERS = 14;
    const layers = Array.from({ length: LAYERS }, () => new Uint8ClampedArray(cw * ch * 4));
    for (let py = 0; py < ch; py++) {
      for (let px = 0; px < cw; px++) {
        const i = (py * cw + px) * 4;
        if (!pixels[i + 3]) continue;
        const n = Math.min(LAYERS - 1, Math.floor(LAYERS * (0.65 * px / cw + 0.35 * Math.random())));
        layers[n].set(pixels.subarray(i, i + 4), i);
      }
    }
    const holder = doc.createElement("div");
    holder.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${w}px;height:${h}px;pointer-events:none;z-index:2147483647;contain:layout`;
    const moves = layers.map((layer, n) => {
      const c = doc.createElement("canvas");
      c.width = cw;
      c.height = ch;
      c.getContext("2d").putImageData(new win.ImageData(Components.utils.cloneInto(layer, win), cw, ch), 0, 0);
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      holder.append(c);
      const dx = 40 + Math.random() * 90, dy = -30 - Math.random() * 70, turn = (Math.random() - 0.5) * 0.5;
      const away = { transform: `translate(${dx}px, ${dy}px) rotate(${turn}rad)`, opacity: 0 }, here = { transform: "none", opacity: 1 };
      return c.animate(back ? [away, here] : [here, away], back
        ? { duration: 650 + Math.random() * 250, delay: (LAYERS - 1 - n) * 30, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "both" }
        : { duration: 900 + Math.random() * 400, delay: n * 45, easing: "cubic-bezier(0.3, 0.1, 0.6, 1)", fill: "forwards" });
    });
    doc.documentElement.append(holder);
    const done = Promise.all(moves.map(m => m.finished)).catch(() => {});
    done.then(() => holder.remove());
    return done;
  };
  const snap = el => {
    const doc = el.ownerDocument, win = doc.defaultView;
    const hideNow = () => el.style.setProperty("display", "none", "important");
    const { x, y, w, h } = box(el);
    if (w < 4 || h < 4) return hideNow();
    if (reduced()) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(hideNow, hideNow);
      return;
    }
    const scale = Math.min(1, Math.sqrt(40000 / (w * h)));
    const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    const shot = doc.createElement("canvas");
    shot.width = cw;
    shot.height = ch;
    const g = shot.getContext("2d");
    g.scale(scale, scale);
    g.drawWindow(win, x + win.scrollX, y + win.scrollY, w, h, "rgba(0,0,0,0)");
    const picture = { pixels: new Uint8ClampedArray(Components.utils.waiveXrays(g.getImageData(0, 0, cw, ch).data)), cw, ch };
    pictures.set(el, picture);
    hideNow();
    dust(doc, picture, { x, y, w, h }, false);
  };
  // Back: shown (by `show`), kept invisible while its dust gathers where it now is, then there.
  const unsnap = (el, show) => {
    show();
    const picture = pictures.get(el);
    const place = box(el);
    if (reduced() || !picture || place.w < 4 || place.h < 4) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
      return;
    }
    el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 900, fill: "forwards" }).id = "astrelle-unsnap";
    dust(el.ownerDocument, picture, place, true).then(() => {
      for (const a of el.getAnimations()) if (a.id === "astrelle-unsnap") a.cancel();
    });
  };

  // Clear distractions: everything floating over the page or stuck to it (banners, pop-ups and
  // their backdrops, sticky headers and footers, chat bubbles), and scrolling a pop-up had locked
  // unlocked. Not the page itself when it's laid out fixed, as a web app's whole window is.
  let cleared = [], unlocked = [];
  const distractions = () => {
    const doc = content.document, win = content;
    const found = [];
    let pageText = null;
    for (const e of doc.body?.querySelectorAll("*") ?? []) {
      if (found.some(f => f.contains(e))) continue;
      const style = win.getComputedStyle(e);
      if ((style.position !== "fixed" && style.position !== "sticky") || style.display === "none" || style.visibility === "hidden") continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.width * r.height > win.innerWidth * win.innerHeight * 0.85) {
        pageText ??= (doc.body.innerText || "").length || 1;
        if ((e.innerText || "").length > pageText * 0.5) continue;
      }
      found.push(e);
    }
    return found;
  };
  const clean = () => {
    const doc = content.document;
    for (const el of distractions()) {
      cleared.push([el, el.style.getPropertyValue("display"), el.style.getPropertyPriority("display")]);
      snap(el);
    }
    for (const el of [doc.documentElement, doc.body]) {
      if (!el || content.getComputedStyle(el).overflowY !== "hidden") continue;
      unlocked.push([el, el.style.getPropertyValue("overflow"), el.style.getPropertyPriority("overflow")]);
      el.style.setProperty("overflow", "auto", "important");
    }
  };
  const restore = () => {
    for (const [el, value, priority] of cleared) unsnap(el, () => (value ? el.style.setProperty("display", value, priority) : el.style.removeProperty("display")));
    for (const [el, value, priority] of unlocked) value ? el.style.setProperty("overflow", value, priority) : el.style.removeProperty("overflow");
    cleared = [];
    unlocked = [];
  };
  addMessageListener("Astrelle:HideItems:clean", () => {
    if (!web()) return sendAsyncMessage("Astrelle:HideItems:cleaned", { on: false, n: 0 });
    if (cleared.length || unlocked.length) {
      restore();
      return sendAsyncMessage("Astrelle:HideItems:cleaned", { on: false, n: 0 });
    }
    clean();
    sendAsyncMessage("Astrelle:HideItems:cleaned", { on: true, n: cleared.length });
  });

  addEventListener("contextmenu", event => { target = event.composedTarget ?? event.target; }, true);
  addEventListener("DOMContentLoaded", event => {
    if (event.target !== content.document || !web()) return;
    uri = null;
    hidden = [];
    cleared = [];
    unlocked = [];
    sheet(sendSyncMessage("Astrelle:HideItems:rules", { host: content.location.hostname })[0] ?? []);
  });
  addMessageListener("Astrelle:HideItems:hide", () => {
    const el = web() && pick(target);
    if (el) {
      snap(el);
      hidden.push(el);
    }
    sendAsyncMessage("Astrelle:HideItems:hidden", { selector: el ? selectorOf(el) : null });
  });
  addMessageListener("Astrelle:HideItems:show", () => {
    // Hidden before this page loaded (by the sheet): back with a fade; hidden now: as dust.
    const earlier = sheetSelectors.flatMap(s => [...content.document.querySelectorAll(s)]);
    sheet([]);
    for (const el of earlier) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    for (const el of hidden) unsnap(el, () => el.style.removeProperty("display"));
    hidden = [];
  });
  // (For the tests: how many of these are showing.)
  addMessageListener("Astrelle:HideItems:count", ({ data }) => {
    sendAsyncMessage("Astrelle:HideItems:counted", { n: data.selectors.filter(s => [...content.document.querySelectorAll(s)].some(e => e.getClientRects().length)).length });
  });
}

let started = false;
function start() {
  if (started) return;
  started = true;
  Services.mm.addMessageListener(MSG + "rules", ({ data }) => rules[data.host] ?? []);
  Services.mm.loadFrameScript("data:application/javascript;charset=utf-8," + encodeURIComponent(`(${pageSide})();`), true);
}

// Asks the page in a browser, and waits for its answer.
export function ask(browser, name, data = {}, answer) {
  const mm = browser.messageManager;
  return new Promise(resolve => {
    const done = message => {
      mm.removeMessageListener(MSG + answer, done);
      resolve(message.data);
    };
    if (answer) mm.addMessageListener(MSG + answer, done);
    mm.sendAsyncMessage(MSG + name, data);
    if (!answer) resolve(null);
  });
}

// Clear distractions on the page in this window's tab, or bring them back if they're cleared.
const cleanedIn = new WeakSet(); // browsers whose page is cleared
export async function cleanPage(win) {
  start();
  const browser = win.gBrowser.selectedBrowser;
  const { on } = await ask(browser, "clean", {}, "cleaned");
  if (on) cleanedIn.add(browser);
  else cleanedIn.delete(browser);
  win.document.getElementById("aether-clean-button")?.toggleAttribute("cleaned", on);
  return on;
}

// Its button (a broom), in the address bar beside the star: on web pages, lit while the page is cleared.
function cleanButton(win) {
  const doc = win.document;
  const button = doc.createXULElement("hbox");
  button.id = "aether-clean-button";
  button.className = "urlbar-page-action";
  button.setAttribute("role", "button");
  button.append(Object.assign(doc.createXULElement("image"), { className: "urlbar-icon" }));
  doc.getElementById("page-action-buttons")?.prepend(button);
  button.addEventListener("click", event => event.button === 0 && cleanPage(win));
  button.addEventListener("mouseover", () => {
    const keys = shortcutsOf(commandById("clean-page"))[0] ?? "";
    button.setAttribute("tooltiptext", tr(button.hasAttribute("cleaned") ? "astrelle-clean-page-undo" : "astrelle-clean-page", { keys }));
  });
  const update = () => {
    const browser = win.gBrowser.selectedBrowser;
    button.hidden = !/^https?$/.test(browser.currentURI.scheme);
    button.toggleAttribute("cleaned", cleanedIn.has(browser));
  };
  win.gBrowser.addProgressListener({
    onLocationChange(webProgress, request, location, flags) {
      if (!webProgress.isTopLevel) return;
      if (!(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT)) cleanedIn.delete(win.gBrowser.selectedBrowser);
      update();
    },
  });
  win.gBrowser.tabContainer.addEventListener("TabSelect", update);
  update();
}

export function init(win) {
  start();
  cleanButton(win);
  const doc = win.document;
  const menu = doc.getElementById("contentAreaContextMenu");
  if (!menu) return;
  const separator = doc.createXULElement("menuseparator");
  const hide = doc.createXULElement("menuitem");
  const show = doc.createXULElement("menuitem");
  hide.id = "aether-hide-item";
  show.id = "aether-show-hidden";
  menu.append(separator, hide, show);

  const browser = () => win.gBrowser.selectedBrowser;
  const host = () => win.gBrowser.currentURI.host;
  const shownHere = new Set(); // sites with something hidden that isn't saved (private windows)

  menu.addEventListener("popupshowing", event => {
    if (event.target !== menu) return;
    const context = win.gContextMenu;
    const web = /^https?$/.test(win.gBrowser.currentURI.scheme) && context && !context.onEditable && !context.inFrame;
    separator.hidden = hide.hidden = !web;
    show.hidden = !web || !(rules[host()]?.length || shownHere.has(host()));
    hide.setAttribute("label", tr("astrelle-hide-item"));
    show.setAttribute("label", tr("astrelle-show-hidden"));
  });
  hide.addEventListener("command", async () => {
    const site = host();
    // Once the menu has gone, so the dust isn't drifting away under it.
    if (menu.state !== "closed") await new Promise(resolve => menu.addEventListener("popuphidden", resolve, { once: true }));
    await new Promise(resolve => win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)));
    const { selector } = await ask(browser(), "hide", {}, "hidden");
    if (!selector) return;
    if (PrivateBrowsingUtils.isWindowPrivate(win)) return shownHere.add(site);
    await loading;
    rules[site] = [...new Set([...(rules[site] ?? []), selector])];
    await save();
  });
  show.addEventListener("command", async () => {
    const site = host();
    shownHere.delete(site);
    ask(browser(), "show");
    await loading;
    if (!rules[site]) return;
    delete rules[site];
    await save();
  });
}
