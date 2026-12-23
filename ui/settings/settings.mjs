// Astrelle Settings (about:astrelle): every Astrelle setting on one page. Each applies the moment it's
// changed, and the page follows changes made elsewhere (the right-click menus, shortcuts, the
// Add-ons page) by reading the preferences and add-ons again whenever they change.

const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
import { UBLOCK } from "../scripts/veil.mjs";
import { follow } from "../scripts/palette.mjs";
import { starURL } from "../scripts/app-icon.mjs";
import { SPRING, SWELL } from "../scripts/tab-lens.mjs";
import { CALM_WALLPAPER, SUPERNOVA, chosenWallpaper, desktopWallpaper, silkWallpaper, supernovaPicture } from "../scripts/wallpaper.mjs";
import { thumbnail, wallpaperFiles, wallpaperFolder } from "../scripts/thumbnails.mjs";
import { CHOICES, protectionState, setProtection, sipState, setSip, readSipBudget, saveSipBudget, followSipSettings, readSipSummary, readSipYoutube, saveSipYoutube, saveSipUsedSoFar, openSip, showSipButton } from "../scripts/choices.mjs";
import { tr } from "../scripts/l10n.mjs";
import { COMMANDS, commandById, keysOf, labelOf, shortcutsOf } from "../scripts/commands.mjs";
import { firefoxLocaleFor, hasFirefoxStrings, installLanguage, LOCALES, nameOf, restart, setLanguage, wantedLocale } from "../scripts/languages.mjs";

const $ = id => document.getElementById(id);
const BOOKMARKS_BAR = "browser.toolbars.bookmarks.visibility"; // "always", "never", or "newtab" (on new tabs only)
follow(document, window);

// A quick spring on whatever was just picked.
function pop(element) {
  element.classList.remove("pop");
  void element.offsetWidth;
  element.classList.add("pop");
}

// ---- Preferences ----

// Each choice between a few (When the last tab closes…), a row: its name, then the chosen one's words
// under it, and the choices as a pill of buttons at its end. (Picture choices, Layout and Light or
// dark, stay as pictures.)
for (const choices of document.querySelectorAll(".choices")) {
  if (![...choices.children].every(choice => choice.classList.contains("slim"))) continue;
  const name = choices.previousElementSibling?.localName === "h3" ? choices.previousElementSibling : null;
  const row = document.createElement("div");
  row.className = "row";
  const words = Object.assign(document.createElement("span"), { className: "what" });
  if (name) words.append(name);
  words.append(Object.assign(document.createElement("small"), { className: "chosen" }));
  choices.before(row);
  choices.classList.add("pill");
  choices.prepend(Object.assign(document.createElement("i"), { className: "thumb" }));
  row.append(words, choices);
}
const describeRows = () => {
  for (const row of document.querySelectorAll(".row")) {
    row.querySelector(".chosen").textContent = row.querySelector('.choice[aria-pressed="true"] small')?.textContent ?? "";
  }
};

// The chosen one's glass in a pill, which glides to the one you pick on the tabs' spring (its
// transition, in settings.css). Placed at once, without the glide, when the pill is first shown or
// its words change width.
document.documentElement.style.setProperty("--glide", SPRING);
function placeThumb(pill, glide = true) {
  const thumb = pill.querySelector(".thumb"), chosen = pill.querySelector('[aria-pressed="true"]');
  if (!chosen?.offsetWidth) return;
  if (!glide || !thumb.style.width) thumb.style.transition = "none";
  Object.assign(thumb.style, { width: `${chosen.offsetWidth}px`, translate: `${chosen.offsetLeft}px 0` });
  void thumb.offsetWidth;
  thumb.style.transition = "";
}
const pillsResized = new ResizeObserver(entries => entries.forEach(({ target }) => placeThumb(target, false)));
for (const pill of document.querySelectorAll(".pill")) pillsResized.observe(pill);

