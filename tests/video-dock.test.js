// timeout: 90
// A video playing when you switch away from its tab keeps playing in the sidebar (Firefox's
// player, hosted above the sidebar's tools, as wide as it), not in a window of its own; going back
// to its tab puts it back. No real website, no media file: a server on this computer, and a video
// drawn by the page itself.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (test, ms = 10000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await test()) return true;
  return false;
};
const page = '<!doctype html><meta charset=utf-8><title>video</title><body style="margin:0">'
  + '<video id="v" width="640" height="360" muted></video><canvas id="c" width="640" height="360" hidden></canvas><script>'
  + 'const c = document.getElementById("c"), g = c.getContext("2d"); let n = 0;'
  + 'setInterval(() => { g.fillStyle = `hsl(${n++ % 360} 60% 50%)`; g.fillRect(0, 0, 640, 360); }, 50);'
  + 'const v = document.getElementById("v"); v.srcObject = c.captureStream(20); v.play();</script>';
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
        const reply = `HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: ${page.length}\r\nConnection: close\r\n\r\n${page}`;
        try { output.write(reply, reply.length); } catch {}
        output.close();
        input.close();
      },
    }, 0, 0, Services.tm.mainThread);
  },
  onStopListening() {},
});
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-video.test");
Services.prefs.setIntPref("media.autoplay.default", 0);
Services.prefs.setIntPref("media.videocontrols.picture-in-picture.video-toggle.min-video-secs", 0);
// (Firefox pops out only videos with sound; this one is drawn, and silent.)
Services.prefs.setBoolPref("media.videocontrols.picture-in-picture.video-toggle.always-show", true);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const out = {};
const videoTab = gBrowser.addTrustedTab(`http://astrelle-video.test:${server.port}/`);
gBrowser.selectedTab = videoTab;
await wait(3000);
const dock = document.getElementById("aether-video-dock");
gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
out.docked = await until(() => !dock.hidden && dock.querySelector("browser")?.contentDocument?.getElementById("browser"), 8000);
// Its media card leaves it to the dock (scripts/media-controls.mjs asks which browser it's playing).
out.knowsWhose = window.aetherVideoDock.browser === videoTab.linkedBrowser
  && ![...document.querySelectorAll("sidebar-main > .aether-media")].some(card => !card.hidden && card.getAttribute("aria-label")?.includes("video"));
const playerDoc = dock.querySelector("browser").contentDocument;
// (Added as the player's page loads: a moment after it's there.)
out.trackButtons = await until(() => !!playerDoc.getElementById("aether-previous") && !!playerDoc.getElementById("aether-next"), 3000);
// The tabs make room for it: they end above it, not under it.
out.roomKept = parseFloat(document.documentElement.style.getPropertyValue("--aether-dock-room")) > 40;
const box = dock.getBoundingClientRect(), sidebar = document.querySelector("sidebar-main").getBoundingClientRect();
out.inSidebar = dock.hasAttribute("in-sidebar") && box.left >= sidebar.left && box.right <= sidebar.right + 1 && box.height > 40;
out.noWindow = ![...Services.wm.getEnumerator(null)].some(w => w.location.href.includes("pictureinpicture/player"));
gBrowser.selectedTab = videoTab;
out.backInPage = await until(() => dock.hidden, 5000);
// Popped out by hand (the address bar's button): to the sidebar too, and it stays there when
// you come back to its tab, until it's closed.
await wait(1000);
const { PictureInPicture } = ChromeUtils.importESModule("resource://gre/modules/PictureInPicture.sys.mjs");
PictureInPicture.toggleUrlbar({ target: { documentGlobal: window } });
out.byHand = await until(() => !dock.hidden && dock.querySelector("browser")?.contentDocument?.getElementById("browser"), 8000);
// The video changing size reshapes the dock; Astrelle's window is never moved or resized by it.
const size = [window.outerWidth, window.outerHeight, window.screenX];
const player = dock.querySelector("browser").contentWindow;
player.resizeToVideo?.({ left: 0, top: 0, width: 3000, height: 3000 });
player.resizeTo(3000, 3000);
window.aetherVideoDock.fit({ videoWidth: 400, videoHeight: 400 });
await wait(300);
out.windowKept = window.outerWidth === size[0] && window.outerHeight === size[1] && window.screenX === size[2];
out.reshaped = Math.abs(dock.getBoundingClientRect().width - dock.getBoundingClientRect().height) < 2;
gBrowser.selectedTab = gBrowser.tabs[0];
await wait(500);
gBrowser.selectedTab = videoTab;
await wait(800);
out.byHandStays = !dock.hidden;
await PictureInPicture.closePipWindow(dock.querySelector("browser").contentWindow); // (its close button)
out.byHandCloses = dock.hidden;
out.noWindowEver = ![...Services.wm.getEnumerator(null)].some(w => w.location.href.includes("pictureinpicture/player"));
// In a split view: away from it, the video docks; back to it by its other pane (which shows the
// video's pane too), it's back in its page.
const splitVideo = gBrowser.addTrustedTab(`http://astrelle-video.test:${server.port}/`);
const besideIt = gBrowser.addTrustedTab("about:robots");
gBrowser.selectedTab = splitVideo;
await wait(2500);
gBrowser.addTabSplitView([splitVideo, besideIt]);
await wait(500);
gBrowser.selectedTab = gBrowser.tabs[0];
out.splitDocked = await until(() => !dock.hidden && window.aetherVideoDock.browser === splitVideo.linkedBrowser, 8000);
gBrowser.selectedTab = besideIt;
out.splitBack = await until(() => dock.hidden, 5000);
splitVideo.splitview?.unsplitTabs();
await wait(300);
// Compact mode, the sidebar out (pushing the page aside) as the video goes: still in the corner,
// in the window.
Services.prefs.setBoolPref("aether.compactMode", true);
await wait(500);
gBrowser.selectedTab = gBrowser.addTrustedTab(`http://astrelle-video.test:${server.port}/`);
await wait(3000);
const tabbox = document.getElementById("tabbrowser-tabbox");
tabbox.style.setProperty("transition", "none", "important");
tabbox.style.setProperty("transform", "translateX(258px)", "important");
gBrowser.selectedTab = gBrowser.tabs[0];
out.opened = await until(() => !dock.hidden, 8000);
await wait(600);
tabbox.style.removeProperty("transform");
tabbox.style.removeProperty("transition");
const corner = dock.getBoundingClientRect();
out.compactCorner = !dock.hasAttribute("in-sidebar") && corner.right <= window.innerWidth - 8 && corner.width > 100;
Services.prefs.clearUserPref("aether.compactMode");
server.close();
Services.prefs.clearUserPref("media.autoplay.default");
Services.prefs.clearUserPref("media.videocontrols.picture-in-picture.video-toggle.min-video-secs");
Services.prefs.clearUserPref("media.videocontrols.picture-in-picture.video-toggle.always-show");
return { ok: out.docked && out.knowsWhose && out.trackButtons && out.roomKept && out.inSidebar && out.noWindow && out.backInPage && out.byHand && out.windowKept && out.reshaped && out.byHandStays && out.byHandCloses && out.noWindowEver && out.compactCorner && out.splitDocked && out.splitBack, ...out, box: [box.left, box.width, box.height], sidebar: [sidebar.left, sidebar.width] };
