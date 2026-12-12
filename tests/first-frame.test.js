// timeout: 60
// A window is Astrelle's from its first picture: the address bar in the sidebar, the colour
// theme, "+ New Tab" at the top, the Split View, Compact Mode and workspace buttons, the
// sidebar's tools on their tile. They were set by scripts that ran only after it was first drawn,
// so every start and new window first showed plain Firefox's layout, then jumped. In compact mode
// it's first drawn without its sidebar and toolbar, not with them and then seen sending them away.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);

// What a new window looks like when it's first drawn.
const firstPicture = () => new Promise(resolve => {
  const opened = subject => {
    subject.addEventListener("DOMContentLoaded", () => {
      if (subject.location.href !== "chrome://browser/content/browser.xhtml") return;
      Services.obs.removeObserver(opened, "domwindowopened");
      subject.addEventListener("MozAfterPaint", () => {
        const doc = subject.document, root = doc.documentElement;
        const main = doc.querySelector("sidebar-main");
        const tile = main?.shadowRoot?.querySelector(".buttons-wrapper");
        const sidebar = subject.windowUtils.getBoundsWithoutFlushing(doc.getElementById("sidebar-container"));
        const toolbar = subject.windowUtils.getBoundsWithoutFlushing(doc.getElementById("nav-bar"));
        resolve({
          win: subject,
          urlbarInSidebar: root.hasAttribute("aether-urlbar-in-sidebar"),
          palette: root.getAttribute("aether-palette"),
          newTabsTop: root.hasAttribute("aether-newtabs-top"),
          compact: root.hasAttribute("aether-compact"),
          leaving: root.hasAttribute("aether-leaving"),
          sidebarLeft: sidebar.left,
          toolbarRight: toolbar.right,
          buttons: ["aether-split-view", "aether-compact-mode"].every(id => doc.getElementById(id)),
          workspaces: doc.getElementById("aether-workspaces")?.childElementCount ?? 0,
          tile: !!tile && subject.getComputedStyle(tile).backgroundColor !== "rgba(0, 0, 0, 0)",
        });
      }, { once: true });
    }, { once: true });
  };
  Services.obs.addObserver(opened, "domwindowopened");
  OpenBrowserWindow();
});

const shut = async win => {
  win.close();
  await wait(500);
};

Services.prefs.setStringPref("aether.palette", "ocean");
const plain = await firstPicture();
await shut(plain.win);
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(300);
const compact = await firstPicture();
await shut(compact.win);
Services.prefs.clearUserPref("aether.compactMode");
Services.prefs.clearUserPref("aether.palette");
await wait(300);

const checks = {
  urlbarInSidebar: plain.urlbarInSidebar,
  palette: plain.palette === "ocean",
  newTabsTop: plain.newTabsTop,
  buttons: plain.buttons,
  workspaces: plain.workspaces > 0,
  tile: plain.tile,
  notCompact: !plain.compact && plain.sidebarLeft >= 0 && plain.toolbarRight > 0,
  // (Its toolbar too, which slid away from where Firefox had first put it.)
  compact: compact.compact && !compact.leaving && compact.sidebarLeft < 0 && compact.toolbarRight <= 0,
};
delete plain.win;
delete compact.win;
return { ok: Object.values(checks).every(Boolean), checks, plain, compact };
