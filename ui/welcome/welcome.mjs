// Astrelle's welcome (opened once, on first run, by scripts/welcome.mjs). It walks through light or
// dark, colours, layout, glass, what closing the last tab does, protection
// (installs uBlock Origin from Mozilla's add-on site) and Sip (the built-in data saver, off
// unless chosen). Every choice applies at once, and the illustration on the right follows it.
// All of it can be changed later in Astrelle Settings (about:astrelle, settings/), which shares the
// choices in scripts/choices.mjs.

import { follow } from "../scripts/palette.mjs";
import { silkWallpaper } from "../scripts/wallpaper.mjs";
import { starURL } from "../scripts/app-icon.mjs";
import { CHOICES, setProtection, setSip, saveSipBudget, saveSipUsedSoFar, saveSipYoutube } from "../scripts/choices.mjs";
import { tr } from "../scripts/l10n.mjs";
import { commandById, shortcutsOf } from "../scripts/commands.mjs";

const NEW_TAB = "chrome://aether/content/newtab/newtab.html";

const $ = id => document.getElementById(id);
const flow = [...document.querySelectorAll(".step")].map(step => step.dataset.step);
const chosen = { protection: false, sip: false };

follow(document, window);

// ---- Moving between steps ----

const stage = $("stage");
const back = $("back");
const dots = document.querySelector(".dots");
const scenes = [...document.querySelectorAll(".scene")];
dots.replaceChildren(...flow.map(() => document.createElement("span")));
let current = null;

// The leaving step slides and blurs away while the next one springs in from the other side;
// the illustrations for the step crossfade on the right.
function show(name, dir = "forward") {
  const incoming = document.querySelector(`.step[data-step="${name}"]`);
  if (incoming === current) return;
  stage.dataset.dir = dir;
  if (current) {
    const leaving = current;
    leaving.setAttribute("leaving", "");
    setTimeout(() => {
      leaving.removeAttribute("leaving");
      if (leaving !== current) leaving.hidden = true;
    }, 300);
  }
  incoming.removeAttribute("leaving");
  incoming.hidden = false;
  current = incoming;

  const index = flow.indexOf(name);
  stage.dataset.step = name;
  // Measured once its words have risen into place: on their way up they reach past the panel's
  // foot for a moment, and the step looked long enough to need the frosted strip, which showed
  // behind its buttons and went again.
  incoming.removeAttribute("scrolls");
  rising = incoming;
  Promise.allSettled(incoming.getAnimations({ subtree: true }).filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished))
    .then(() => {
      if (rising === incoming) rising = null;
      if (current === incoming) markScrolling(incoming);
    });
  // "Step 3 of 7": the choices, not the hello and the goodbye.
  const steps = flow.filter(step => step !== "hello" && step !== "done");
  const count = $("count");
  count.hidden = !steps.includes(name);
  document.l10n.setAttributes(count, "welcome-step-count", { n: steps.indexOf(name) + 1, total: steps.length });
  [...dots.children].forEach((dot, i) => {
    dot.toggleAttribute("current", i === index);
    dot.toggleAttribute("seen", i < index);
  });
  back.hidden = index === 0 || name === "done";
  for (const scene of scenes) scene.toggleAttribute("active", scene.dataset.scenes.split(" ").includes(name));
  if (name === "done") summarize();
}

// Whether a step is longer than its panel (Sip, with More options open; a small window), so its
// buttons need the frosted strip behind them.
function markScrolling(step) {
  step.toggleAttribute("scrolls", step.scrollHeight > step.clientHeight + 1);
}
let rising = null; // the step whose words are still rising into place (show)
new ResizeObserver(() => current && current !== rising && markScrolling(current)).observe(document.querySelector(".panel"));
for (const more of document.querySelectorAll("details")) more.addEventListener("toggle", () => markScrolling(more.closest(".step")));

function next(from) {
  show(flow[flow.indexOf(from.dataset.step) + 1]);
}

for (const button of document.querySelectorAll("[data-next]")) {
  button.addEventListener("click", () => next(button.closest(".step")));
}

back.addEventListener("click", () => show(flow[flow.indexOf(current.dataset.step) - 1], "back"));

// A quick spring on whatever was just picked.
function pop(element) {
  element.classList.remove("pop");
  void element.offsetWidth;
  element.classList.add("pop");
}

// ---- Look and feel ----

function refresh() {
  for (const group of document.querySelectorAll("[data-pref]")) {
    const value = CHOICES[group.dataset.pref].get();
    for (const button of group.querySelectorAll("[data-value]")) {
      button.setAttribute("aria-pressed", button.dataset.value === value);
    }
  }
  const compact = Services.prefs.getBoolPref("aether.compactMode", false);
  const liquid = CHOICES.glass.get() === "liquid";
  $("compact").checked = compact;
  $("glass-demo").toggleAttribute("liquid", liquid);
  const preview = $("pv");
  preview.dataset.layout = CHOICES.layout.get();
  preview.toggleAttribute("compact", compact);
  preview.toggleAttribute("liquid", liquid);
  $("theme-badge").dataset.theme = CHOICES.theme.get();
  const icon = starURL();
  document.querySelector('link[rel="icon"]').href = icon;
  // The page's silk, in the theme's colour too (scripts/wallpaper.mjs makes it, once per theme).
  silkWallpaper(window).then(url => {
    document.body.style.setProperty("--silk", `url("${url}")`);
    document.body.setAttribute("silk", "");
  });
  for (const img of document.querySelectorAll(".orb")) {
    if (img.src === icon) continue;
    img.src = icon;
    if (img.id) pop(img);
  }
}