// One part at a time: the links across the top are its tabs. Picking one, the glass under the
// tab you were on glides to it on the tabs' spring, stretching a little on the way, as the tabs'
// highlight does; the part you were on slides out to one side as the new one slides in from the
// other. Opened at a part (#protection), that one.
const parts = [...document.querySelectorAll(".settings > section.card")];
const tabs = [...document.querySelectorAll("nav.jump a")];
const strip = document.querySelector("nav.jump");
const lens = Object.assign(document.createElement("span"), { className: "jump-lens" });
strip.prepend(lens);
let shownPart = null;
const placeLens = tab => {
  Object.assign(lens.style, { left: `${tab.offsetLeft}px`, top: `${tab.offsetTop}px`, width: `${tab.offsetWidth}px`, height: `${tab.offsetHeight}px` });
};
function showPart(id, slide = true) {
  const part = parts.find(p => p.id === id) ?? parts[0];
  if (part === shownPart) return;
  const before = shownPart;
  const way = before && parts.indexOf(part) < parts.indexOf(before) ? -1 : 1;
  const tab = tabs.find(t => t.getAttribute("href") === `#${part.id}`);
  const from = tabs.find(t => t.hasAttribute("current"));
  for (const t of tabs) t.toggleAttribute("current", t === tab);
  const moving = slide && before && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (tab) {
    const start = from && lens.getBoundingClientRect();
    placeLens(tab);
    if (moving && start?.width) {
      const end = lens.getBoundingClientRect();
      const dx = start.left + start.width / 2 - (end.left + end.width / 2), dy = start.top + start.height / 2 - (end.top + end.height / 2);
      const distance = Math.hypot(dx, dy), duration = Math.min(380 + distance * 0.35, 620), stretch = Math.min(1 + distance / 1200, 1.15);
      lens.animate([{ translate: `${dx}px ${dy}px`, offset: 0 }], { duration, easing: SPRING });
      lens.animate([
        { scale: `${start.width / end.width} 1`, easing: SWELL },
        { scale: `${stretch} ${1 / Math.sqrt(stretch)}`, offset: 0.4, easing: SWELL },
      ], { duration: duration * 0.9 });
    }
  }
  if (moving) {
    // The part you were on, out of the way of the layout while it goes, where it was.
    Object.assign(before.style, { position: "absolute", top: `${before.offsetTop}px`, left: `${before.offsetLeft}px`, width: `${before.offsetWidth}px` });
    before.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: `${-way * 40}px 0` }],
      { duration: 260, easing: "cubic-bezier(0.4, 0, 1, 1)" }).finished.finally(() => {
      if (shownPart !== before) before.hidden = true;
      before.style.removeProperty("position");
      before.style.removeProperty("top");
      before.style.removeProperty("left");
      before.style.removeProperty("width");
    });
    part.hidden = false;
    part.animate([{ opacity: 0, translate: `${way * 40}px 0` }, { opacity: 1, translate: "0 0" }],
      { duration: 420, delay: 60, easing: SPRING, fill: "backwards" });
  }
  for (const p of parts) if (p !== part && !(moving && p === before)) p.hidden = true;
  part.hidden = false;
  shownPart = part;
  tell();
}
new ResizeObserver(() => {
  const tab = tabs.find(t => t.hasAttribute("current"));
  if (tab && !lens.getAnimations().length) placeLens(tab);
}).observe(strip);

// The tour: through the parts one by one, in their order, a word on each above it (you can change
// things as you go). From its button, or the welcome's tour (openSettings(win, "tour")); picking a part
// yourself, it goes on from there.
const tour = $("tour");
$("tour").querySelector(".tour-dots").append(...parts.map(() => document.createElement("i")));
function tell(moved = true) {
  if (tour.hidden) return;
  const at = parts.indexOf(shownPart), text = $("tour-text");
  document.l10n.setAttributes(text, `settings-tour-${shownPart.id}`);
  document.l10n.setAttributes($("tour-count"), "settings-tour-count", { n: at + 1, total: parts.length });
  document.l10n.setAttributes($("tour-next"), at === parts.length - 1 ? "settings-tour-done" : "settings-tour-next");
  $("tour-back").disabled = at === 0;
  [...tour.querySelectorAll(".tour-dots i")].forEach((dot, i) => dot.toggleAttribute("on", i <= at));
  if (moved && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    text.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: SPRING });
  }
}
function startTour() {
  tour.hidden = false;
  $("tour-start").hidden = true;
  showPart(parts[0].id);
  tell(false);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tour.animate([{ opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1 }], { duration: 480, easing: SPRING });
  }
  $("tour-next").focus({ preventScroll: true, focusVisible: false });
}
function endTour() {
  tour.hidden = true;
  $("tour-start").hidden = false;
}
$("tour-start").addEventListener("click", startTour);
$("tour-close").addEventListener("click", endTour);
$("tour-back").addEventListener("click", () => showPart(parts[Math.max(0, parts.indexOf(shownPart) - 1)].id));
$("tour-next").addEventListener("click", () => {
  const next = parts[parts.indexOf(shownPart) + 1];
  if (next) showPart(next.id);
  else endTour();
});
tour.addEventListener("keydown", event => event.key === "Escape" && endTour());

