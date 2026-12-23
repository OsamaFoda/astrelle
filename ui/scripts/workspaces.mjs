// Workspaces: separate sets of tabs (Main, Study, …) you switch between, like Zen.
// Each tab remembers its workspace in the session, so it survives restarts; switching shows that
// workspace's tabs and hides the others. Pinned tabs are shared by every workspace. The switcher
// is a toolbar item, so it rides under the address bar in the sidebar, or sits in the top toolbar.
// Right-click a workspace to rename or delete it (its tabs move, they're never closed), and
// right-click a tab for "Move to Workspace".

const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
import { tr } from "./l10n.mjs";
import { commandById, shortcutsOf } from "./commands.mjs";
import { isOwnPin } from "./own-pins.mjs";
import { SPRING, flow, glassBox, glassOf } from "./tab-lens.mjs";

const LIST = "aether.workspaces"; // [{ id, name }], shared by all windows
// Where each deleted workspace's tabs went, { deletedId: heirId }, so every window sends them to
// the same place, and so do tabs that come back later (a reopened window, the last session).
// Not "aether.workspaces.…", which the list's observer would also see.
const HEIRS = "aether.workspaceHeirs";
const KEY = "aetherWorkspace"; // session value: a tab's workspace, and a window's active one
const WIDGET = "aether-workspaces";

function workspaces() {
  let list = [];
  try {
    list = JSON.parse(Services.prefs.getStringPref(LIST, "[]"));
  } catch {}
  return list.length ? list : [{ id: "home", name: "Main" }]; // not "Home", which reads as the home button
}

function saveWorkspaces(list) {
  Services.prefs.setStringPref(LIST, JSON.stringify(list));
}

function heirs() {
  try {
    return JSON.parse(Services.prefs.getStringPref(HEIRS, "{}"));
  } catch {
    return {};
  }
}

// The workspace a saved id stands for now: itself, or the one its tabs moved to when it was
// deleted (following later deletions too), or null if there's none.
function resolve(id) {
  const known = new Set(workspaces().map(w => w.id));
  const moved = heirs();
  const seen = new Set();
  while (id && !known.has(id) && !seen.has(id)) {
    seen.add(id);
    id = moved[id];
  }
  return known.has(id) ? id : null;
}

// One widget for all windows. Windows opened later build its node before their scripts run,
// so the node starts empty and each window's controller fills it in. (getWidget can't tell if
// it exists, since it answers for any id, so creating it a second time just throws.)
try {
  CustomizableUI.createWidget({
    id: WIDGET,
    type: "custom",
    label: tr("astrelle-workspaces"),
    defaultArea: CustomizableUI.AREA_NAVBAR,
    overflows: false, // always visible, never tucked into the » menu
    onBuild(doc) {
      const item = doc.createXULElement("toolbaritem");
      item.id = WIDGET;
      item.setAttribute("label", tr("astrelle-workspaces"));
      item.setAttribute("removable", "true");
      item.setAttribute("overflows", "false"); // custom widgets don't get this from `overflows`
      // On a toolbar too narrow for them all, the wheel scrolls through them.
      item.addEventListener("wheel", event => {
        if (!event.deltaY || event.deltaX || item.scrollWidth <= item.clientWidth) return;
        item.scrollLeft += event.deltaY * (event.deltaMode ? 30 : 1);
        event.preventDefault();
      });
      doc.defaultView.aetherWorkspaces?.render(item);
      return item;
    },
  });
} catch {
  // Already created this session.
}

