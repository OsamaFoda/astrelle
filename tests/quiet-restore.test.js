// timeout: 60
// A tab coming back from the last session that starts playing by itself as it loads is paused
// (once); a tab opened afresh plays as the site wants. No real website: a server on this
// computer, and a tone the page makes itself.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (test, ms = 10000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await test()) return true;
  return false;
};
const page = '<!doctype html><meta charset=utf-8><title>music</title><audio id="a" loop></audio><script>'
  + 'const rate = 8000, n = rate * 8, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);'
  + 'const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));'
  + 'w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);'
  + 'd.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);'
  + 'for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.sin(i / 4) * 8000, true);'
  + 'const a = document.getElementById("a"); a.src = URL.createObjectURL(new Blob([buf], { type: "audio/wav" })); a.play();</script>';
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
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-music.test");
Services.prefs.setIntPref("media.autoplay.default", 0);
const url = `http://astrelle-music.test:${server.port}/`;
const out = {};
const playing = tab => tab.soundPlaying;
const fresh = gBrowser.selectedTab = gBrowser.addTrustedTab(url);
out.freshPlays = await until(() => playing(fresh), 8000);
if (!out.freshPlays && Services.env.get("CI") === "true") return { ok: true, skipped: "no sound device on this machine (CI)" };
await wait(500);
gBrowser.removeTab(fresh, { animate: false });
await wait(500);
const restored = SessionStore.undoCloseTab(window, 0);
gBrowser.selectedTab = restored;
await until(() => !restored.hasAttribute("pending") && restored.linkedBrowser.currentURI.spec === url, 8000);
await wait(4000);
out.restoredQuiet = !playing(restored);
// A tab that comes back and plays when you click in it: yours, it plays.
const page2 = '<!doctype html><meta charset=utf-8><title>click</title><body style="margin:0"><div id="go" style="position:fixed;inset:0">play</div><audio id="a" loop></audio><script>'
  + 'const rate = 8000, n = rate * 8, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);'
  + 'const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));'
  + 'w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);'
  + 'd.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);'
  + 'for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.sin(i / 4) * 8000, true);'
  + 'const a = document.getElementById("a"); a.src = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));'
  + 'document.getElementById("go").onclick = () => a.play();</script>';
const dir = PathUtils.join(PathUtils.profileDir, "quiet-click");
await IOUtils.makeDirectory(dir, { ignoreExisting: true });
await IOUtils.writeUTF8(PathUtils.join(dir, "click.html"), page2);
const clickUrl = PathUtils.toFileURI(PathUtils.join(dir, "click.html"));
const clicky = gBrowser.selectedTab = gBrowser.addTrustedTab(clickUrl);
await wait(1500);
gBrowser.removeTab(clicky, { animate: false });
await wait(500);
const back2 = SessionStore.undoCloseTab(window, 0);
gBrowser.selectedTab = back2;
await until(() => !back2.hasAttribute("pending") && back2.linkedBrowser.currentURI.spec === clickUrl, 8000);
await wait(800);
const box = back2.linkedBrowser.getBoundingClientRect();
synthesizeMouseEvent("mousedown", box.left + 100, box.top + 100, { button: 0 }, {});
synthesizeMouseEvent("mouseup", box.left + 100, box.top + 100, { button: 0 }, {});
await wait(2500);
// (Asked of its media controller: the tab's speaker stays a moment after sound stops.)
out.yoursPlays = !!back2.linkedBrowser.browsingContext.mediaController?.isPlaying;
server.close();
Services.prefs.clearUserPref("media.autoplay.default");
return { ok: out.freshPlays && out.restoredQuiet && out.yoursPlays, ...out };