window.aetherShowSection = id => id === "tour" ? startTour() : showPart(id);
for (const tab of tabs) {
  tab.addEventListener("click", event => {
    event.preventDefault();
    showPart(tab.getAttribute("href").slice(1));
  });
}
showPart(location.hash.slice(1), false);
window.addEventListener("hashchange", () => showPart(location.hash.slice(1)));

function refresh() {
  for (const group of document.querySelectorAll("[data-pref]")) {
    const value = CHOICES[group.dataset.pref].get();
    for (const button of group.querySelectorAll("[data-value]")) {
      button.setAttribute("aria-pressed", button.dataset.value === value);
    }
    if (group.classList.contains("pill")) placeThumb(group);
  }
  describeRows();
  for (const box of document.querySelectorAll("[data-bool-pref]")) {
    box.checked = Services.prefs.getBoolPref(box.dataset.boolPref, box.dataset.default === "true");
  }
  $("bookmarks-bar").checked = Services.prefs.getStringPref(BOOKMARKS_BAR, "never") !== "never";
  $("highlight-motion").hidden = !Services.prefs.getBoolPref("aether.tabLens", true);
  $("liquid-background").hidden = CHOICES.glass.get() !== "liquid";
  let wallpaper = chosenWallpaper();
  // With no desktop picture to show (no tile for it), "desktop" shows the theme's.
  if (wallpaper === "" || (wallpaper === "desktop" && !$("wallpapers").querySelector('[data-url="desktop"]'))) wallpaper = "theme";
  for (const tile of $("wallpapers").querySelectorAll("[data-url]")) {
    tile.setAttribute("aria-pressed", tile.dataset.url === wallpaper);
  }
  const icon = starURL();
  document.querySelector('link[rel="icon"]').href = icon;
}

for (const group of document.querySelectorAll("[data-pref]")) {
  for (const button of group.querySelectorAll("[data-value]")) {
    button.addEventListener("click", () => {
      CHOICES[group.dataset.pref].set(button.dataset.value);
      if (!group.classList.contains("pill")) pop(button); // the page shows the choice through the preference it watches
    });
  }
}

for (const box of document.querySelectorAll("[data-bool-pref]")) {
  box.addEventListener("change", () => Services.prefs.setBoolPref(box.dataset.boolPref, box.checked));
}

// Through Firefox's own switch (what Ctrl+Shift+B uses), which also shows or hides the bar in
// each window; the preference alone only takes effect on restart.
$("bookmarks-bar").addEventListener("change", event => {
  for (const win of Services.wm.getEnumerator("navigator:browser")) {
    win.setToolbarVisibility(win.BookmarkingUI.toolbar, event.target.checked ? "always" : "never");
  }
});

const WATCHED = ["aether.", "sidebar.verticalTabs", "ui.systemUsesDarkTheme", "browser.tabs.closeWindowWithLastTab", "browser.startup.page", BOOKMARKS_BAR];
for (const pref of WATCHED) Services.prefs.addObserver(pref, refresh);

// ---- Wallpapers ----

const WALLPAPER = "aether.wallpaper"; // "theme" (or "") for the theme's, "silk", "supernova", "astrelle-calm", "desktop", or a file: URL

function wallpaperTile(url, image, label) {
  const tile = document.createElement("button");
  tile.className = url === "theme" ? "wallpaper theme" : "wallpaper";
  tile.dataset.url = url;
  tile.title = label || decodeURIComponent(url.split("/").pop());
  if (image) {
    const img = document.createElement("img");
    img.decoding = "async";
    img.alt = "";
    tile.append(img);
    // (Silk's picture, in the theme's colour, may still be in the making: its tile waits for it, not the others.)
    Promise.resolve(image).then(picture => thumbnail(picture, window)).then(src => src && (img.src = src));
  }
  if (label) tile.append(Object.assign(document.createElement("span"), { textContent: label }));
  tile.addEventListener("click", () => {
    Services.prefs.setStringPref(WALLPAPER, url);
    pop(tile);
  });
  return tile;
}

