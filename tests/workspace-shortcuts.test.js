// Workspaces from the keyboard: Ctrl+Alt+E goes to the next workspace and Ctrl+Alt+Q to the
// previous one (round from the last to the first); with Shift the tab goes too, and you with it;
// Ctrl+Alt+N starts a new one; the tab's "Move to Workspace" menu shows those keys. With a single
// workspace they leave everything as it was.
const wait = ms => new Promise(r => setTimeout(r, ms));
const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
const press = (code, mods = {}) => document.documentElement.dispatchEvent(new KeyboardEvent("keydown",
  { bubbles: true, cancelable: true, ctrlKey: true, altKey: true, key: code.slice(3).toLowerCase(), code, ...mods }));
const ws = window.aetherWorkspaces;
const seen = {};

// One workspace: nothing to go to.
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }]));
await wait(500);
const tabsBefore = gBrowser.tabs.length;
press("KeyE");
press("KeyE", { shiftKey: true });
await wait(300);
seen.single = ws.active() === "home" && gBrowser.tabs.length === tabsBefore;

Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "study", name: "Study" }, { id: "work", name: "Work" }]));
await wait(500);
press("KeyE");
await wait(300);
seen.next = ws.active();
press("KeyQ");
await wait(300);
seen.previous = ws.active();
press("KeyQ");
await wait(300);
seen.wrapped = ws.active(); // from the first back round to the last

// Shift takes the tab along.
ws.switchTo("home");
await wait(300);
const tab = gBrowser.addTrustedTab("about:blank");
gBrowser.selectedTab = tab;
await wait(300);
press("KeyE", { shiftKey: true });
await wait(400);
seen.moved = { tabIn: ws.workspaceOf(tab), active: ws.active(), selected: gBrowser.selectedTab === tab, shown: !tab.hidden };

// Right-click the tab: "Move to Workspace" shows those keys by the workspaces they move it to.
const menu = document.getElementById("tabContextMenu");
const shown = new Promise(resolve => menu.addEventListener("popupshown", resolve, { once: true }));
TabContextMenu.contextTab = tab;
menu.openPopupAtScreen(100, 100, true);
await shown;
const moveItems = [...menu.querySelector(":scope > menu > menupopup").children].map(i => `${i.getAttribute("label")} ${i.getAttribute("acceltext") ?? ""}`.trim());
menu.hidePopup();
seen.menu = moveItems;

// Ctrl+Alt+N asks for the new workspace's name (here, a stand-in that only says it was asked).
const create = ws.create;
let asked = 0;
ws.create = () => asked++;
press("KeyN");
await wait(200);
ws.create = create;
seen.newAsked = asked;

gBrowser.removeTab(tab);
Services.prefs.clearUserPref("aether.workspaces");
await wait(300);
return {
  ok: seen.single && seen.next === "study" && seen.previous === "home" && seen.wrapped === "work" &&
    seen.moved.tabIn === "study" && seen.moved.active === "study" && seen.moved.selected && seen.moved.shown && seen.newAsked === 1 &&
    seen.menu.join("|") === "Main Ctrl+Shift+Alt+Q|Work Ctrl+Shift+Alt+E",
  ...seen,
};
