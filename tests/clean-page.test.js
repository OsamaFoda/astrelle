// timeout: 90
// Clear distractions (the address bar's sparkles, Ctrl+Alt+D): one click and everything floating
// over the page or stuck to it goes, as dust (a few layers drifting off), and scrolling a pop-up
// locked is unlocked; the page's own text stays. Again, and it all comes back. A web app laid out
// fixed (its whole window) is left alone. No real website: a server on this computer.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (test, ms = 10000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await test()) return true;
  return false;
};
const PAGES = {
  "/": '<!doctype html><meta charset=utf-8><title>busy</title><style>html{overflow:hidden}body{margin:0}</style>'
    + '<header id="head" style="position:sticky;top:0;height:50px;background:#36c">Site</header>'
    + '<p id="text" style="height:2000px">The article.</p>'
    + '<div id="cookies" style="position:fixed;bottom:0;left:0;right:0;height:80px;background:#fc3">We use cookies</div>'
    + '<div id="backdrop" style="position:fixed;inset:0;background:rgba(0,0,0,.5)"></div>'
    + '<div id="chat" style="position:fixed;right:10px;bottom:100px;width:60px;height:60px;background:#3c6">Chat</div>'
    + '<div id="shadow-host"></div><script>const r = document.getElementById("shadow-host").attachShadow({ mode: "closed" });'
    + 'r.innerHTML = `<div id="sp-consent" style="position:fixed;top:120px;left:20px;width:300px;height:90px;background:#c36">Accept all cookies?</div>`;'
    + 'setTimeout(() => document.body.insertAdjacentHTML("beforeend", `<div id="late" class="newsletter-popup" style="position:fixed;top:200px;left:200px;width:300px;height:200px;background:#93c">Subscribe!</div>`), 2500);</script>',
  "/app": '<!doctype html><meta charset=utf-8><title>app</title><body style="margin:0">'
    + '<div id="app" style="position:fixed;inset:0;background:#eee">The whole app, all of its text is here, a lot of it.</div>',
  "/deco": '<!doctype html><meta charset=utf-8><title>deco</title><body style="margin:0"><p style="height:2000px">An ordinary page.'
    + '<div id="glow" style="position:fixed;inset:0;pointer-events:none;background:radial-gradient(transparent,rgba(0,0,0,.02))"></div>',
};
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
        let request = "";
        try {
          const reader = Cc["@mozilla.org/scriptableinputstream;1"].createInstance(Ci.nsIScriptableInputStream);
          reader.init(input);
          request = reader.read(input.available());
        } catch {}
        const page = PAGES[/^GET (\S+)/.exec(request)?.[1]] ?? PAGES["/"];
        const reply = `HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: ${page.length}\r\nConnection: close\r\n\r\n${page}`;
        try { output.write(reply, reply.length); } catch {}
        output.close();
        input.close();
      },
    }, 0, 0, Services.tm.mainThread);
  },
  onStopListening() {},
});
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-clean.test");
const base = `http://astrelle-clean.test:${server.port}`;
const { ask, cleanPage } = ChromeUtils.importESModule("chrome://aether/content/scripts/hide-items.mjs");
const count = async selectors => (await Promise.race([ask(gBrowser.selectedBrowser, "count", { selectors }, "counted"), wait(3000).then(() => ({ n: "timeout" }))])).n;
async function open(path) {
  gBrowser.selectedTab = gBrowser.addTrustedTab(base + path);
  await until(() => gBrowser.selectedBrowser.currentURI.spec === base + path && !gBrowser.selectedBrowser.webProgress.isLoadingDocument);
  await wait(500);
}
const DISTRACTIONS = ["#cookies", "#backdrop", "#chat", "#sp-consent"];
const out = {};
await open("/");
out.button = !document.getElementById("aether-clean-button").hidden;
out.before = await count(DISTRACTIONS);
out.on = await cleanPage(window);
await wait(150);
out.dust = await count(['div[style*="2147483647"]']);
await wait(500);
out.after = await count(DISTRACTIONS);
out.textStays = await count(["#text"]);
out.menuStays = await count(["#head"]);
out.lit = document.getElementById("aether-clean-button").hasAttribute("cleaned");
await wait(2600);
out.lateGone = (await count(["#late"])) === 0;
await wait(3000);
out.dustGone = await count(['div[style*="2147483647"]']);
out.off = await cleanPage(window);
await wait(150);
out.backDust = await count(['div[style*="2147483647"]']);
await wait(1500);
out.back = await count(DISTRACTIONS);
await open("/app");
await cleanPage(window);
await wait(300);
out.appStays = await count(["#app"]);
await open("/deco");
await cleanPage(window);
await wait(150);
out.decoNoDust = (await count(['div[style*="2147483647"]'])) === 0;
out.decoStays = await count(["#glow"]);
server.close();
return {
  ok: out.button && out.before === 4 && out.on === true && out.dust >= 1 && out.after === 0 && out.textStays === 1 && out.menuStays === 1 && out.lateGone && out.lit
    && out.dustGone === 0 && out.off === false && out.backDust >= 1 && out.back === 4 && out.appStays === 1 && out.decoNoDust && out.decoStays === 1,
  ...out,
};