for (const group of document.querySelectorAll("[data-pref]")) {
  for (const button of group.querySelectorAll("[data-value]")) {
    button.addEventListener("click", () => {
      CHOICES[group.dataset.pref].set(button.dataset.value);
      pop(button);
      refresh();
    });
  }
}

$("compact").addEventListener("change", event => {
  Services.prefs.setBoolPref("aether.compactMode", event.target.checked);
  refresh();
});

// ---- Protection: uBlock Origin ----

$("protection-on").addEventListener("click", async () => {
  const step = $("protection-on").closest(".step");
  const status = $("protection-status");
  const buttons = step.querySelectorAll("button");
  buttons.forEach(b => (b.disabled = true));
  status.hidden = false;
  status.className = "status";
  status.textContent = tr("astrelle-addon-downloading");
  try {
    await setProtection(true);
    chosen.protection = true;
    $("protect-scene").setAttribute("on", "");
    status.textContent = tr("astrelle-protection-on");
    setTimeout(() => next(step), 900);
  } catch (e) {
    console.error("Astrelle welcome: protection", e);
    status.className = "status error";
    status.textContent = tr("astrelle-download-failed-skip");
    buttons.forEach(b => (b.disabled = false));
  }
});

// ---- Sip ----

for (const [id, on] of [["sip-on", true], ["sip-off", false]]) {
  $(id).addEventListener("click", async () => {
    const step = $(id).closest(".step");
    step.querySelectorAll("button").forEach(b => (b.disabled = true));
    try {
      await setSip(on);
      if (on) {
        // An empty budget leaves the one Sip already has.
        if (Number($("budget-gb").value) > 0) await saveSipBudget($("budget-gb").value, $("reset-day").value);
        await saveSipYoutube($("youtube-quality").value);
        if (Number($("used-so-far").value) > 0) await saveSipUsedSoFar($("used-so-far").value);
      }
      chosen.sip = on;
    } catch (e) {
      console.error("Astrelle welcome: Sip", e);
    }
    step.querySelectorAll("button").forEach(b => (b.disabled = false));
    next(step);
  });
}

// ---- Done ----

function summarize() {
  const which = chosen.protection && chosen.sip ? "both" : chosen.protection ? "protection" : chosen.sip ? "sip" : "none";
  $("summary").textContent = tr(`astrelle-welcome-done-${which}`);
}

$("start").addEventListener("click", () => {
  window.browsingContext.topChromeWindow.openTrustedLinkIn(NEW_TAB, "current");
});

// ---- Decoration ----

// Headings appear word by word.
function splitWords(heading) {
  const words = heading.textContent.trim().split(/\s+/);
  heading.replaceChildren(...words.flatMap((text, i) => {
    const word = document.createElement("span");
    word.className = "word";
    word.style.setProperty("--w", i);
    word.textContent = text;
    return i ? [" ", word] : [word];
  }));
}

function decorate() {
  const colours = ["var(--p-glow-1)", "var(--p-glow-2)", "var(--p-glow-3)", "var(--p-accent)"];
  const make = (className, style) => {
    const element = document.createElement("i");
    if (className) element.className = className;
    element.style.cssText = style;
    return element;
  };

  // Feed cards for the glass demo, twice over so the scroll loops without a seam.
  const cards = Array.from({ length: 8 }, (_, i) => {
    const card = make("card", `--c: ${colours[i % 4]}`);
    card.append(document.createElement("b"), document.createElement("span"));
    return card;
  });
  $("feed").replaceChildren(...cards, ...cards.map(card => card.cloneNode(true)));

  // Sparkles for the end, a ring of them in the theme's colours.
  document.querySelector(".sparks").replaceChildren(...Array.from({ length: 14 }, (_, i) =>
    make(i % 2 ? "square" : "", `--a: ${i * (360 / 14)}deg; --r: ${150 + (i % 3) * 32}px; --c: ${colours[i % 4]}`)));
}

document.querySelectorAll(".step h1").forEach(splitWords);
decorate();
refresh();
// A theme chosen elsewhere (Settings, the command list) recolours the star here too.
Services.prefs.addObserver("aether.palette", refresh);
window.addEventListener("unload", () => Services.prefs.removeObserver("aether.palette", refresh), { once: true });
show(flow[0]);

// The disk cache's size (in KB, as Firefox stores it), the same choice as in Settings.
const CACHE = "browser.cache.disk.capacity";
$("cache-size").value = String(Services.prefs.getIntPref(CACHE, 1048576));
$("cache-size").addEventListener("change", event => Services.prefs.setIntPref(CACHE, Number(event.target.value)));

// Shortcuts written in the text as this computer's keys (⌘⌥B on a Mac, Ctrl+Alt+C elsewhere): Astrelle's
// from its list (scripts/commands.mjs), Firefox's from its own <key> in the window.
function showKeys(keys) {
  const chrome = window.browsingContext.topChromeWindow?.document;
  for (const [id, command] of Object.entries(keys)) {
    const element = document.querySelector(`[data-l10n-id="${id}"]`);
    if (element) document.l10n.setArgs(element, { keys: shortcutsOf(command, chrome)[0] ?? "" });
  }
}
showKeys({ "welcome-ctrl-alt-s-puts-two": commandById("split-view"), "welcome-ctrl-alt-c-hides-the": commandById("compact-mode") });