// The switcher's buttons: one per workspace, the one you're in (`current`) marked, then "+". With only
// one workspace there's nothing to switch to, so it's just "+". (What they do is the window's: init.)
function buttonsFor(doc, current) {
  const list = workspaces();
  const buttons = list.length < 2 ? [] : list.map(ws => {
    const button = doc.createElement("button");
    button.className = "aether-ws";
    button.textContent = ws.name;
    button.dataset.ws = ws.id;
    button.title = tr("astrelle-workspace-button-title", { name: ws.name });
    button.toggleAttribute("active", ws.id === current);
    button.setAttribute("aria-pressed", String(ws.id === current)); // read out as the one you're in
    return button;
  });
  const add = doc.createElement("button");
  add.className = "aether-ws aether-ws-add";
  add.textContent = "+";
  add.title = tr("astrelle-workspace-add-title");
  add.setAttribute("aria-label", tr("astrelle-workspace-add")); // not "plus"
  // Buttons for the toolbar's arrow keys (browser-toolbarKeyNav.js only takes role="button").
  for (const button of [...buttons, add]) button.setAttribute("role", "button");
  return { buttons, add };
}

// The switcher's buttons as soon as the window has loaded, before it's first drawn (boot.sys.mjs),
// rather than a moment after: none marked yet, as the window doesn't know yet which workspace it's
// in (its session is restored after); the glass comes to it once it does (init, render).
export function early(win) {
  const item = win.document.getElementById(WIDGET);
  if (!item || item.childElementCount) return;
  const { buttons, add } = buttonsFor(win.document, null);
  item.replaceChildren(...buttons, add);
  item.toggleAttribute("several", buttons.length > 0);
}

