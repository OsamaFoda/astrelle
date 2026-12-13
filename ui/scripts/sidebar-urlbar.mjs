// Puts the address bar and navigation buttons in the top slot of the sidebar while tabs are
// vertical and the sidebar is expanded, like Zen and Arc. With top tabs, or with the sidebar
// collapsed to icons (too narrow to read an address), they stay in the top toolbar.
// The moving itself is CSS (styles/aether.css, :root[aether-urlbar-in-sidebar]), so Firefox's
// toolbar and address bar code never sees its elements move. This script only decides when,
// and tells the CSS how wide the sidebar is and how tall the toolbar is: in the sidebar, as tall
// as its top rows (the sidebar's tabs start under them), and its bottom row of tools (they end
// above it).

import { UBLOCK_WIDGET } from "./veil.mjs";

const VERTICAL_TABS = "sidebar.verticalTabs";

// All of it as soon as the window has loaded, before it's first drawn (boot.sys.mjs): the address
// bar is in the sidebar from the window's first picture, not moved there a moment later.
export function early(win) {
  const doc = win.document;
  const root = doc.documentElement;
  const container = doc.getElementById("sidebar-container");
  const toolbox = doc.getElementById("navigator-toolbox");
  if (!container || !toolbox) return;

  const update = () => {
    const inSidebar =
      Services.prefs.getBoolPref(VERTICAL_TABS, false) &&
      container.hasAttribute("sidebar-launcher-expanded") &&
      !container.hidden;
    root.toggleAttribute("aether-urlbar-in-sidebar", inSidebar);
    win.requestAnimationFrame(measure);
  };

  // In the sidebar: its top rows (the buttons and the address bar), which the tabs start under;
  // its tools (laid out under the address bar), moved down by --aether-tools-drop to end at the
  // sidebar's foot, which the sidebar ends above; and workspaces (laid out under the tools),
  // moved down by --aether-ws-drop to end just above the line over the sidebar's own tools, which
  // the tabs end above (--aether-ws-height). The clip takes in those three bands.
  const TOOLS = "#unified-extensions-button, #nav-bar-customization-target > [id$='-browser-action'], " +
    "#aether-split-view, #aether-compact-mode, #reset-pbm-toolbar-button, #PanelUI-button";
  const GAP = 4;
  // Where a set of the toolbar's parts is laid out, less how far it's moved now: [top, bottom].
  const laidOut = (selector, moved) => {
    const rects = [...doc.querySelectorAll(selector)].filter(el => el.checkVisibility()).map(el => el.getBoundingClientRect());
    return rects.length ? [Math.min(...rects.map(r => r.top)) - moved, Math.max(...rects.map(r => r.bottom)) - moved] : null;
  };
  // Where each is set: where the toolbar's own parts are (which change as the window is resized)
  // on the toolbar, which alone uses them, so resizing has only its styles worked out again on
  // each frame, not the whole window's; the rest, which the sidebar uses too, on the window.
  const ON_TOOLBOX = new Set(["--aether-tools-drop", "--aether-ws-drop", "--aether-ws-top", "--aether-ws-bottom",
    "--aether-tools-left", "--aether-tools-top", "--aether-tools-width", "--aether-tools-height"]);
  const holder = name => (ON_TOOLBOX.has(name) ? toolbox : root);
  const px = name => parseFloat(holder(name).style.getPropertyValue(name)) || 0;
  // The tools at the foot stay one row of 32-pixel columns (styles/aether.css): add-on buttons past
  // its end, the last ones first, wait in the add-ons menu (the puzzle piece), which lists them all.
  // Never Veil's (uBlock Origin's): Astrelle's own blocking keeps its place in sight.
  const COLUMN = 32;
  const fitTools = () => {
    const actions = [...doc.querySelectorAll("#nav-bar-customization-target > [id$='-browser-action']")];
    for (const action of actions) action.removeAttribute("aether-overflow");
    const sidebar = doc.getElementById("sidebar-container")?.getBoundingClientRect();
    if (!root.hasAttribute("aether-urlbar-in-sidebar") || !sidebar?.width) return;
    const shown = [...doc.querySelectorAll(TOOLS)].filter(el => el.checkVisibility());
    if (!shown.length) return;
    // From the first column to the sidebar's edge, less the same margin as at the start.
    const start = Math.min(...shown.map(el => el.getBoundingClientRect().left));
    let extra = shown.length - Math.floor((sidebar.right - (start - sidebar.left) - start) / COLUMN);
    for (const action of actions.reverse()) {
      if (extra <= 0) break;
      if (!action.checkVisibility() || action.id === UBLOCK_WIDGET) continue;
      action.setAttribute("aether-overflow", "");
      extra--;
    }
  };
  const measure = () => {
    const box = toolbox.getBoundingClientRect();
    fitTools();
    const vars = { "--aether-toolbox-height": box.height, "--aether-toolbox-bottom": 0, "--aether-tools-drop": 0,
      "--aether-ws-drop": 0, "--aether-ws-height": 0, "--aether-ws-top": 0, "--aether-ws-bottom": 0,
      "--aether-tools-left": 0, "--aether-tools-top": 0, "--aether-tools-width": 0, "--aether-tools-height": 0 };
    if (root.hasAttribute("aether-urlbar-in-sidebar") && box.height) {
      vars["--aether-toolbox-height"] = doc.getElementById("urlbar-container").getBoundingClientRect().bottom - box.top + GAP;
      const tools = laidOut(TOOLS, px("--aether-tools-drop"));
      // Inside the tile at the sidebar's foot (styles/sidebar-tools.css), 8 pixels from the window's
      // edge, and as far again from the tile's.
      let floor = box.bottom - 8 - GAP; // where the next band up has to end
      if (tools) {
        vars["--aether-tools-drop"] = Math.max(0, floor - tools[1]);
        vars["--aether-toolbox-bottom"] = box.bottom - (tools[0] + vars["--aether-tools-drop"]) + GAP;
      }
      const ws = laidOut("#aether-workspaces", px("--aether-ws-drop"));
      if (ws) {
        // Above that tile, as far from it as it is from the window's edge (or, without it, above the
        // toolbar's tools).
        const tile = doc.querySelector("sidebar-main")?.shadowRoot?.querySelector(".buttons-wrapper");
        const tileTop = tile?.checkVisibility() ? tile.getBoundingClientRect().top : box.bottom - vars["--aether-toolbox-bottom"];
        floor = tileTop - 2 * GAP;
        vars["--aether-ws-drop"] = Math.max(0, floor - ws[1]);
        const top = ws[0] + vars["--aether-ws-drop"];
        vars["--aether-ws-height"] = ws[1] - ws[0] + 2 * GAP;
        vars["--aether-ws-top"] = top - GAP - box.top;
        vars["--aether-ws-bottom"] = floor + GAP - box.top;
      }
    } else if (box.height) {
      // Tabs on top: the toolbar's tools have a tile behind them too (styles/aether.css), as high as
      // the address bar and their buttons, a little wider.
      const icons = [...doc.querySelectorAll(TOOLS)].filter(el => el.checkVisibility())
        .map(el => (el.querySelector(".toolbarbutton-badge-stack, .toolbarbutton-icon") ?? el).getBoundingClientRect());
      if (icons.length) {
        const bar = doc.getElementById("nav-bar").getBoundingClientRect();
        const left = Math.min(...icons.map(r => r.left)) - 2, right = Math.max(...icons.map(r => r.right)) + 2;
        const top = Math.min(...icons.map(r => r.top)), bottom = Math.max(...icons.map(r => r.bottom));
        Object.assign(vars, { "--aether-tools-left": left - bar.left, "--aether-tools-top": top - bar.top,
          "--aether-tools-width": right - left, "--aether-tools-height": bottom - top });
      }
    }
    // (Only what's changed: set again, even to the same, it would be worked out again.)
    for (const [name, value] of Object.entries(vars)) {
      if (holder(name).style.getPropertyValue(name) !== `${value}px`) holder(name).style.setProperty(name, `${value}px`);
    }
    // The first time, as the window opens, the tab list makes room for the workspaces' row at once,
    // not with its usual glide (styles/aether.css), which would have the sidebar laid out again on
    // every frame of the window's first half second.
    if (!measured) {
      measured = true;
      for (const glide of doc.getElementById("vertical-tabs")?.getAnimations() ?? []) {
        if (glide.transitionProperty === "padding-bottom") glide.finish();
      }
    }
  };
  let measured = false;

  const sizes = new win.ResizeObserver(() => {
    // Not in full screen, where it collapses. In compact mode too: a window that opens in it (any
    // new one, every one after a restart) has Firefox's width for it, carried over from the
    // others, and the page has to slide aside by that.
    const width = container.getBoundingClientRect().width;
    const inPlace = !root.hasAttribute("inFullscreen") && !root.hasAttribute("inDOMFullscreen");
    if (inPlace && width >= 120) root.style.setProperty("--aether-sidebar-width", `${width}px`);
    measure();
  });
  sizes.observe(container);
  sizes.observe(toolbox);
  for (const id of ["urlbar-container", "aether-workspaces", "nav-bar", "toolbar-menubar"]) {
    const el = doc.getElementById(id);
    if (el) sizes.observe(el);
  }

  new win.MutationObserver(update).observe(container, {
    attributes: true,
    attributeFilter: ["sidebar-launcher-expanded", "hidden"],
  });
  Services.prefs.addObserver(VERTICAL_TABS, update);
  win.addEventListener("unload", () => Services.prefs.removeObserver(VERTICAL_TABS, update), { once: true });
  update();
}
