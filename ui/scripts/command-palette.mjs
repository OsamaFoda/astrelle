// The command list: Ctrl+Alt+K (⌘⌥P on a Mac), or F2 as in Vivaldi, opens a glass panel at the top of the window
// with a search over every command (scripts/commands.mjs), Astrelle's own and Firefox's everyday
// ones, each with its shortcut on the far side, so nobody has to remember them. Typing narrows it
// (the words in any order, each the start of a word); the arrow keys and Enter, or the mouse, run
// one; Esc or a click outside closes it. With nothing typed, the ones used last come first.
// It also listens for the Astrelle shortcuts no other module listens for (the workspace ones), and
// is "Commands…" in the sidebar and toolbar right-click menus. The look is in aether.css.

import { COMMANDS, commandById, commandForKey, isAvailable, labelOf, run, shortcutNow, shortcutsOf } from "./commands.mjs";
import { tr } from "./l10n.mjs";

const RECENT = "aether.commands.recent"; // the ids of the commands last run from the list, newest first
const MENUS = ["toolbar-context-menu", "sidebar-context-menu"];
const PALETTE = commandById("palette");
// The commands' names and search words (.keywords), and the colour themes' names (settings.ftl).
const l10n = new Localization(["astrelle/browser.ftl", "astrelle/settings.ftl"], true);

// Lower case without accents or punctuation, so "zoom-in" finds "Zoom in" and "reglages" "Réglages".
const plain = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// Whether a word typed starts a word of `text` (" "-led); in Chinese and Japanese, written without
// spaces between words, whether it's anywhere in it.
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const found = (text, word) => text.includes(NO_SPACES.test(word) ? word : " " + word);
// A name's words, and in Arabic each also without its "ال" ("the"), so "مدمج" finds "المدمج".
const searchable = text => {
  const words = plain(text);
  return ` ${words} ${words.replace(/(^| )ال(?=\p{L}{2})/gu, "$1")}`;
};

function recent() {
  try {
    return JSON.parse(Services.prefs.getStringPref(RECENT, "[]"));
  } catch {
    return [];
  }
}

function remember(id) {
  Services.prefs.setStringPref(RECENT, JSON.stringify([id, ...recent().filter(other => other !== id)].slice(0, 5)));
}

