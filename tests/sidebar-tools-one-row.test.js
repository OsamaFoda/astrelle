// timeout: 60
// The sidebar's foot: the toolbar's tools (the add-ons menu, Split View, Compact Mode, add-on
// buttons, the menu) are one row on the same 32-pixel columns as the sidebar's own tools above
// them; add-on buttons that don't fit wait in the add-ons menu (the puzzle piece), the last first.
const wait = ms => new Promise(r => setTimeout(r, ms));
const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const add = async name => {
  const dir = PathUtils.join(PathUtils.profileDir, "tools-" + name);
  await IOUtils.makeDirectory(dir, { ignoreExisting: true });
  await IOUtils.writeUTF8(PathUtils.join(dir, "icon.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="teal"/></svg>');
  await IOUtils.writeUTF8(PathUtils.join(dir, "manifest.json"), JSON.stringify({ manifest_version: 2, name, version: "1.0",
    browser_specific_settings: { gecko: { id: `${name}@tools.example` } }, browser_action: { default_icon: "icon.svg", default_area: "navbar" } }));
  const addon = await AddonManager.installTemporaryAddon(await IOUtils.getFile(dir));
  // Pinned to the toolbar from the add-ons menu, where a new add-on's button goes.
  await new Promise(r => setTimeout(r, 300));
  CustomizableUI.addWidgetToArea(`${name}_tools_example-browser-action`, CustomizableUI.AREA_NAVBAR);
  return addon;
};
const TOOLS = "#unified-extensions-button, #nav-bar-customization-target > [id$='-browser-action'], #aether-split-view, #aether-compact-mode, #PanelUI-button";
const look = () => {
  const bar = [...document.querySelectorAll(TOOLS)].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect());
  const own = [...document.querySelector("sidebar-main").shadowRoot.querySelector(".tools-and-extensions").children]
    .filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect());
  return {
    shown: bar.length,
    oneRow: new Set(bar.map(r => Math.round(r.top))).size === 1,
    columns: own.every((r, i) => !bar[i] || Math.abs((r.left + r.right) / 2 - (bar[i].left + bar[i].right) / 2) <= 1), // (centre to centre)
    inside: Math.max(...bar.map(r => r.right)) <= document.getElementById("sidebar-container").getBoundingClientRect().right,
    waiting: document.querySelectorAll("[aether-overflow]").length,
  };
};
for (const name of ["one", "two", "three"]) await add(name);
await wait(1500);
const three = look();
await add("four");
await wait(1500);
const four = look();
const ok = three.oneRow && three.columns && three.inside && three.waiting === 0
  && four.oneRow && four.columns && four.inside && four.waiting === 1 && four.shown === three.shown;
return { ok, three, four };
