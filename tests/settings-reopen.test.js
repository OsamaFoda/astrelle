// Opening Astrelle Settings again (the right-click item, the ≡ menu) goes back to the Settings tab
// already open: Firefox's Settings, at Astrelle's section, even after one of its jump links took you
// down the page. The sidebar's gear opens Firefox's own Settings, the same tab, however often it's
// pressed: one Settings tab in all.
const wait = ms => new Promise(r => setTimeout(r, ms));
const settingsTabs = () => gBrowser.tabs.filter(t => /^about:(preferences|astrelle)/.test(t.linkedBrowser.currentURI.spec)).length;
const fire = item => item.dispatchEvent(new CustomEvent("command", { bubbles: true }));
const item = [...document.getElementById("toolbar-context-menu").children].find(i => i.label === "Astrelle Settings…");
fire(item);
await wait(3000);
const page = gBrowser.selectedBrowser.contentDocument;
const inner = page.getElementById("aether-settings").contentDocument;
const scroller = page.querySelector(".main-content");
inner.querySelector('nav.jump a[href="#look"]').click();
await wait(1200);
const jumped = scroller.scrollTop > 200; // Firefox's page scrolled down to the Look card
const counts = {};
gBrowser.selectedTab = gBrowser.tabs[0];
fire(item);
await wait(1500);
counts.menuItem = settingsTabs();
gBrowser.selectedTab = gBrowser.tabs[0];
await SidebarController.show("viewCustomizeSidebar");
await wait(1500);
gBrowser.selectedTab = gBrowser.tabs[0];
await SidebarController.show("viewCustomizeSidebar");
await wait(1500);
counts.gear = settingsTabs();
await PanelUI.show();
await wait(800);
gBrowser.selectedTab = gBrowser.tabs[0];
fire(document.getElementById("appMenu-aether-settings"));
await wait(1500);
counts.appMenu = settingsTabs();
const shown = !gBrowser.selectedBrowser.contentDocument.getElementById("aether-settings")?.hidden;
return { ok: jumped && shown && Object.values(counts).every(n => n === 1), jumped, shown, counts };
