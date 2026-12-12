// Every command the command list offers (scripts/command-palette.mjs): Astrelle's own and the
// everyday Firefox ones, each with its shortcut. The Shortcuts card in Astrelle Settings is made
// from this list too, so it can't drift from what the keys really do.
//
// Each command runs the real thing: an Astrelle module's own action, or the <key> behind Firefox's
// own shortcut, so it does just what pressing the shortcut does (its shortcut is read from that
// <key>, written as Firefox's menus write it). Astrelle's own shortcuts are Ctrl+Alt+<letter> (Firefox
// uses Ctrl+Alt+R, U, X and Z; GNOME Ctrl+Alt+T, Delete and the arrows), matched by the key's place
// on the keyboard, so they work in every keyboard layout, Arabic included. On a Mac they're ⌘⌥, where
// Firefox's developer tools have ⌘⌥ with I, M, C, K, Z, E and W: there the command list is ⌘⌥P,
// compact mode ⌘⌥B, and workspaces go along with ⌘⌥] and ⌘⌥[ (⌘⌥ and the arrows are its tab keys).
//
// Nothing runs when this is imported (the Settings page imports it too): Astrelle's modules that do
// something as they load are reached through the window (win.aetherWorkspaces, …) or loaded when a
// command runs.

const { ShortcutUtils } = ChromeUtils.importESModule("resource://gre/modules/ShortcutUtils.sys.mjs");
const { AppConstants } = ChromeUtils.importESModule("resource://gre/modules/AppConstants.sys.mjs");
const MAC = AppConstants.platform === "macosx";
import { PALETTES } from "./palette.mjs";
import { cleanPage } from "./hide-items.mjs";

const BASE = "chrome://aether/content/";
const WELCOME = "about:astrelle-welcome"; // scripts/about-aether.mjs
// The colour themes' names, as Astrelle Settings shows them (settings.ftl).
const PALETTE_NAMES = { nebula: "settings-nebula", ocean: "settings-ocean", aurora: "settings-aurora-2",
  sunset: "settings-sunset", rose: "settings-rose", graphite: "settings-graphite" };

const choices = () => ChromeUtils.importESModule(BASE + "scripts/choices.mjs").CHOICES;
// Astrelle Settings (in Firefox's Settings), at one of its sections if asked, as its jump links go there.
const openSettings = (win, section) => ChromeUtils.importESModule(BASE + "scripts/about-aether.mjs").openSettings(win, section);
const flip = pref => Services.prefs.setBoolPref(pref, !Services.prefs.getBoolPref(pref, false));
const workspaceCount = () => {
  try {
    return JSON.parse(Services.prefs.getStringPref("aether.workspaces", "[]")).length;
  } catch {
    return 0;
  }
};

// Astrelle's own shortcuts, written like Firefox's <key>s: modifiers, and a letter or a keycode.
const ctrlAlt = key => ({ modifiers: "accel,alt", key });
const ctrlAltShift = key => ({ modifiers: "accel,alt,shift", key });
const ctrlAltBracket = (way, shift = false) => ({ modifiers: shift ? "accel,alt,shift" : "accel,alt", key: way === 1 ? "]" : "[" });

// id: also its string, astrelle-command-<id> (browser.ftl), unless `label` names another.
// own: Astrelle's (listed in Settings). keys: its shortcuts, which the command list listens for
// (scripts/command-palette.mjs). key: the id of Firefox's <key> it runs.
// available(win): false hides it for now.
// The search results this tab came from: the latest page of them in its history before this one
// (Safari's "back to search results"), whichever search engine it was.
export function searchResultsIndex(urls, index, isSearch) {
  for (let i = index - 1; i >= 0; i--) if (isSearch(urls[i])) return i;
  return -1;
}
function backToSearch(win) {
  const browser = win.gBrowser.selectedBrowser;
  const history = browser.browsingContext?.sessionHistory;
  if (!history) return;
  const urls = Array.from({ length: history.count }, (_, i) => history.getEntryAtIndex(i).URI.spec);
  const isSearch = url => {
    try {
      return !!Services.search.parseSubmissionURL(url).engine;
    } catch {
      return false;
    }
  };
  const i = searchResultsIndex(urls, history.index, isSearch);
  if (i >= 0) browser.gotoIndex(i);
}

