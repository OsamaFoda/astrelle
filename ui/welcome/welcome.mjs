// Astrelle's welcome (opened once, on first run, by scripts/welcome.mjs). It walks through light or
// dark, colours, layout, glass, what closing the last tab does, protection
// (installs uBlock Origin from Mozilla's add-on site) and Sip (the built-in data saver, off
// unless chosen). Every choice applies at once, and the illustration on the right follows it.
// Then, for those who want it, a tour of what Astrelle does that others don't, acted out in the same
// illustration (tour.mjs).
// All of it can be changed later in Astrelle Settings (about:astrelle, settings/), which shares the
// choices in scripts/choices.mjs.

import { follow } from "../scripts/palette.mjs";
import { silkWallpaper } from "../scripts/wallpaper.mjs";
import { supernova } from "../newtab/supernova.mjs";
import { starURL } from "../scripts/app-icon.mjs";
import { CHOICES, setProtection, setSip, saveSipBudget, saveSipUsedSoFar, saveSipYoutube } from "../scripts/choices.mjs";
import { tr } from "../scripts/l10n.mjs";
import { commandById, keysOf, shortcutsOf } from "../scripts/commands.mjs";
import { play, stopDemo } from "./tour.mjs";
import { openSettings } from "../scripts/about-aether.mjs";

const NEW_TAB = "chrome://aether/content/newtab/newtab.html";

const $ = id => document.getElementById(id);
const flow = [...document.querySelectorAll(".step")].map(step => step.dataset.step);
const chosen = { protection: false, sip: false };

follow(document, window);

// ---- Moving between steps ----

const stage = $("stage");
const dots = document.querySelector(".dots");
const scenes = [...document.querySelectorAll(".scene")];
dots.replaceChildren(...flow.map(() => document.createElement("span")));
dots.children[flow.indexOf("tour")].setAttribute("tour", "");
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
  // "Step 3 of 7": of the choices, or of the tour; not the hello, the goodbye and the tour's start.
  const tour = name.startsWith("tour-");
  const steps = flow.filter(step => tour ? step.startsWith("tour-") : !/^(hello|done|tour)/.test(step));
  const count = $("count");
  count.hidden = !steps.includes(name);
  document.l10n.setAttributes(count, "welcome-step-count", { n: steps.indexOf(name) + 1, total: steps.length });
  [...dots.children].forEach((dot, i) => {
    dot.toggleAttribute("current", i === index);
    dot.toggleAttribute("seen", i < index);
  });
  for (const scene of scenes) scene.toggleAttribute("active", scene.dataset.scenes.split(" ").includes(name));
  if (name === "done") summarize();
  const line = incoming.querySelector(".try[tried]");
  if (line) {
    line.removeAttribute("tried");
    document.l10n.setAttributes(line.querySelector(".said"), line.dataset.said);
  }
  if (incoming.dataset.demo) play(incoming);
  else {
    stopDemo();
    refresh();
  }
}

// ---- The star ----

// It's the New Tab page's Supernova, led by this page: where its picture (#star) is, small above the
// illustration from the first choice to the last, charging a little with each, until it bursts at the
// end. Light mode has the picture: the silk it's over is dark.

const star = $("star");
const FIRST = 4.4, LAST = 8.4; // how far into its 16 seconds the first choice and the last hold it (10.2 is the burst)
const led = { at: 5, run: 1.6, beat: 16, when: performance.now(), x: 0, moved: 0 };
function lead() {
  const now = performance.now(), dt = Math.min((now - led.when) / 1000, 0.1), step = current.dataset.step;
  led.when = now;
  if (step === "hello" || step === "done") led.at += dt;
  else {
    const held = FIRST + (LAST - FIRST) * (flow.indexOf(step) - 1) / (flow.length - 3);
    // (Past the burst, on through the dark to the next charge: never back through it.)
    led.at = led.at > 10 ? led.at + dt * 9 : led.at + (held - led.at) * (1 - Math.exp(-dt * 2.4));
  }
  led.at %= 16;
  led.run += dt * (0.15 + 0.068 * led.at);
  led.beat += dt * (1.1 + 0.84 * led.at);
  const { left, top, width } = star.getBoundingClientRect(), w = innerWidth, h = innerHeight;
  if (Math.abs(left + top + width - led.x) > 0.3) led.moved = now;
  led.x = left + top + width;
  return {
    star: [((left + width / 2) / w * 2 - 1) * w / h, 1 - (top + width / 2) / h * 2, width / h],
    pace: [led.at, led.run, led.beat],
    close: true,
    moving: now - led.moved < 150,
  };
}
const living = supernova(window.browsingContext.topChromeWindow, () => CHOICES.palette.get(), lead);
const dark = matchMedia("(prefers-color-scheme: dark)");
const showStar = () => living.show(dark.matches);
dark.addEventListener("change", showStar);
window.addEventListener("unload", () => living.end(), { once: true });

