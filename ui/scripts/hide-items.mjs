// Hide distracting items (as Safari does): right-click a banner, a pop-up or anything in the way,
// choose "Hide this", and it's gone, on this site, next time too. "Show what you hid on this site"
// brings it all back. The choices are kept per site in astrelle-hidden.json in the profile (not
// from private windows: there, things are hidden for now only).
//
// The page side runs in the pages' own processes, which are sandboxed and can't read Astrelle's
// files; so it's handed over as a frame script whose code is in its own address (pageSide below).
import { tr } from "./l10n.mjs";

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
  const sheet = selectors => {
    const utils = content.windowUtils;
    if (uri) try { utils.removeSheetUsingURIString(uri, utils.AUTHOR_SHEET); } catch {}
    uri = selectors.length ? "data:text/css," + encodeURIComponent(selectors.map(s => `${s}{display:none!important}`).join("\n")) : null;
    if (uri) utils.loadSheetUsingURIString(uri, utils.AUTHOR_SHEET);
  };
  addEventListener("contextmenu", event => { target = event.composedTarget ?? event.target; }, true);
  addEventListener("DOMContentLoaded", event => {
    if (event.target !== content.document || !web()) return;
    uri = null;
    hidden = [];
    sheet(sendSyncMessage("Astrelle:HideItems:rules", { host: content.location.hostname })[0] ?? []);
  });
  addMessageListener("Astrelle:HideItems:hide", () => {
    const el = web() && pick(target);
    if (el) {
      el.style.setProperty("display", "none", "important");
      hidden.push(el);
    }
    sendAsyncMessage("Astrelle:HideItems:hidden", { selector: el ? selectorOf(el) : null });
  });
  addMessageListener("Astrelle:HideItems:show", () => {
    sheet([]);
    for (const el of hidden) el.style.removeProperty("display");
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

export function init(win) {
  start();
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