async function choosePicture() {
  const picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
  picker.init(window.browsingContext, tr("astrelle-choose-wallpaper"), Ci.nsIFilePicker.modeOpen);
  picker.appendFilters(Ci.nsIFilePicker.filterImages);
  if (await IOUtils.exists(wallpaperFolder)) picker.displayDirectory = new FileUtils.File(wallpaperFolder);
  const result = await new Promise(resolve => picker.open(resolve));
  if (result === Ci.nsIFilePicker.returnOK) {
    Services.prefs.setStringPref(WALLPAPER, PathUtils.toFileURI(picker.file.path));
  }
}

// A picture outside the folder, chosen here or in another Settings tab, gets a tile.
function wallpaperChanged() {
  const url = chosenWallpaper();
  if (![...$("wallpapers").querySelectorAll("[data-url]")].some(tile => tile.dataset.url === url)) buildWallpapers();
}
Services.prefs.addObserver(WALLPAPER, wallpaperChanged);
const paletteChanged = () => buildWallpapers(); // Silk's tile and Supernova's, in the theme's colour
Services.prefs.addObserver("aether.palette", paletteChanged);

// The theme's own wallpaper, Astrelle's three, the desktop's (if it's a picture a page can show: not GNOME's .jxl
// ones or a slideshow), the pictures in ~/Pictures/Wallpapers, one chosen from elsewhere, then
// "Choose a picture…".
async function buildWallpapers() {
  const tiles = [
    wallpaperTile("theme", null, tr("astrelle-wallpaper-theme")),
    wallpaperTile("silk", silkWallpaper(window), tr("astrelle-wallpaper-silk")),
    wallpaperTile(SUPERNOVA, supernovaPicture(), tr("astrelle-wallpaper-supernova")),
    wallpaperTile("astrelle-calm", CALM_WALLPAPER, tr("astrelle-wallpaper-calm")),
  ];
  const desktop = await desktopWallpaper(matchMedia("(prefers-color-scheme: dark)").matches);
  if (desktop) tiles.push(wallpaperTile("desktop", desktop, tr("astrelle-wallpaper-desktop")));
  const urls = await wallpaperFiles();
  const chosen = chosenWallpaper();
  if (chosen.startsWith("file:") && !urls.includes(chosen)) urls.unshift(chosen);
  tiles.push(...urls.map(url => wallpaperTile(url, url)));
  const choose = Object.assign(document.createElement("button"), { className: "wallpaper choose", textContent: tr("astrelle-choose-picture") });
  choose.addEventListener("click", choosePicture);
  $("wallpapers").replaceChildren(...tiles, choose);
  refresh();
}

// ---- Add-ons: protection and Sip ----

async function refreshAddons() {
  const protection = (await protectionState()) === "on";
  $("protection-on").checked = protection;
  // The line under the switch tells how this page's last change went; once protection is turned
  // on or off elsewhere it no longer holds.
  const status = $("protection-status");
  if (!$("protection-on").disabled && status.dataset.on !== String(protection)) status.hidden = true;
  $("veil-dashboard").disabled = !protection;
  const sip = await sipState();
  $("sip-on").checked = sip === "on";
  $("sip-on").disabled = sip === "missing";
  $("sip-budget").disabled = sip !== "on";
  $("youtube-quality").disabled = sip !== "on";
  for (const id of ["sip-open", "sip-show"]) $(id).disabled = sip !== "on";
  const summary = sip === "on" ? await readSipSummary() : null;
  $("sip-status").hidden = !summary;
  if (summary) $("sip-status").textContent = `${summary.text.hero} · ${summary.text.renews}`;
  if (sip === "on") {
    const { budgetGB, period } = await readSipBudget();
    if (document.activeElement !== $("budget-gb")) $("budget-gb").value = budgetGB || "";
    // A period of every N days is set in Sip's own settings.
    const monthly = period.kind !== "days";
    $("reset-day").disabled = !monthly;
    $("day-note").hidden = monthly;
    if (monthly && document.activeElement !== $("reset-day")) $("reset-day").value = period.day;
    if (document.activeElement !== $("youtube-quality")) $("youtube-quality").value = String(await readSipYoutube());
  }
}