export function init(win) {
  const { gBrowser } = win;
  const doc = win.document;

  const active = () => resolve(SessionStore.getCustomWindowValue(win, KEY)) || workspaces()[0].id;
  const workspaceOf = tab => SessionStore.getCustomTabValue(tab, KEY) || null;
  const assign = (tab, id) => SessionStore.setCustomTabValue(tab, KEY, id);
  // Pinned tabs, and pinned split views (scripts/split-view.mjs), are in every workspace.
  const everywhere = t => t.pinned || !!SessionStore.getCustomTabValue(t, "aether-split-pinned");
  const tabsIn = id => gBrowser.tabs.filter(t => !everywhere(t) && workspaceOf(t) === id);

  // Show the active workspace's tabs and hide the rest. Tabs of a deleted workspace join its heir,
  // and tabs with no workspace join the active one.
  function apply() {
    const current = active();
    const known = new Set(workspaces().map(w => w.id));
    for (const tab of gBrowser.tabs) {
      if (everywhere(tab)) continue;
      if (!known.has(workspaceOf(tab))) assign(tab, resolve(workspaceOf(tab)) || current);
      if (workspaceOf(tab) === current) gBrowser.showTab(tab);
      else if (!tab.selected) gBrowser.hideTab(tab);
    }
    // A tab group shows only in the workspaces that have its tabs: hiding its tabs leaves its name.
    for (const group of gBrowser.tabGroups ?? []) group.hidden = !group.tabs.some(tab => workspaceOf(tab) === current);
    render();
  }

  // The list of the workspace you go to glides in from its side (from the right for a workspace
  // to the right), each tab a moment after the one above, while the tab highlight slides from the
  // tab you left to the one you land on (scripts/tab-lens.mjs): one movement, not a jump.
  function glideIn(from, to) {
    if (!from || from === to || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const order = workspaces().map(w => w.id);
    const side = Math.sign(order.indexOf(to) - order.indexOf(from)) || 1;
    const rtl = win.getComputedStyle(gBrowser.tabContainer).direction === "rtl";
    const dx = 28 * side * (rtl ? -1 : 1);
    const list = gBrowser.tabContainer;
    for (const running of list.getAnimations({ subtree: true })) if (running.id === "aether-ws-glide") running.cancel();
    // Only what's in sight in the list (the rest would move unseen).
    const box = list.arrowScrollbox?.scrollbox?.getBoundingClientRect();
    const seen = el => { const r = el.getBoundingClientRect(); return !!r.height && (!box || (r.bottom > box.top && r.top < box.bottom)); };
    // (A split view's tabs move as one, with their row.)
    const parts = [...new Set([...list.querySelectorAll(".tabbrowser-tab:not([pinned]):not([hidden]), .tab-group-label-container")]
      .map(el => el.closest("tab-split-view-wrapper") ?? el))].filter(seen);
    parts.forEach((part, i) => {
      const options = { id: "aether-ws-glide", duration: 420, delay: Math.min(i, 10) * 26, easing: SPRING, fill: "backwards" };
      // The tab you land on (or the split view it's in) keeps still for its glass to arrive; names
      // fade in.
      if (part.selected || part.hasAttribute("hasactivetab")) {
        for (const content of part.querySelectorAll(".tab-content")) content.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, easing: "ease-out" });
        return;
      }
      part.animate([{ opacity: 0 }, { opacity: 1 }], options);
      // Added to any other glide it's in (a tab closing above it, say), not in place of it.
      part.animate([{ translate: `${dx}px 0` }, { translate: "0 0" }], { ...options, composite: "add" });
    });
  }

  const lastIn = new Map(); // workspace id -> the tab you were last on there
  function switchTo(id) {
    if (id === active()) return;
    const from = active();
    // Where the tab you leave has its glass now, for the highlight to slide from (scripts/tab-lens.mjs):
    // the tabs about to show may sit above it in the list and push it down until they're hidden.
    const leaving = gBrowser.selectedTab;
    const glass = glassOf(leaving);
    win.aetherLensFrom = { tab: leaving, rect: glass && glassBox(glass, glass.getBoundingClientRect()) };
    SessionStore.setCustomWindowValue(win, KEY, id);
    const tabs = tabsIn(id);
    tabs.forEach(t => gBrowser.showTab(t));
    // Land on the tab last used there (a pinned one too: they're in every workspace, so it's
    // remembered which one you were on in each), or a fresh new tab if the workspace is empty.
    const remembered = lastIn.get(id)?.deref();
    const last = remembered?.isConnected && !remembered.closing && (everywhere(remembered) || tabs.includes(remembered))
      ? remembered : tabs.sort((a, b) => b.lastAccessed - a.lastAccessed)[0];
    if (last) gBrowser.selectedTab = last;
    else win.BrowserCommands.openTab();
    win.aetherLensFrom = null;
    apply();
    glideIn(from, id);
  }

  function moveTabs(tabs, id) {
    // A split view's tabs move together: half of one left behind would be hidden in its workspace.
    tabs = [...new Set(tabs.flatMap(tab => tab.splitview?.tabs ?? [tab]))];
    for (const tab of tabs) {
      if (everywhere(tab)) continue;
      if (tab.selected && id !== active()) {
        const next = gBrowser._findTabToBlurTo(tab, tabs);
        if (next) gBrowser.selectedTab = next;
        else win.BrowserCommands.openTab();
      }
      assign(tab, id);
    }
    apply();
  }

  // The workspace `step` places along the list from the one you're in, round from the end to the
  // start: 1 the next, -1 the previous.
  function neighbour(step) {
    const list = workspaces();
    const here = list.findIndex(w => w.id === active());
    return list[(here + step + list.length) % list.length].id;
  }

  // Ctrl+Alt+E and Ctrl+Alt+Q (on a Mac ⌘⌥] and ⌘⌥[), and the command list.
  const switchBy = step => switchTo(neighbour(step));

  // Ctrl+Alt+Shift+E and Ctrl+Alt+Shift+Q (⌘⌥⇧] and ⌘⌥⇧[): the tab (or the selected tabs) goes to the next or
  // previous workspace, and you go with it, as Ctrl+Shift+Page Down takes a tab along the tab strip.
  function moveBy(step) {
    const tab = gBrowser.selectedTab;
    if (!tab || everywhere(tab) || workspaces().length < 2) return;
    const id = neighbour(step);
    moveTabs(tab.multiselected ? gBrowser.selectedTabs : [tab], id);
    switchTo(id);
    gBrowser.selectedTab = tab;
  }

  function create() {
    const name = { value: "" };
    if (!Services.prompt.prompt(win, tr("astrelle-workspace-new-title"), tr("astrelle-workspace-new-prompt"), name, null, { value: false })) return;
    const label = name.value.trim();
    if (!label) return;
    const id = `ws-${Date.now().toString(36)}`;
    saveWorkspaces([...workspaces(), { id, name: label }]);
    switchTo(id);
  }

  function rename(id) {
    const name = { value: workspaces().find(w => w.id === id).name };
    if (!Services.prompt.prompt(win, tr("astrelle-workspace-rename-title"), tr("astrelle-workspace-rename-prompt"), name, null, { value: false })) return;
    if (!name.value.trim()) return;
    // Read the list again: another window may have changed it while the name was being typed.
    const list = workspaces();
    const ws = list.find(w => w.id === id);
    if (!ws) return;
    ws.name = name.value.trim();
    saveWorkspaces(list);
  }

  // Deleting moves the workspace's tabs to the first remaining one; nothing is closed.
  function remove(id) {
    const list = workspaces();
    if (list.length < 2) return;
    const heir = list.find(w => w.id !== id);
    // Its tabs move in every window, so count them all (a window still opening has none yet).
    const windows = [...Services.wm.getEnumerator("navigator:browser")];
    const count = windows.flatMap(w => w.gBrowser?.tabs ?? []).filter(t => !everywhere(t) && workspaceOf(t) === id).length;
    const ok = Services.prompt.confirm(win, tr("astrelle-workspace-delete-title"),
      tr("astrelle-workspace-delete-prompt", { name: list.find(w => w.id === id).name, tabs: count, heir: heir.name }));
    if (ok) deleteWorkspace(id);
  }

  function deleteWorkspace(id) {
    const rest = workspaces().filter(w => w.id !== id);
    if (!rest.length) return;
    Services.prefs.setStringPref(HEIRS, JSON.stringify({ ...heirs(), [id]: rest[0].id }));
    saveWorkspaces(rest); // every window re-applies through the pref observer
  }

  // The switcher (buttonsFor): a click on a workspace goes there, a right-click offers to rename or
  // delete it, and "+" makes a new one.
  function render(item = doc.getElementById(WIDGET)) {
    if (!item) return;
    // Nothing to do when nothing in it changed: made again mid-slide (a tab restored as you
    // arrive, say), the glass on its way would go.
    const current0 = active();
    const looks = JSON.stringify([workspaces().map(ws => [ws.id, ws.name]), current0]);
    if (item.dataset.looks === looks && item.childElementCount) return;
    item.dataset.looks = looks;
    const before = item.querySelector(".aether-ws[active]");
    const from = before && { id: before.dataset.ws, box: before.getBoundingClientRect() };
    const current = active();
    const { buttons, add } = buttonsFor(doc, current);
    for (const button of buttons) {
      const id = button.dataset.ws;
      button.addEventListener("click", () => switchTo(id));
      button.addEventListener("contextmenu", event => {
        event.preventDefault();
        event.stopPropagation();
        // From the keyboard (the menu key, Shift+F10) under the button; from the mouse, at it.
        if (event.inputSource === MouseEvent.MOZ_SOURCE_KEYBOARD || (!event.screenX && !event.screenY)) {
          workspaceMenu(id).openPopup(button, "after_start");
        } else {
          workspaceMenu(id).openPopupAtScreen(event.screenX, event.screenY, true);
        }
      });
    }
    add.addEventListener("click", create);
    item.replaceChildren(...buttons, add);
    item.toggleAttribute("several", buttons.length > 0);
    // Keep the workspace you're in scrolled into view (on a narrow top toolbar).
    const shown = buttons.find(button => button.hasAttribute("active"));
    if (shown && item.scrollWidth > item.clientWidth) {
      const left = shown.getBoundingClientRect().left - item.getBoundingClientRect().left + item.scrollLeft;
      if (left < item.scrollLeft || left + shown.offsetWidth > item.scrollLeft + item.clientWidth) {
        item.scrollLeft = left - (item.clientWidth - shown.offsetWidth) / 2;
      }
    }
    if (from && shown && shown.dataset.ws !== from.id) slideGlass(item, from.box, shown, buttons.find(button => button.dataset.ws === from.id));
  }

  // As the tabs' highlight does (scripts/tab-lens.mjs, the same setting): the glass slides from
  // the workspace you left to the one you're in and settles. Between names of much the same length
  // it stretches a little along the way it travels (sideways, or down to another row); between a
  // short one and a long one, the change of length is the stretch, in step with the slide, so both
  // its ends move steadily one way. The names' colours change as it goes, not before it leaves. A
  // stand-in makes the trip, as the buttons are new each time; the button's own glass waits.
  // (The trip the glass is on, or was last: switching again on its way, it sets off from where it
  // is, at its speed, as the tabs' does.)
  let trip = null;
  function slideGlass(item, rested, to, left) {
    if (!Services.prefs.getBoolPref("aether.tabLens", true) || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = win.performance.now();
    const going = trip?.at(now);
    trip?.cancel();
    trip = null;
    const start = going ?? { box: rested };
    if (!start.box.width) return;
    const end = to.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const dx = start.box.left + start.box.width / 2 - (end.left + end.width / 2);
    const dy = start.box.top + start.box.height / 2 - (end.top + end.height / 2);
    const distance = Math.hypot(dx, dy);
    if (!end.width || (distance < 1 && !going) || distance > 2000) return;
    item.querySelector(".aether-ws-lens")?.remove();
    const lens = doc.createElement("div");
    lens.className = "aether-ws-lens";
    Object.assign(lens.style, { left: `${end.left - box.left + item.scrollLeft}px`, top: `${end.top - box.top}px`, width: `${end.width}px`, height: `${end.height}px` });
    item.append(lens);
    // The button's own glass hands over to the stand-in at once, both ways: fading, it would show
    // a second, faint glass where the trip ends as it starts, and dip as it ends.
    const handOver = () => to.getAnimations().forEach(a => a.transitionProperty && a.finish());
    to.setAttribute("aether-lens-moving", "");
    handOver();
    const made = flow(lens, start, end, { hold: true, at: now });
    const { slide, duration } = made;
    trip = made.trip;
    // The name the glass arrives at takes the theme's colour as it gets there; the one it left
    // lets it go as it leaves.
    // (At once, the one left as the glass leaves it and the other as it arrives: a colour can't
    // change on the graphics card, and fading it had the window drawn on every frame of the slide.)
    if (left) {
      const [lit, unlit] = [win.getComputedStyle(to).color, win.getComputedStyle(left).color];
      to.style.color = unlit;
      left.style.color = lit;
      win.setTimeout(() => left.style.removeProperty("color"), duration * 0.4);
      win.setTimeout(() => to.style.removeProperty("color"), duration * 0.6);
    }
    slide.finished.catch(() => {}).finally(() => {
      lens.remove();
      to.removeAttribute("aether-lens-moving");
      handOver();
    });
  }

  let menu = null;
  function workspaceMenu(id) {
    menu?.remove();
    menu = doc.createXULElement("menupopup");
    const item = (label, action, disabled = false) => {
      const entry = doc.createXULElement("menuitem");
      entry.setAttribute("label", label);
      if (disabled) entry.setAttribute("disabled", "true");
      entry.addEventListener("command", action);
      menu.append(entry);
    };
    item(tr("astrelle-workspace-rename"), () => rename(id));
    item(tr("astrelle-workspace-delete"), () => remove(id), workspaces().length < 2);
    doc.getElementById("mainPopupSet").append(menu);
    return menu;
  }

  // "Move to Workspace" in the tab right-click menu.
  const tabMenu = doc.getElementById("tabContextMenu");
  const moveMenu = doc.createXULElement("menu");
  moveMenu.setAttribute("label", tr("astrelle-move-to-workspace"));
  const movePopup = doc.createXULElement("menupopup");
  moveMenu.append(movePopup);
  tabMenu?.prepend(moveMenu);
  tabMenu?.addEventListener("popupshowing", event => {
    if (event.target !== tabMenu) return;
    const tab = win.TabContextMenu.contextTab;
    const tabs = tab?.multiselected ? gBrowser.selectedTabs : [tab];
    moveMenu.hidden = !tab || everywhere(tab) || workspaces().length < 2;
    // For the tab you're on, the next and previous workspaces show the keys that move it there.
    const keyFor = id => shortcutsOf(commandById(id))[0];
    const keys = tab?.selected && !moveMenu.hidden ?
      { [neighbour(-1)]: keyFor("workspace-move-previous"), [neighbour(1)]: keyFor("workspace-move-next") } : {};
    movePopup.replaceChildren(...workspaces().filter(w => w.id !== workspaceOf(tab)).map(ws => {
      const entry = doc.createXULElement("menuitem");
      entry.setAttribute("label", ws.name);
      if (keys[ws.id]) entry.setAttribute("acceltext", keys[ws.id]);
      entry.addEventListener("command", () => moveTabs(tabs, ws.id));
      return entry;
    }));
  });

  // Closing the last tab of a workspace leaves a new tab in it, rather than Firefox's handling
  // of the last tab in a window: with "close Astrelle with the last tab" on, that would close
  // the window and every other workspace's tabs with it.
  const firefoxRemoveTab = gBrowser.removeTab;
  gBrowser.removeTab = function (tab, ...rest) {
    const elsewhere = () => this.tabs.some(t => t !== tab && !everywhere(t) && !t.closing && workspaceOf(t) !== active());
    if (tab && !everywhere(tab) && !tab.closing && tab.visible && this.visibleTabs.filter(t => !isOwnPin(t)).length === 1 && elsewhere()) {
      win.BrowserCommands.openTab();
    }
    return firefoxRemoveTab.call(this, tab, ...rest);
  };

  const container = gBrowser.tabContainer;
  // New tabs join the active workspace, and so does a tab moved here from another window: it's
  // shown where it was put.
  container.addEventListener("TabOpen", event => {
    if (!workspaceOf(event.target)) assign(event.target, active());
    else if (event.detail?.adoptedTab && workspaceOf(event.target) !== active()) {
      assign(event.target, active());
      apply();
    }
  });
  container.addEventListener("TabUnpinned", event => assign(event.target, active()));
  // A tab joining or leaving a group can show or hide that group here.
  container.addEventListener("TabGrouped", () => apply());
  container.addEventListener("TabUngrouped", () => apply());
  // Selecting a tab from another workspace (e.g. "Switch to tab" in the address bar) goes there.
  container.addEventListener("TabSelect", event => {
    win.setTimeout(() => event.target.selected && lastIn.set(active(), new WeakRef(event.target)));
    const ws = workspaceOf(event.target);
    if (!everywhere(event.target) && ws && ws !== active() && workspaces().some(w => w.id === ws)) {
      const from = active();
      SessionStore.setCustomWindowValue(win, KEY, ws);
      apply();
      glideIn(from, ws);
    }
  });
  // A restored tab (reopening a closed tab, or the session after a restart) takes its saved
  // workspace, unless it's being shown right now, in which case it joins the active one.
  container.addEventListener("SSTabRestoring", event => {
    if (event.target.selected && workspaceOf(event.target) !== active()) assign(event.target, active());
    apply();
  });
  win.addEventListener("SSWindowRestored", apply);

  const onListChange = () => apply();
  Services.prefs.addObserver(LIST, onListChange);
  win.addEventListener("unload", () => Services.prefs.removeObserver(LIST, onListChange), { once: true });

  win.aetherWorkspaces = { adopt: tab => assign(tab, active()), render, apply, switchTo, switchBy, moveTabs, moveBy, active, workspaceOf, create, rename, remove, deleteWorkspace };
  // A window made from a moved tab ("Move to New Window", or dragged out) opens on its workspace.
  if (!SessionStore.getCustomWindowValue(win, KEY)) {
    const moved = resolve(workspaceOf(gBrowser.selectedTab));
    if (moved) SessionStore.setCustomWindowValue(win, KEY, moved);
  }
  apply();
}
