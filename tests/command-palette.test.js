// The command list: Ctrl+Alt+K opens it with the keyboard in its search field; typing narrows it
// (words in any order, each the start of a word); the arrow keys move and Enter runs the
// highlighted command (compact mode goes on); Esc closes it, and so does a click outside; F2 opens
// it too; the command just used comes first next time; and a screen reader is told it's a list
// of options with the highlighted one followed. "Commands…" in the right-click menus opens it.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("aether.compactMode", false);
Services.prefs.clearUserPref("aether.commands.recent");
await wait(800);
const press = (target, key, code, mods = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key, code, ...mods }));
const palette = () => document.querySelector("#aether-commands:not([closing])");
const names = () => [...palette().querySelectorAll('[role="option"]')].map(row => row.querySelector(".aether-command-name").textContent);
const type = text => {
  const input = palette().querySelector("input");
  input.value = text;
  input.dispatchEvent(new Event("input"));
};
const seen = {};

press(document.documentElement, "k", "KeyK", { ctrlKey: true, altKey: true });
await wait(300);
const input = palette()?.querySelector("input");
seen.opened = Boolean(input) && document.activeElement === input;
seen.count = names().length;
seen.firefoxKeys = [...palette().querySelectorAll(".aether-command")].find(row => row.textContent.startsWith("New tab"))?.querySelector(".aether-command-keys")?.textContent;

type("comp");
seen.comp = names();
type("view split"); // any order
seen.viewSplit = names()[0];
type("ompact"); // not the middle of a word
seen.ompact = names().length;
type("zzzz");
seen.none = palette().querySelector(".aether-commands-none").hidden === false;

// Arrow keys move the highlight, followed by the search field for the screen reader.
type("");
const list = palette().querySelector('[role="listbox"]');
const highlighted = () => palette().querySelector('[role="option"][aria-selected="true"]');
const first = highlighted()?.id;
press(input, "ArrowDown", "ArrowDown");
const second = highlighted()?.id;
press(input, "ArrowUp", "ArrowUp");
seen.arrows = first && second && first !== second && highlighted()?.id === first;
seen.a11y = input.getAttribute("role") === "combobox" && input.getAttribute("aria-controls") === list.id &&
  input.getAttribute("aria-activedescendant") === first && list.getAttribute("role") === "listbox";

// Enter runs the highlighted one, and the list goes.
type("compact");
press(input, "Enter", "Enter");
await wait(400);
seen.compactOn = Services.prefs.getBoolPref("aether.compactMode");
seen.closedByEnter = !palette();
seen.focusBack = document.activeElement !== input;

// Next time, with nothing typed, it comes first.
press(document.documentElement, "F2", "F2", { keyCode: KeyEvent.DOM_VK_F2 });
await wait(300);
seen.f2 = Boolean(palette());
seen.recentFirst = names()[0];
press(palette().querySelector("input"), "Escape", "Escape");
await wait(300);
seen.closedByEscape = !palette() && !document.getElementById("aether-commands");

// A click outside closes it.
press(document.documentElement, "k", "KeyK", { ctrlKey: true, altKey: true });
await wait(300);
const outside = palette();
outside.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, clientX: 5, clientY: innerHeight - 5 }));
await wait(300);
seen.closedByClick = !palette();

// A click on a command runs it.
press(document.documentElement, "k", "KeyK", { ctrlKey: true, altKey: true });
await wait(300);
type("compact");
palette().querySelector('[role="option"]').click();
await wait(400);
seen.compactOffByClick = Services.prefs.getBoolPref("aether.compactMode") === false && !palette();

// "Commands…" in the sidebar's right-click menu, with its shortcut, opens it too.
const item = [...document.getElementById("sidebar-context-menu").children].find(i => i.getAttribute("acceltext") === "Ctrl+Alt+K");
item?.doCommand();
await wait(300);
seen.fromMenu = item?.getAttribute("label") === "Commands…" && Boolean(palette());
palette() && press(palette().querySelector("input"), "Escape", "Escape");
await wait(300);

Services.prefs.setBoolPref("aether.compactMode", false);
return {
  ok: seen.opened && seen.count > 25 && seen.firefoxKeys === "Ctrl+T" && seen.comp[0] === "Compact mode on or off" &&
    seen.viewSplit === "Split view on or off" && seen.ompact === 0 && seen.none && seen.arrows && seen.a11y &&
    seen.compactOn && seen.closedByEnter && seen.focusBack && seen.f2 && seen.recentFirst === "Compact mode on or off" &&
    seen.closedByEscape && seen.closedByClick && seen.compactOffByClick && seen.fromMenu,
  ...seen,
};