$("protection-on").addEventListener("change", async event => {
  const box = event.target;
  const status = $("protection-status");
  box.disabled = true;
  status.hidden = false;
  status.className = "status";
  status.textContent = tr(box.checked ? "astrelle-turning-on" : "astrelle-turning-off");
  try {
    await setProtection(box.checked);
    status.textContent = tr(box.checked ? "astrelle-protection-on" : "astrelle-protection-off");
    status.dataset.on = box.checked;
  } catch (e) {
    console.error("Astrelle settings: protection", e);
    status.dataset.on = false;
    status.className = "status error";
    status.textContent = tr("astrelle-download-failed");
  }
  box.disabled = false;
  refreshAddons();
});

$("sip-on").addEventListener("change", async event => {
  event.target.disabled = true;
  try {
    await setSip(event.target.checked);
    // An empty budget leaves the one Sip already has.
    if (event.target.checked && Number($("budget-gb").value) > 0) await saveSipBudget($("budget-gb").value, $("reset-day").disabled ? undefined : $("reset-day").value);
  } catch (e) {
    console.error("Astrelle settings: Sip", e);
  }
  refreshAddons();
});

for (const id of ["budget-gb", "reset-day"]) {
  $(id).addEventListener("change", async () => {
    const saved = await saveSipBudget($("budget-gb").value, $("reset-day").disabled ? undefined : $("reset-day").value);
    // What was saved (a day past the 31st is the 31st), even while still in the field.
    if (id === "budget-gb") $(id).value = saved.budgetGB || "";
    else if (saved.day) $(id).value = saved.day;
  });
}

$("youtube-quality").addEventListener("change", () => saveSipYoutube($("youtube-quality").value));
$("sip-open").addEventListener("click", () => openSip(window.browsingContext.topChromeWindow));
// Veil's lists, and everything else, in uBlock Origin's own settings (scripts/veil.mjs).
$("veil-dashboard").addEventListener("click", () => {
  const url = WebExtensionPolicy.getByID(UBLOCK)?.getURL("dashboard.html");
  if (url) window.browsingContext.topChromeWindow.openTrustedLinkIn(url, "tab");
});
$("sip-show").addEventListener("click", () => showSipButton());
$("used-set").addEventListener("click", async event => {
  event.preventDefault();
  const status = $("used-status");
  status.hidden = false;
  status.className = "status";
  const ok = await saveSipUsedSoFar($("used-so-far").value);
  status.textContent = tr(ok ? "astrelle-sip-used-saved" : "astrelle-sip-used-invalid");
  if (!ok) status.className = "status error";
  if (ok) $("used-so-far").value = "";
});

const addonListener = { onEnabled: refreshAddons, onDisabled: refreshAddons, onInstalled: refreshAddons, onUninstalled: refreshAddons };
AddonManager.addAddonListener(addonListener);
const stopFollowingSip = followSipSettings(refreshAddons);

// ---- The disk cache (sizes in KB, as Firefox stores them) ----

const CACHE = "browser.cache.disk.capacity";
const showCache = () => ($("cache-size").value = String(Services.prefs.getIntPref(CACHE, 1048576)));
$("cache-size").addEventListener("change", event => Services.prefs.setIntPref(CACHE, Number(event.target.value)));
Services.prefs.addObserver(CACHE, showCache);
window.addEventListener("unload", () => Services.prefs.removeObserver(CACHE, showCache), { once: true });
showCache();

// ---- Shortcuts: Astrelle's own, made from the command list's (scripts/commands.mjs), so the
// card always says what the keys really do ----

function buildShortcuts() {
  const rows = COMMANDS.filter(command => command.own && command.keys).map(command => {
    const keys = document.createElement("span");
    command.keys.forEach((key, i) => {
      if (i) keys.append(" / ");
      keysOf(key).forEach((name, j) => keys.append(j ? " " : "", Object.assign(document.createElement("kbd"), { textContent: name })));
    });
    const item = document.createElement("li");
    item.dataset.command = command.id;
    item.append(keys, Object.assign(document.createElement("span"), { textContent: tr(labelOf(command)) }));
    return item;
  });
  $("shortcut-list").prepend(...rows);
}
buildShortcuts();

