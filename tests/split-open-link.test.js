// timeout: 60
// In a split view of fewer than four, a link's "Open Link in Split View" (the page's right-click
// menu) opens it as one more pane. No real website: a page in the profile folder.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const dir = PathUtils.join(PathUtils.profileDir, "split-link-test");
await IOUtils.makeDirectory(dir, { ignoreExisting: true });
await IOUtils.writeUTF8(PathUtils.join(dir, "target.html"), "<!doctype html><title>target</title>Target");
await IOUtils.writeUTF8(PathUtils.join(dir, "links.html"), '<!doctype html><title>links</title><body style="margin:0">'
  + '<a id="l" href="target.html" style="display:block;width:100%;height:400px;background:#ddd">A link</a>');
const page = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "links.html")));
const other = gBrowser.addTrustedTab("about:mozilla");
await wait(1500);
const sv = gBrowser.addTabSplitView([page, other]);
gBrowser.selectedTab = page;
await wait(1200);
const menu = document.getElementById("contentAreaContextMenu");
const shown = new Promise(r => menu.addEventListener("popupshown", r, { once: true }));
const box = page.linkedBrowser.getBoundingClientRect();
synthesizeMouseEvent("contextmenu", box.left + 60, box.top + 60, { button: 2 }, {});
await Promise.race([shown, wait(3000)]);
const item = document.getElementById("context-openlinkinsplitview");
const out = { menu: menu.state === "open", offered: !!item && !item.hidden };
if (out.offered) {
  menu.activateItem(item);
  await wait(1500);
}
menu.hidePopup?.();
const isTarget = t => t.linkedBrowser.currentURI.spec.endsWith("target.html");
out.third = sv.tabs.length === 3 && sv.tabs.some(isTarget) && isTarget(gBrowser.selectedTab);
return { ok: Object.values(out).every(Boolean), ...out };
