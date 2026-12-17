// timeout: 120
// A pinned split view (scripts/split-view.mjs) of three, its window closed and reopened (as after a
// restart: its pages not loaded till you go to them): it's back pinned, its tile with its three
// icons, and going to it, its pages loading at last, it stays pinned. (Firefox, restoring each of
// its tabs as it loads, unpins it as it was saved, not pinned, as a pinned split view's tabs never
// are; that was taken as asking to unpin the split view, which came out into the tab list.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setBoolPref("browser.sessionstore.restore_on_demand", true);
await wait(1500);
const opened = async win => {
  await new Promise(r => win.addEventListener("load", r, { once: true }));
  await win.delayedStartupPromise;
};
const w = OpenBrowserWindow();
await opened(w);
await wait(1500);
const add = name => w.gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const three = [add("B1"), add("B2"), add("B3")];
const other = add("Other");
w.gBrowser.addTabSplitView(three.slice(0, 2));
await wait(400);
w.aetherSplitView.addToSplit(three[0].splitview, three[2]);
await wait(400);
w.gBrowser.pinTab(three[0]);
await wait(800);
w.gBrowser.selectedTab = other;
await wait(800);
w.close();
await wait(1500);
const w2 = SessionStore.undoCloseWindow(0);
await opened(w2);
await wait(3000);
const state = () => {
  const sv = w2.document.querySelector("tab-split-view-wrapper");
  return {
    pages: sv?.tabs.map(t => t.label).join(",") ?? "",
    pinned: !!sv?.hasAttribute("aether-pinned"),
    tile: [...w2.document.querySelectorAll(".aether-pinned-split")].map(t => t.children.length).join(","),
    inList: !!sv?.checkVisibility(),
    waiting: sv?.tabs.filter(t => t.hasAttribute("pending")).length ?? 0,
  };
};
const back = state();
w2.document.querySelector(".aether-pinned-split")?.click();
await wait(2500);
const after = state();
const on = w2.gBrowser.selectedTab.splitview?.tabs.some(t => t.label === "B1") ?? false;
w2.close();
await wait(500);
const ok = back.pages === "B1,B2,B3" && back.pinned && back.tile === "3" && !back.inList && back.waiting > 0
  && after.pinned && after.tile === "3" && !after.inList && after.waiting === 0 && on;
return { ok, back, after, on };