// ---- More ----

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => window.browsingContext.topChromeWindow.openTrustedLinkIn(button.dataset.open, "tab"));
}

// Firefox's panel for choosing the sidebar's tools (the gear opens this page instead).
$("sidebar-tools").addEventListener("click", () => window.browsingContext.topChromeWindow.aetherCustomizeSidebar());

window.addEventListener("unload", () => {
  for (const pref of WATCHED) Services.prefs.removeObserver(pref, refresh);
  Services.prefs.removeObserver(WALLPAPER, wallpaperChanged);
  Services.prefs.removeObserver("aether.palette", paletteChanged);
  AddonManager.removeAddonListener(addonListener);
  stopFollowingSip();
}, { once: true });

// Inside Firefox's Settings (scripts/about-aether.mjs): as long as the page is, so Firefox's page
// scrolls through it.
if (window.frameElement) {
  document.documentElement.toggleAttribute("embedded", true);
  const fit = () => (window.frameElement.style.height = `${document.querySelector(".settings").scrollHeight}px`);
  new ResizeObserver(fit).observe(document.querySelector(".settings"));
}

refresh();
refreshAddons();
buildWallpapers();

// ---- Language: the system's, or any Firefox comes in (each in its own name), in a list that
// folds open with a search box ----

const systemLocale = () => Cc["@mozilla.org/intl/ospreferences;1"].getService(Ci.mozIOSPreferences).systemLocales[0] ?? "en-US";
// Lower case without accents or punctuation, so "francais" finds "français" and "pt br" finds pt-BR.
const plain = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
let active = -1; // the highlighted language, an index into the visible ones

