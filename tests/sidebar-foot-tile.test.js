// The sidebar's foot is one tile, like a pinned tab's (the same tint and corners), with the
// sidebar's own tools and the toolbar's inside it, and the workspaces above it, each by its name.
// With tabs on top, the toolbar's tools have the same tile behind them.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "w1", name: "Work" }, { id: "w2", name: "Entertainment" }]));
const tab = gBrowser.addTab("about:robots", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
await wait(300);
gBrowser.pinTab(tab);
await wait(1000);

const TOOLS = "#unified-extensions-button, #aether-split-view, #aether-compact-mode, #PanelUI-button";
const shown = selector => [...document.querySelectorAll(selector)].filter(e => e.checkVisibility());
const inside = (r, box) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
// A pinned tab's tile in the sidebar (not the open tab's); the toolbar's tile has its look too.
const { backgroundColor, borderTopLeftRadius } = getComputedStyle(tab.querySelector(".tab-background"));
const sameLook = style => style.backgroundColor === backgroundColor && style.borderTopLeftRadius === borderTopLeftRadius;

const own = document.querySelector("sidebar-main").shadowRoot;
const tile = own.querySelector(".buttons-wrapper"), box = tile.getBoundingClientRect();
const tools = [...shown(TOOLS), ...[...own.querySelector(".tools-and-extensions").children].filter(e => e.checkVisibility())];
const workspaces = document.getElementById("aether-workspaces");
const sidebar = {
  looksPinned: sameLook(getComputedStyle(tile)),
  toolsInside: tools.length > 4 && tools.every(e => inside(e.getBoundingClientRect(), box)),
  workspacesAbove: workspaces.getBoundingClientRect().bottom <= box.top,
  byName: [...workspaces.children].find(e => e.textContent === "Entertainment")?.getBoundingClientRect().width > 60,
};

Services.prefs.setBoolPref("sidebar.verticalTabs", false);
await wait(1500);
const bar = document.getElementById("nav-bar"), at = bar.getBoundingClientRect(), behind = getComputedStyle(bar, "::before");
const left = at.left + parseFloat(behind.left), top = at.top + parseFloat(behind.top);
const capsule = { left, top, right: left + parseFloat(behind.width), bottom: top + parseFloat(behind.height) };
const icons = shown(TOOLS).map(e => (e.querySelector(".toolbarbutton-badge-stack, .toolbarbutton-icon") ?? e).getBoundingClientRect());
const onTop = {
  looksPinned: sameLook(behind),
  toolsInside: icons.length === 4 && icons.every(r => inside(r, capsule)),
  snug: capsule.right - capsule.left <= icons.reduce((sum, r) => sum + r.width, 0) + 4 * icons.length + 4,
};
Services.prefs.clearUserPref("sidebar.verticalTabs");
return { ok: Object.values(sidebar).every(Boolean) && Object.values(onTop).every(Boolean), sidebar, onTop, capsule };
