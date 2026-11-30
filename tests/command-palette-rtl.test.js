// In Arabic the command list reads right to left: its names in Arabic at the right, each
// shortcut at the far (left) side, still written Ctrl+Alt+C as Firefox's menus write it, the
// panel centred at the top; and Arabic searches find commands, words with or without their "ال".
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.locale.availableLocales = ["en-US", "ar"];
Services.locale.requestedLocales = ["ar"];
document.documentElement.dir = "rtl";
await wait(1000);
const press = (target, key, code, mods = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key, code, ...mods }));
press(document.documentElement, "k", "KeyK", { ctrlKey: true, altKey: true });
await wait(500);
const palette = document.getElementById("aether-commands");
const input = palette.querySelector("input");
const card = palette.querySelector(".aether-commands-card").getBoundingClientRect();
const compact = palette.querySelector("#aether-command-compact-mode");
const name = compact.querySelector(".aether-command-name").getBoundingClientRect();
const keys = compact.querySelector(".aether-command-keys");
const keysBox = keys.getBoundingClientRect();
const seen = {
  placeholder: input.placeholder,
  name: compact.querySelector(".aether-command-name").textContent,
  keys: keys.textContent,
  keysDirection: getComputedStyle(keys).direction,
  inputDirection: getComputedStyle(input).direction,
  centred: Math.abs(card.left + card.width / 2 - innerWidth / 2) < 2,
  keysAtLeft: keysBox.right <= name.left && name.right > card.right - 40,
};
input.value = "مضغوط وضع"; // "compact mode", the other way round and without "the"
input.dispatchEvent(new Event("input"));
seen.search = [...palette.querySelectorAll('[role="option"] .aether-command-name')].map(n => n.textContent);
press(input, "Escape", "Escape");
await wait(300);
Services.locale.requestedLocales = ["en-US"];
document.documentElement.dir = "";
return {
  ok: seen.placeholder === "ابحث في الأوامر" && seen.name === "تشغيل الوضع المضغوط أو إيقافه" && seen.keys === "Ctrl+Alt+C" &&
    seen.keysDirection === "ltr" && seen.inputDirection === "rtl" && seen.centred && seen.keysAtLeft &&
    seen.search[0] === seen.name,
  ...seen,
};
