// timeout: 90
// Five things after Safari's: right-click a banner and "Hide this" hides its whole box, on this
// site next time too, until "Show what you hid on this site"; the new-tab button's right-click
// lists recently closed tabs and brings one back; "Back to search results" finds the latest
// results page in the tab's history; a playing video follows you when you switch tabs; and the
// address bar answers sums (Firefox's calculator, on). No real website: a server on this computer.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (test, ms = 10000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await test()) return true;
  return false;
};
const page = '<!doctype html><meta charset=utf-8><title>hide</title><body style="margin:0">'
  + '<div id="banner" style="position:fixed;top:0;left:0;width:300px;height:60px;background:red"><span>Sign up!</span></div>'
  + '<p style="margin-top:200px">Text';
const server = Cc["@mozilla.org/network/server-socket;1"].createInstance(Ci.nsIServerSocket);
server.init(-1, true, -1);
server.asyncListen({
  QueryInterface: ChromeUtils.generateQI(["nsIServerSocketListener"]),
  onSocketAccepted(socket, transport) {
    const input = transport.openInputStream(0, 0, 0).QueryInterface(Ci.nsIAsyncInputStream);
    const output = transport.openOutputStream(Ci.nsITransport.OPEN_BLOCKING, 0, 0);
    input.asyncWait({
      QueryInterface: ChromeUtils.generateQI(["nsIInputStreamCallback"]),
      onInputStreamReady() {
        const body = new TextEncoder().encode(page);
        const reply = `HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n` + String.fromCharCode(...body);
        try { output.write(reply, reply.length); } catch {}
        output.close();
        input.close();
      },
    }, 0, 0, Services.tm.mainThread);
  },
  onStopListening() {},
});
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-hide.test");
const url = `http://astrelle-hide.test:${server.port}/`;
const out = {};

// Hide this.
gBrowser.selectedTab = gBrowser.addTrustedTab(url);
out.loaded = await until(() => gBrowser.selectedBrowser.currentURI.spec === url && !gBrowser.selectedBrowser.webProgress.isLoadingDocument);
await wait(500);
const { ask } = ChromeUtils.importESModule("chrome://aether/content/scripts/hide-items.mjs");
const limit = p => Promise.race([p, wait(3000).then(() => ({ n: "timeout" }))]);
const visible = async () => (await limit(ask(gBrowser.selectedBrowser, "count", { selectors: ["#banner"] }, "counted"))).n;
const menu = document.getElementById("contentAreaContextMenu");
async function rightClick(x, y, item) {
  const r = gBrowser.selectedBrowser.getBoundingClientRect();
  const shown = new Promise(resolve => menu.addEventListener("popupshown", resolve, { once: true }));
  synthesizeMouseEvent("contextmenu", r.left + x, r.top + y, { button: 2 }, {});
  await Promise.race([shown, wait(3000)]);
  const target = document.getElementById(item);
  const offered = menu.state === "open" && !target.hidden;
  if (offered) target.doCommand();
  menu.hidePopup();
  await wait(600);
  return offered;
}
out.bannerAtStart = await visible();
out.hideOffered = await rightClick(40, 30, "aether-hide-item");
out.hideDust = (await limit(ask(gBrowser.selectedBrowser, "count", { selectors: ['div[style*="2147483647"]'] }, "counted"))).n;
out.hiddenNow = (await visible()) === 0;
gBrowser.reload();
await wait(2000);
out.hiddenAfterReload = (await visible()) === 0;
const saved = await IOUtils.readJSON(PathUtils.join(PathUtils.profileDir, "astrelle-hidden.json")).catch(() => ({}));
out.saved = saved["astrelle-hide.test"];
out.showOffered = await rightClick(100, 300, "aether-show-hidden");
out.backAfterShow = (await visible()) === 1;

// Recently closed tabs, from the new-tab button.
const closed = gBrowser.addTrustedTab("data:text/html,<title>astrelle-closed</title>");
await wait(800);
gBrowser.removeTab(closed);
await wait(500);
const button = document.getElementById("vertical-tabs-newtab-button") ?? document.getElementById("tabs-newtab-button");
const list = document.getElementById("aether-closed-tabs-menu");
const listShown = new Promise(resolve => list.addEventListener("popupshown", resolve, { once: true }));
button.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, screenX: 100, screenY: 100 }));
await Promise.race([listShown, wait(3000)]);
const first = [...list.children].find(item => /astrelle-closed/.test(item.getAttribute("label") ?? ""));
out.listed = !!first;
const before = gBrowser.tabs.length;
first?.doCommand();
list.hidePopup();
await wait(1000);
out.reopened = gBrowser.tabs.length === before + 1;

// Back to search results.
const { searchResultsIndex, COMMANDS } = ChromeUtils.importESModule("chrome://aether/content/scripts/commands.mjs");
const isSearch = u => u.startsWith("search:");
out.findsResults = searchResultsIndex(["search:a", "page1", "page2"], 2, isSearch) === 0
  && searchResultsIndex(["search:a", "page1", "search:b", "page2"], 3, isSearch) === 2
  && searchResultsIndex(["page1", "page2"], 1, isSearch) === -1;
out.command = COMMANDS.some(c => c.id === "search-results" && c.keys?.[0]?.key === "L");

// Videos follow you; the address bar does sums.
out.videoFollows = Services.prefs.getBoolPref("media.videocontrols.picture-in-picture.enable-when-switching-tabs.enabled");
out.calculator = Services.prefs.getBoolPref("browser.urlbar.suggest.calculator");
server.close();
return {
  ok: out.hideDust >= 1 && out.bannerAtStart === 1 && out.hideOffered && out.hiddenNow && out.hiddenAfterReload && out.saved?.length === 1
    && out.showOffered && out.backAfterShow && out.listed && out.reopened && out.findsResults && out.command && out.videoFollows && out.calculator,
  ...out,
};