function buildLanguages() {
  const here = new Intl.DisplayNames([Services.locale.appLocaleAsBCP47], { type: "language" });
  const english = new Intl.DisplayNames(["en"], { type: "language" });
  const chosen = Services.prefs.getStringPref("intl.locale.requested", "").split(",")[0];
  const choices = LOCALES.map(locale => ({ locale, name: nameOf(locale), local: here.of(locale) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const system = { locale: "", name: tr("astrelle-language-system", { language: nameOf(firefoxLocaleFor(systemLocale()) ?? systemLocale()) }) };
  $("language-list").replaceChildren(...[system, ...choices].map(({ locale, name, local }, i) => {
    const item = document.createElement("li");
    item.id = `language-${i}`;
    item.role = "option";
    item.dataset.value = locale;
    item.dataset.search = " " + plain([name, local, locale && english.of(locale), locale].filter(Boolean).join(" "));
    item.ariaSelected = String(locale === chosen);
    const label = Object.assign(document.createElement("span"), { textContent: name });
    if (locale) label.lang = locale;
    item.append(label);
    if (local && local !== name) item.append(Object.assign(document.createElement("small"), { textContent: local }));
    return item;
  }));
  $("language-name").textContent = $("language-list").querySelector('[aria-selected="true"]')?.firstChild.textContent ?? system.name;
}

const visibleLanguages = () => [...$("language-list").children].filter(item => !item.hidden);

function highlight(index) {
  const items = visibleLanguages();
  for (const item of items) item.toggleAttribute("active", false);
  active = items.length ? Math.max(0, Math.min(index, items.length - 1)) : -1;
  const item = items[active];
  item?.toggleAttribute("active", true);
  item?.scrollIntoView({ block: "nearest" });
  $("language-search").setAttribute("aria-activedescendant", item?.id ?? "");
}

function foldLanguages(open) {
  $("language-panel").hidden = !open;
  $("language-current").ariaExpanded = String(open);
  if (!open) return;
  $("language-search").value = "";
  filterLanguages();
  const items = visibleLanguages();
  highlight(Math.max(0, items.findIndex(item => item.ariaSelected === "true")));
  $("language-search").focus();
}

function filterLanguages() {
  // Each word typed starts a word of the language's names: "en" finds English, not French.
  const words = plain($("language-search").value).split(" ").filter(Boolean);
  for (const item of $("language-list").children) item.hidden = !words.every(word => item.dataset.search.includes(" " + word));
  $("language-none").hidden = visibleLanguages().length > 0;
  highlight(0);
}

async function chooseLanguage(chosen) {
  foldLanguages(false);
  $("language-download").hidden = true;
  $("language-current").focus();
  const status = $("language-status");
  const locale = firefoxLocaleFor(chosen || systemLocale());
  status.hidden = false;
  status.className = "status";
  try {
    if (locale && !locale.startsWith("en") && !(await hasFirefoxStrings(locale))) {
      status.textContent = tr("astrelle-language-downloading");
      await installLanguage(locale);
    }
    setLanguage(chosen);
    buildLanguages();
    status.textContent = tr("astrelle-language-restart-needed");
    $("language-restart").hidden = false;
  } catch (e) {
    console.error("Astrelle settings: language", e);
    status.className = "status error";
    status.textContent = tr("astrelle-language-failed");
  }
}

$("language-current").addEventListener("click", () => foldLanguages($("language-panel").hidden));
$("language-search").addEventListener("input", filterLanguages);
$("language-search").addEventListener("keydown", event => {
  const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[event.key];
  if (step) highlight(active + step);
  else if (event.key === "Enter" && active >= 0) chooseLanguage(visibleLanguages()[active].dataset.value);
  else if (event.key === "Escape") { foldLanguages(false); $("language-current").focus(); }
  else return;
  event.preventDefault();
});
$("language-list").addEventListener("click", event => {
  const item = event.target.closest("li");
  if (item) chooseLanguage(item.dataset.value);
});
$("language-list").addEventListener("pointermove", event => {
  const item = event.target.closest("li");
  if (item && !item.hasAttribute("active")) highlight(visibleLanguages().indexOf(item));
});
// Clicking anywhere else folds the list away.
document.addEventListener("pointerdown", event => {
  if (!$("language-panel").hidden && !event.target.closest(".languages")) foldLanguages(false);
});
$("language-restart").addEventListener("click", restart);
buildLanguages();

// Firefox's own menus and dialogs in the language Astrelle is in, when they're missing (it was
// chosen in Firefox's own Language section, which counts Astrelle's translation as enough; or a
// download didn't finish): offered here, where the language is, until they're in. Without them
// the window reads the language's way (right to left in Arabic) with Firefox's parts in English.
async function offerFirefoxStrings() {
  const locale = firefoxLocaleFor(wantedLocale());
  if (!locale || locale.startsWith("en") || (await hasFirefoxStrings(locale))) return;
  const status = $("language-status");
  status.hidden = false;
  status.className = "status";
  status.textContent = tr("astrelle-language-offer", { language: nameOf(locale) });
  $("language-download").hidden = false;
}
$("language-download").textContent = tr("astrelle-language-download");
$("language-download").addEventListener("click", async () => {
  const locale = firefoxLocaleFor(wantedLocale());
  const status = $("language-status");
  $("language-download").hidden = true;
  status.className = "status";
  status.textContent = tr("astrelle-language-downloading");
  try {
    await installLanguage(locale);
    status.textContent = tr("astrelle-language-restart-to", { language: nameOf(locale) });
    $("language-restart").hidden = false;
  } catch (e) {
    console.error("Astrelle settings: language", e);
    status.className = "status error";
    status.textContent = tr("astrelle-language-failed");
    $("language-download").hidden = false;
  }
});
offerFirefoxStrings();

// Shortcuts written in the text as this computer's keys (⌘⌥B on a Mac, Ctrl+Alt+C elsewhere): Astrelle's
// from its list (scripts/commands.mjs), Firefox's from its own <key> in the window.
function showKeys(keys) {
  const chrome = window.browsingContext.topChromeWindow?.document;
  for (const [id, command] of Object.entries(keys)) {
    const element = document.querySelector(`[data-l10n-id="${id}"]`);
    if (element) document.l10n.setArgs(element, { keys: shortcutsOf(command, chrome)[0] ?? "" });
  }
}
showKeys({ "settings-hide-the-bars-so-pages": commandById("compact-mode"), "settings-a-row-of-your-bookmarks": { key: "viewBookmarksToolbarKb" } });