export function init(win) {
  const doc = win.document;
  let overlay = null, input = null, list = null, none = null;
  let all = []; // the commands it opened with
  let shown = []; // those showing, in order
  let active = -1; // the highlighted one, an index into them
  let returnTo = null; // what had the keyboard before it opened

  // The commands available now, each with its name, shortcuts and what a search looks through.
  function entries() {
    const commands = COMMANDS.filter(command => isAvailable(command, win));
    const messages = l10n.formatMessagesSync(commands.map(command => ({
      id: labelOf(command),
      args: command.name ? { name: l10n.formatValueSync(command.name) } : undefined,
    })));
    return commands.map((command, i) => {
      const name = messages[i]?.value ?? command.id;
      const keywords = messages[i]?.attributes?.find(a => a.name === "keywords")?.value ?? "";
      return { command, name, keys: shortcutsOf(command, doc), search: searchable(`${name} ${keywords}`), title: searchable(name) };
    });
  }

  function row(entry) {
    const option = doc.createElement("div");
    option.className = "aether-command";
    option.id = `aether-command-${entry.command.id}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    const name = doc.createElement("span");
    name.className = "aether-command-name";
    name.textContent = entry.name;
    option.append(name);
    if (entry.keys.length) {
      // Written left to right in every language, as Firefox's menus write them.
      const keys = doc.createElement("span");
      keys.className = "aether-command-keys";
      keys.setAttribute("dir", "ltr");
      keys.textContent = entry.keys.join("  ");
      option.append(keys);
      option.setAttribute("aria-description", entry.keys.join(", ")); // read out after its name
    }
    option.addEventListener("click", () => choose(entry));
    option.addEventListener("pointermove", () => highlight(shown.indexOf(entry)));
    entry.row = option;
    return option;
  }

  function filter() {
    const words = plain(input.value).split(" ").filter(Boolean);
    let matches = all.filter(entry => words.every(word => found(entry.search, word)));
    if (words.length) {
      // Those whose name has every word before those found only by their other search words.
      const inName = entry => words.every(word => found(entry.title, word));
      matches = [...matches.filter(inName), ...matches.filter(entry => !inName(entry))];
    } else {
      const last = recent();
      const used = last.map(id => matches.find(entry => entry.command.id === id)).filter(Boolean);
      matches = [...used, ...matches.filter(entry => !used.includes(entry))];
    }
    shown = matches;
    list.replaceChildren(...shown.map(entry => entry.row ?? row(entry)));
    none.hidden = shown.length > 0;
    highlight(0);
  }

  function highlight(index) {
    shown[active]?.row.setAttribute("aria-selected", "false");
    shown[active]?.row.removeAttribute("active");
    active = shown.length ? (index + shown.length) % shown.length : -1;
    const entry = shown[active];
    entry?.row.setAttribute("aria-selected", "true");
    entry?.row.setAttribute("active", "");
    entry?.row.scrollIntoView({ block: "nearest" });
    // The screen reader says the highlighted command while the keyboard stays in the search field.
    if (entry) input.setAttribute("aria-activedescendant", entry.row.id);
    else input.removeAttribute("aria-activedescendant");
  }

  function open() {
    if (overlay) return;
    returnTo = Services.focus.focusedElement;
    overlay = doc.createElement("div");
    overlay.id = "aether-commands";
    const card = doc.createElement("div");
    card.className = "aether-commands-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", tr("astrelle-commands"));
    input = doc.createElement("input");
    input.className = "aether-commands-search";
    input.setAttribute("placeholder", tr("astrelle-commands-search"));
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", "aether-commands-list");
    input.setAttribute("aria-label", tr("astrelle-commands-search"));
    list = doc.createElement("div");
    list.id = "aether-commands-list";
    list.className = "aether-commands-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", tr("astrelle-commands"));
    none = doc.createElement("div");
    none.className = "aether-commands-none";
    none.textContent = tr("astrelle-commands-none");
    card.append(input, list, none);
    overlay.append(card);
    // A click outside closes it (and isn't passed on to whatever is under it); one on a command
    // leaves the keyboard in the search field until the click has run it.
    overlay.addEventListener("mousedown", event => {
      if (event.target !== input) event.preventDefault();
      if (!card.contains(event.target)) close();
    });
    input.addEventListener("input", filter);
    input.addEventListener("keydown", onKey);
    // The keyboard going elsewhere in the window (Ctrl+L, a click in a menu) closes it too.
    input.addEventListener("blur", () => win.setTimeout(() => {
      if (overlay && doc.hasFocus() && !card.contains(doc.activeElement)) close({ refocus: false });
    }, 0));
    doc.documentElement.append(overlay);
    all = entries();
    filter();
    input.focus();
  }

  function close({ refocus = true } = {}) {
    if (!overlay) return;
    const closing = overlay;
    overlay = input = list = none = null;
    shown = all = [];
    active = -1;
    closing.setAttribute("closing", "");
    // (Its parts give up their ids at once, for one opened again while this fades.)
    for (const part of closing.querySelectorAll("[id]")) part.removeAttribute("id");
    win.setTimeout(() => closing.remove(), 180);
    if (refocus && returnTo?.isConnected) returnTo.focus();
    else if (refocus) win.gBrowser.selectedBrowser.focus();
    returnTo = null;
  }

  function choose(entry) {
    if (!entry) return;
    close();
    remember(entry.command.id);
    // Once the keyboard is back where it was, so what the command focuses keeps it.
    win.setTimeout(() => {
      try {
        run(entry.command, win);
      } catch (e) {
        console.error(`Astrelle: the command ${entry.command.id} failed`, e);
      }
    }, 0);
  }

  function onKey(event) {
    const step = { ArrowDown: 1, ArrowUp: -1, Tab: event.shiftKey ? -1 : 1 }[event.key];
    const page = { PageDown: 8, PageUp: -8 }[event.key];
    if (step) highlight(active + step);
    else if (page) highlight(Math.max(0, Math.min(active + page, shown.length - 1)));
    else if (event.key === "Enter") choose(shown[active]);
    else if (event.key === "Escape") close();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  // Every one of Astrelle's shortcuts (compact mode, split view, workspaces…) is heard here.
  win.addEventListener("keydown", event => {
    const command = commandForKey(event);
    if (!command || !shortcutNow(event, win)) return;
    event.preventDefault();
    if (event.repeat) return; // held down, once
    // The welcome's tour shows what the shortcut its step is about does, instead (welcome/welcome.mjs).
    if (win.gBrowser?.selectedBrowser?.contentWindow?.aetherTries?.(command.id)) return;
    if (command === PALETTE) {
      if (overlay) close();
      else open();
      return;
    }
    close();
    if (isAvailable(command, win)) run(command, win);
  }, true);

  for (const id of MENUS) {
    const menu = doc.getElementById(id);
    if (!menu) continue;
    const item = doc.createXULElement("menuitem");
    item.setAttribute("label", tr("astrelle-commands-menu"));
    item.setAttribute("acceltext", shortcutsOf(PALETTE)[0]);
    // After the menu has closed, so the keyboard goes to the search field.
    item.addEventListener("command", () => win.setTimeout(open, 0));
    menu.prepend(item);
  }

  win.aetherCommands = { open, close, isOpen: () => Boolean(overlay) };
}