export const COMMANDS = [
  // Shown in Settings, not in the list itself.
  { id: "palette", own: true, keys: [ctrlAlt(MAC ? "P" : "K"), { keycode: "VK_F2" }], inList: false },
  { id: "compact-mode", own: true, keys: [ctrlAlt(MAC ? "B" : "C")], run: () => flip("aether.compactMode") },
  { id: "split-view", own: true, keys: [ctrlAlt("S")], run: win => win.aetherSplitView.toggle() },
  { id: "split-layouts", own: true, keys: [ctrlAltShift("S")], run: win => win.aetherSplitView.pick() },
  { id: "workspace-next", own: true, keys: [MAC ? ctrlAltBracket(1) : ctrlAlt("E")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.switchBy(1) },
  { id: "workspace-previous", own: true, keys: [MAC ? ctrlAltBracket(-1) : ctrlAlt("Q")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.switchBy(-1) },
  { id: "workspace-move-next", own: true, keys: [MAC ? ctrlAltBracket(1, true) : ctrlAltShift("E")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.moveBy(1) },
  { id: "workspace-move-previous", own: true, keys: [MAC ? ctrlAltBracket(-1, true) : ctrlAltShift("Q")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.moveBy(-1) },
  { id: "workspace-new", own: true, label: "astrelle-workspace-add", keys: [ctrlAlt("N")], run: win => win.aetherWorkspaces.create() },
  { id: "settings", own: true, label: "astrelle-settings", run: win => openSettings(win) },
  { id: "layout", own: true, run: () => choices().layout.set(choices().layout.get() === "sidebar" ? "top" : "sidebar") },
  { id: "frosted-glass", own: true, run: () => flip("aether.liquidGlass") },
  ...PALETTES.map(name => ({
    id: `theme-${name}`, own: true, label: "astrelle-command-theme", name: PALETTE_NAMES[name],
    available: () => choices().palette.get() !== name,
    run: () => choices().palette.set(name),
  })),
  { id: "veil", own: true, run: win => openSettings(win, "protection") },
  { id: "data-saver", own: true, run: win => openSettings(win, "sip") },
  { id: "welcome", own: true, run: win => win.openTrustedLinkIn(WELCOME, "tab") },
  { id: "search-results", own: true, keys: [ctrlAlt("L")], run: win => backToSearch(win) },
  { id: "clean-page", own: true, keys: [ctrlAlt("D")], run: win => cleanPage(win) },

  { id: "new-tab", key: "key_newNavigatorTab" },
  { id: "new-window", key: "key_newNavigator" },
  { id: "private-window", key: "key_privatebrowsing" },
  { id: "reopen-tab", key: "key_restoreLastClosedTabOrWindowOrSession" },
  { id: "close-tab", key: "key_close" },
  { id: "reload", key: "key_reload" },
  { id: "history", key: "key_gotoHistory" },
  { id: "bookmarks", key: "viewBookmarksSidebarKb" },
  { id: "bookmark-page", key: "addBookmarkAsKb" },
  { id: "downloads", key: "key_openDownloads" },
  { id: "find", key: "key_find" },
  { id: "print", key: "printKb" },
  { id: "zoom-in", key: "key_fullZoomEnlarge" },
  { id: "zoom-out", key: "key_fullZoomReduce" },
  { id: "zoom-reset", key: "key_fullZoomReset" },
  { id: "full-screen", key: "key_enterFullScreen" },
  { id: "reader-view", key: "key_toggleReaderMode" },
  { id: "screenshot", key: "key_screenshot" },
  { id: "add-ons", key: "key_openAddons" },
  { id: "clear-history", key: "key_sanitize" },
  { id: "advanced-settings", run: win => win.openPreferences() },
];

export const labelOf = command => command.label ?? `astrelle-command-${command.id}`;

// Whether a key press is Astrelle's to act on now. A page gets it first, as with Firefox's own
// shortcuts (all but the few it keeps for itself): F2 renames in VS Code for the web, Google Docs
// has Ctrl+Alt keys of its own, and Astrelle acts only on what the page leaves alone (Firefox hands
// the press back then, and it comes here again). And AltGr is never a shortcut where it types
// (Windows and Linux; a Mac's Option counts as AltGr too, and there ⌘ makes it a shortcut).
export function shortcutNow(event, win) {
  if (event.defaultPrevented || (!MAC && event.getModifierState?.("AltGraph"))) return false;
  try {
    return !win.gBrowser?._maybeRequestReplyFromRemoteContent?.(event);
  } catch {
    return true; // (a press that can't wait for the page: there's no page to wait for)
  }
}

// Keys by their place on the keyboard, for those that aren't letters.
const PLACES = { "[": "BracketLeft", "]": "BracketRight" };
const LETTER = /^[a-z]$/i, OTHER_SCRIPT = /^(?!\p{Script=Latin})\p{L}$/u;

// Whether a key press is one of a command's shortcuts. "accel" is Ctrl, or ⌘ on a Mac. A letter is
// the one the key types in this layout (on a French keyboard Q is where A is elsewhere), or the key in
// that place where the layout's letters aren't Latin (Arabic, Russian…); a key that types something
// else with them held (German Ctrl+Alt+Q: @, E: €; Polish Ctrl+Alt+S: ś) is typing, not a shortcut.
// On a Mac, with ⌘ held, it's the key in that place: nothing's being typed, and Option changes what
// a key would type, not which key it is.
export function keyMatches(command, event) {
  return command?.keys?.some(key => {
    const modifiers = (key.modifiers ?? "").split(",");
    const accel = MAC ? event.metaKey : event.ctrlKey;
    if (accel !== modifiers.includes("accel") || event.altKey !== modifiers.includes("alt") ||
        event.shiftKey !== modifiers.includes("shift") || (MAC ? event.ctrlKey : event.metaKey)) return false;
    if (key.keycode) return event.keyCode === event[`DOM_${key.keycode}`];
    const place = PLACES[key.key] ?? `Key${key.key}`;
    if (MAC || PLACES[key.key]) return event.code === place;
    if (LETTER.test(event.key)) return event.key.toUpperCase() === key.key;
    return OTHER_SCRIPT.test(event.key) && event.code === place;
  }) ?? false;
}
export const commandById = id => COMMANDS.find(command => command.id === id);

// The command a key press is the shortcut of.
export function commandForKey(event) {
  return COMMANDS.find(command => keyMatches(command, event)) ?? null;
}

// A shortcut as Firefox's menus write it ("Ctrl+Alt+K"), in the browser's language.
const written = key => ShortcutUtils.getModifierString(key.modifiers ?? "") + ShortcutUtils.getKeyString(key.keycode ?? "", key.key ?? "");

// A command's shortcuts, each written out; Firefox's read from its own <key> in this window.
export function shortcutsOf(command, doc) {
  if (command.keys) return command.keys.map(written);
  const key = command.key && doc?.getElementById(command.key);
  return key ? [ShortcutUtils.prettifyShortcut(key)] : [];
}

// A shortcut's keys one by one (["Ctrl", "Alt", "K"]), for the Settings card's key caps.
export function keysOf(key) {
  const modifiers = ShortcutUtils.getModifierString(key.modifiers ?? "");
  return [...(modifiers.includes("+") ? modifiers.split("+") : [...modifiers]).filter(Boolean),
    ShortcutUtils.getKeyString(key.keycode ?? "", key.key ?? "")];
}

export function isAvailable(command, win) {
  if (command.inList === false || (command.available && !command.available(win))) return false;
  if (!command.key) return true;
  // Firefox's, while Firefox has it switched on (Reader view only on a page it can read, …).
  const doc = win.document;
  const key = doc.getElementById(command.key);
  const target = key?.hasAttribute("command") ? doc.getElementById(key.getAttribute("command")) : key;
  return Boolean(key && target) && key.getAttribute("disabled") !== "true" && target.getAttribute("disabled") !== "true";
}

export function run(command, win) {
  if (command.run) command.run(win);
  else win.document.getElementById(command.key)?.doCommand();
}
