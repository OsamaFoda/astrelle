// Every command the command list offers (scripts/command-palette.mjs): Astrelle's own and the
// everyday Firefox ones, each with its shortcut. The Shortcuts card in Astrelle Settings is made
// from this list too, so it can't drift from what the keys really do.
//
// Each command runs the real thing: an Astrelle module's own action, or the <key> behind Firefox's
// own shortcut, so it does just what pressing the shortcut does (its shortcut is read from that
// <key>, written as Firefox's menus write it). Astrelle's own shortcuts are Ctrl+Alt+<letter> (Firefox
// uses Ctrl+Alt+R, U, X and Z; GNOME Ctrl+Alt+T, Delete and the arrows), matched by the key's place
// on the keyboard, so they work in every keyboard layout, Arabic included.
//
// Nothing runs when this is imported (the Settings page imports it too): Astrelle's modules that do
// something as they load are reached through the window (win.aetherWorkspaces, …) or loaded when a
// command runs.

const { ShortcutUtils } = ChromeUtils.importESModule("resource://gre/modules/ShortcutUtils.sys.mjs");
import { PALETTES } from "./palette.mjs";

const BASE = "chrome://aether/content/";
const WELCOME = "about:astrelle-welcome"; // scripts/about-aether.mjs
// The colour themes' names, as Astrelle Settings shows them (settings.ftl).
const PALETTE_NAMES = { nebula: "settings-nebula", ocean: "settings-ocean", aurora: "settings-aurora-2",
  sunset: "settings-sunset", rose: "settings-rose", graphite: "settings-graphite" };

const choices = () => ChromeUtils.importESModule(BASE + "scripts/choices.mjs").CHOICES;
// Astrelle Settings, at one of its sections if asked, as its jump links go there.
const openSettings = (win, section) => {
  if (!section) return ChromeUtils.importESModule(BASE + "scripts/about-aether.mjs").openSettings(win);
  win.switchToTabHavingURI(`about:astrelle#${section}`, true, { ignoreFragment: "whenComparing" });
  // A Settings tab already open is only switched to (the page is in this process): scroll it there.
  const page = win.gBrowser.selectedBrowser.contentDocument;
  if (page?.readyState === "complete" && page.documentURI.startsWith("about:astrelle")) {
    page.getElementById(section)?.scrollIntoView({ block: "start" });
  }
};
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

// id: also its string, astrelle-command-<id> (browser.ftl), unless `label` names another.
// own: Astrelle's (listed in Settings). keys: its shortcuts; `heard` names the module that
// listens for them, otherwise the command list does. key: the id of Firefox's <key> it runs.
// available(win): false hides it for now.
export const COMMANDS = [
  // Shown in Settings, not in the list itself.
  { id: "palette", own: true, keys: [ctrlAlt("K"), { keycode: "VK_F2" }], inList: false },
  { id: "compact-mode", own: true, keys: [ctrlAlt("C")], heard: "compact-mode.mjs", run: () => flip("aether.compactMode") },
  { id: "split-view", own: true, keys: [ctrlAlt("S")], heard: "split-view.mjs", run: win => win.aetherSplitView.toggle() },
  { id: "workspace-next", own: true, keys: [ctrlAlt("E")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.switchBy(1) },
  { id: "workspace-previous", own: true, keys: [ctrlAlt("Q")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.switchBy(-1) },
  { id: "workspace-move-next", own: true, keys: [ctrlAltShift("E")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.moveBy(1) },
  { id: "workspace-move-previous", own: true, keys: [ctrlAltShift("Q")], available: () => workspaceCount() > 1, run: win => win.aetherWorkspaces.moveBy(-1) },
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

// The command a key press is the shortcut of, among those the command list listens for.
export function commandForKey(event) {
  if (event.metaKey) return null;
  return COMMANDS.find(command => !command.heard && command.keys?.some(key => {
    const modifiers = (key.modifiers ?? "").split(",");
    if (event.ctrlKey !== modifiers.includes("accel") || event.altKey !== modifiers.includes("alt") ||
        event.shiftKey !== modifiers.includes("shift")) return false;
    return key.keycode ? event.key === key.keycode.slice(3) : event.code === `Key${key.key}`;
  })) ?? null;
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
  return [...ShortcutUtils.getModifierString(key.modifiers ?? "").split("+").filter(Boolean),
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
