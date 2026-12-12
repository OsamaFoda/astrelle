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
  const dust = (doc, { pixels, cw, ch }, { x, y, w, h }, back, wait = 0) => {
    const win = doc.defaultView, LAYERS = 20;
    const layers = Array.from({ length: LAYERS }, () => new Uint8ClampedArray(cw * ch * 4));
    for (let py = 0; py < ch; py++) {
      for (let px = 0; px < cw; px++) {
        const i = (py * cw + px) * 4;
        if (!pixels[i + 3]) continue;
        // The left side's pixels in the first layers: it sweeps away from the left.
        const n = Math.min(LAYERS - 1, Math.floor(LAYERS * (0.75 * px / cw + 0.25 * Math.random())));
        layers[n].set(pixels.subarray(i, i + 4), i);
      }
    }
    const holder = doc.createElement("div");
    holder.setAttribute("data-astrelle-dust", "");
    holder.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${w}px;height:${h}px;pointer-events:none;z-index:2147483647;contain:layout`;
    const moves = layers.map((layer, n) => {
      const c = doc.createElement("canvas");
      c.width = cw;
      c.height = ch;
      c.getContext("2d").putImageData(new win.ImageData(Components.utils.cloneInto(layer, win), cw, ch), 0, 0);
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      holder.append(c);
      // Off and up, in a curve, a little larger as it scatters.
      const dx = 50 + Math.random() * 110, dy = -40 - Math.random() * 80, turn = (Math.random() - 0.5) * 0.6;
      const here = { transform: "none", opacity: 1, offset: 0 };
      const midway = { transform: `translate(${dx * 0.3}px, ${dy * 0.15}px) rotate(${turn * 0.3}rad)`, opacity: 0.85, offset: 0.35 };
      const away = { transform: `translate(${dx}px, ${dy}px) rotate(${turn}rad) scale(1.08)`, opacity: 0, offset: 1 };
      return c.animate(back ? [{ ...away, offset: 0 }, { ...midway, offset: 0.65 }, { ...here, offset: 1 }] : [here, midway, away], back
        ? { duration: 750 + Math.random() * 300, delay: wait + (LAYERS - 1 - n) * 25, easing: "cubic-bezier(0.25, 0.8, 0.35, 1)", fill: "both" }
        : { duration: 1100 + Math.random() * 500, delay: wait + n * 35, easing: "cubic-bezier(0.55, 0, 0.8, 0.6)", fill: "both" });
    });
    doc.documentElement.append(holder);
    const done = Promise.all(moves.map(m => m.finished)).catch(() => {});
    done.then(() => holder.remove());
    return done;
  };
  const snap = (el, wait = 0) => {
    const doc = el.ownerDocument, win = doc.defaultView;
    const hideNow = () => el.style.setProperty("display", "none", "important");
    const { x, y, w, h } = box(el);
    if (w < 4 || h < 4) return hideNow();
    // A backdrop (a tint over the whole page) fades; dust is for things. Reduced motion: a fade.
    if (reduced() || w * h > win.innerWidth * win.innerHeight * 0.85) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced() ? 250 : 450, delay: wait }).finished.then(hideNow, hideNow);
      return;
    }
    const scale = Math.min(1, Math.sqrt(60000 / (w * h)));
    const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    const capture = () => {
      const shot = doc.createElement("canvas");
      shot.width = cw;
      shot.height = ch;
      const g = shot.getContext("2d");
      g.scale(scale, scale);
      g.drawWindow(win, x + win.scrollX, y + win.scrollY, w, h, "rgba(0,0,0,0)");
      return new Uint8ClampedArray(Components.utils.waiveXrays(g.getImageData(0, 0, cw, ch).data));
    };
    // Only what goes: the area before and after, and of it only the pixels that changed (not the
    // page behind it, which stays). Nothing visible went (an invisible layer): no dust.
    const pixels = capture();
    hideNow();
    const after = capture();
    let changed = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const same = Math.abs(pixels[i] - after[i]) + Math.abs(pixels[i + 1] - after[i + 1]) + Math.abs(pixels[i + 2] - after[i + 2]) < 18;
      if (same) pixels[i + 3] = 0;
      else changed++;
    }
    if (changed < (cw * ch) / 50) return;
    const picture = { pixels, cw, ch };
    pictures.set(el, picture);
    dust(doc, picture, { x, y, w, h }, false, wait);
  };
  // Back: shown (by `show`), kept invisible while its dust gathers where it now is, then there.
  const unsnap = (el, show, wait = 0) => {
    show();
    const picture = pictures.get(el);
    const place = box(el);
    if (reduced() || !picture || place.w < 4 || place.h < 4) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
      return;
    }
    el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1500, fill: "forwards" }).id = "astrelle-unsnap";
    dust(el.ownerDocument, picture, place, true, wait).then(() => {
      for (const a of el.getAnimations()) if (a.id === "astrelle-unsnap") a.cancel();
    });
  };

  // Clear distractions. Removed: cookie and consent banners; pop-ups and their backdrops
  // (dialogs, newsletter and sign-up boxes, "get the app" and notification prompts, overlays);
  // chat bubbles and widgets; floating mini video players; banner bars stuck to the top or bottom
  // edge; and while the page stays cleared, any of these that turn up later. Kept: the site's
  // own slim menu bar, sticky headers and sidebars within the page, what you're typing in, and a
  // web app laid out fixed (its whole window). Looked for inside page components too (shadow DOM,
  // closed ones included), where consent banners often are.
  const CONSENT = /cookie|consent|gdpr|ccpa|onetrust|optanon|cookiebot|didomi|usercentrics|quantcast|truste|cookielaw|\\bcmp\\b|sp_message|fc-consent|iubenda|termly|osano/i;
  const CONSENT_TEXT = /cookie|consent|كوكيز|ملفات تعريف الارتباط|اتفاقية|Datenschutz|cookies/i;
  const CHAT = /intercom|drift|zendesk|zopim|crisp|tawk|tidio|freshchat|freshdesk|livechat|olark|hubspot-messages|chat-widget|chatwidget|messenger|helpscout|beacon/i;
  const PROMPT = /newsletter|subscribe|sign-?up|signup|register|get-?the-?app|open-?in-?app|download-?app|smart-?banner|app-?banner|notification|push-?prompt|paywall|modal|popup|pop-up|overlay|backdrop|interstitial|promo|lightbox/i;
  let cleared = [], unlocked = [], watching = null;
  const nameOf = e => `${e.id} ${typeof e.className === "string" ? e.className : ""} ${e.getAttribute("aria-label") ?? ""} ${e.getAttribute("role") ?? ""} ${e.localName}`;
  const within = (outer, e) => {
    for (let n = e; n; n = n.parentNode ?? n.host) if (n === outer) return true;
    return false;
  };
  const everything = root => {
    const all = [];
    for (const e of root.querySelectorAll("*")) {
      all.push(e);
      const shadow = e.openOrClosedShadowRoot;
      if (shadow) all.push(...everything(shadow));
    }
    return all;
  };
  const distractions = () => {
    const doc = content.document, win = content;
    if (!doc.body) return [];
    const vw = win.innerWidth, vh = win.innerHeight;
    const typing = doc.activeElement;
    const found = [];
    let pageText = null;
    for (const e of everything(doc.body)) {
      if (e.hasAttribute("data-astrelle-dust") || e.parentElement?.hasAttribute("data-astrelle-dust")) continue;
      if (found.some(f => within(f, e)) || cleared.some(([c]) => within(c, e))) continue;
      const style = win.getComputedStyle(e);
      const position = style.position;
      if (style.display === "none" || style.visibility === "hidden") continue;
      const name = nameOf(e);
      const dialog = e.localName === "dialog" || /\b(alertdialog|dialog)\b/.test(e.getAttribute("role") ?? "") || e.getAttribute("aria-modal") === "true";
      const floating = position === "fixed" || position === "sticky";
      const overlay = position === "absolute" && (Number(style.zIndex) || 0) >= 100 && (dialog || PROMPT.test(name) || CONSENT.test(name));
      if (!floating && !overlay) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh) continue;
      if (style.pointerEvents === "none" && !dialog) continue;   // a decorative layer: nothing to click, nothing in the way
      if (typing && typing !== doc.body && within(e, typing)) continue;
      const area = (r.width * r.height) / (vw * vh);
      const text = () => (e.innerText || "");
      if (area > 0.85) {
        pageText ??= (doc.body.innerText || "").length || 1;
        if (text().length > pageText * 0.5) continue;                  // the page itself, laid out fixed
        found.push(e);                                                 // a backdrop, or a pop-up covering it all
        continue;
      }
      const atTop = r.top <= 8, atBottom = r.bottom >= vh - 8;
      const menu = /\b(header|nav)\b/.test(e.localName) || /\b(banner|navigation)\b/.test(e.getAttribute("role") ?? "") || !!e.querySelector?.("nav");
      if (menu && atTop && r.height < vh * 0.2 && !CONSENT.test(name) && !PROMPT.test(name)) continue;   // the site's menu
      const corner = r.width < vw * 0.45 && r.height < vh * 0.6 && r.bottom > vh * 0.55;
      const video = !!e.querySelector?.("video") && area < 0.4;
      if (CONSENT.test(name) || CHAT.test(name) || PROMPT.test(name) || dialog || video
          || ((atTop || atBottom) && r.width > vw * 0.5 && r.height < vh * 0.35 && CONSENT_TEXT.test(text().slice(0, 600)))
          || (atBottom && r.width > vw * 0.5 && r.height < vh * 0.35 && !menu)
          || (corner && position === "fixed" && (e.querySelector?.("iframe") || r.width < 140))) found.push(e);
    }
    return found;
  };
  const clear = list => {
    list.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    list.forEach((el, i) => {
      cleared.push([el, el.style.getPropertyValue("display"), el.style.getPropertyPriority("display")]);
      snap(el, Math.min(i, 6) * 90);
    });
  };
  const clean = () => {
    const doc = content.document;
    clear(distractions());
    for (const el of [doc.documentElement, doc.body]) {
      if (!el || content.getComputedStyle(el).overflowY !== "hidden") continue;
      unlocked.push([el, el.style.getPropertyValue("overflow"), el.style.getPropertyPriority("overflow")]);
      el.style.setProperty("overflow", "auto", "important");
    }
    // While it stays cleared, what turns up later goes too (a pop-up after a few seconds).
    let pending = 0;
    watching = new content.MutationObserver(() => {
      content.clearTimeout(pending);
      pending = content.setTimeout(() => watching && clear(distractions()), 400);
    });
    watching.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
  };
  const restore = () => {
    watching?.disconnect();
    watching = null;
    cleared.forEach(([el, value, priority], i) => unsnap(el, () => (value ? el.style.setProperty("display", value, priority) : el.style.removeProperty("display")), Math.min(i, 6) * 70));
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
    watching?.disconnect();
    watching = null;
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
    const all = everything(content.document);
    sendAsyncMessage("Astrelle:HideItems:counted", { n: data.selectors.filter(s => all.some(e => e.matches(s) && e.getClientRects().length)).length });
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
    // (Only when it changes: on every tab switch, the address bar was laid out again for nothing.)
    const hidden = !/^https?$/.test(browser.currentURI.scheme);
    if (button.hidden !== hidden) button.hidden = hidden;
    if (button.hasAttribute("cleaned") !== cleanedIn.has(browser)) button.toggleAttribute("cleaned", cleanedIn.has(browser));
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