// Whether a step is longer than its panel (Sip, with More options open; a small window), so its
// buttons need the frosted strip behind them.
function markScrolling(step) {
  step.toggleAttribute("scrolls", step.scrollHeight > step.clientHeight + 1);
}
let rising = null; // the step whose words are still rising into place (show)
new ResizeObserver(() => current && current !== rising && markScrolling(current)).observe(document.querySelector(".panel"));
for (const more of document.querySelectorAll("details")) more.addEventListener("toggle", () => markScrolling(more.closest(".step")));

// The steps gone through, for Back to go the same way (the tour can be gone to past the choices, or
// left before its end).
const trail = [];
function go(name) {
  trail.push(current.dataset.step);
  show(name);
}
function next(from) {
  if (from === current) go(flow[flow.indexOf(from.dataset.step) + 1]);
}
for (const button of document.querySelectorAll("[data-go]")) button.addEventListener("click", () => go(button.dataset.go));
for (const button of document.querySelectorAll("[data-back]")) button.addEventListener("click", () => trail.length && show(trail.pop(), "back"));
for (const button of document.querySelectorAll("[data-next]")) {
  button.addEventListener("click", () => next(button.closest(".step")));
}

// A quick spring on whatever was just picked.
function pop(element) {
  element.classList.remove("pop");
  void element.offsetWidth;
  element.classList.add("pop");
}

// The little window goes, and comes back; or it stays.
function closing(closes) {
  const preview = $("pv");
  preview.classList.remove("closes", "stays");
  void preview.offsetWidth;
  preview.classList.add(closes ? "closes" : "stays");
}
$("pv").addEventListener("animationend", event => event.target === $("pv") && $("pv").classList.remove("closes", "stays"));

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
  const preview = $("pv");
  preview.dataset.layout = CHOICES.layout.get();
  if (!current?.dataset.demo) preview.toggleAttribute("compact", compact); // (a demo has its own)
  preview.toggleAttribute("liquid", liquid);
  $("theme-badge").dataset.theme = CHOICES.theme.get();
  const icon = starURL();
  document.querySelector('link[rel="icon"]').href = icon;
  // The page's silk, in the theme's colour too (scripts/wallpaper.mjs makes it, once per theme).
  silkWallpaper(window).then(url => {
    document.body.style.setProperty("--silk", `url("${url}")`);
    document.body.setAttribute("silk", "");
  });
  for (const img of document.querySelectorAll(".orb, .orb-small")) {
    if (img.src !== icon) img.src = icon;
  }
  showStar();
}

for (const group of document.querySelectorAll("[data-pref]")) {
  for (const button of group.querySelectorAll("[data-value]")) {
    button.addEventListener("click", () => {
      CHOICES[group.dataset.pref].set(button.dataset.value);
      pop(button);
      refresh();
      if (group.dataset.pref === "lastTab") closing(button.dataset.value === "close");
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

document.querySelectorAll(".step h1").forEach(splitWords);
show(flow[0]);
refresh();
// A theme chosen elsewhere (Settings, the command list) recolours the star here too.
Services.prefs.addObserver("aether.palette", refresh);
window.addEventListener("unload", () => Services.prefs.removeObserver("aether.palette", refresh), { once: true });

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

// ---- The tour ----

// Its shortcuts' key caps; and pressed on their step, they play it there rather than do it here.
for (const line of document.querySelectorAll(".try")) {
  const shift = keysOf({ modifiers: "shift", key: "A" })[0], command = commandById(line.dataset.command);
  line.querySelector(".caps").replaceChildren(...(command ? keysOf(command.keys.at(-1)) : [shift])
    .map(text => Object.assign(document.createElement("kbd"), { textContent: text })));
}
function tried() {
  const line = current.querySelector(".try"), said = line.querySelector(".said");
  if (!line.hasAttribute("tried")) line.dataset.said = said.dataset.l10nId;
  line.setAttribute("tried", "");
  document.l10n.setAttributes(said, "welcome-tour-done");
  play(current, true);
}
// (The browser hears its shortcuts before any page does, and asks here: scripts/command-palette.mjs.)
window.aetherTries = id => {
  const ours = current.querySelector(".try")?.dataset.command === id;
  if (ours) tried();
  return ours;
};
$("pv").addEventListener("click", event => {
  if (!current.dataset.demo) return;
  if (event.shiftKey && current.dataset.demo === "peek") tried();
  else play(current, true);
});
// Its last step leads to the real thing: Settings, with a tour of its own (settings/settings.mjs).
$("tour-settings").addEventListener("click", () => openSettings(window.browsingContext.topChromeWindow, "tour"));
