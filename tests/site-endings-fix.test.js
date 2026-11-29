// timeout: 90
// A site name typed with an ending that doesn't exist goes to the same name with the ending the
// person has been to before, in the same tab, in place of the error page (Back skips it), with a
// note saying so; the note's button goes to what was typed after all, and that isn't corrected
// again. In a private window too, which reads history but writes none. No real website: a server
// on this computer answers for astrelle-fix.test, and nothing ending in .invalid ever exists.
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (test, ms = 15000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (test()) return true;
  return false;
};
const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");

// A small web server on this computer, which notes the address each request was for.
const requests = [];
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
        const path = /^GET (\S+)/.exec(request)?.[1];
        const host = /^Host: (\S+)/im.exec(request)?.[1];
        if (path) requests.push(`${host}${path}`);
        const page = "<!doctype html><meta charset=utf-8><title>Astrelle test</title><p>Hello";
        const reply = `HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: ${page.length}\r\nConnection: close\r\n\r\n${page}`;
        try {
          output.write(reply, reply.length);
        } catch {}
        output.close();
        input.close();
      },
    }, 0, 0, Services.tm.mainThread);
  },
  onStopListening() {},
});
const port = server.port;
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-fix.test");

// Anything that would leave this computer is stopped, and noted if it carries the test's names.
const leaks = [];
const guard = {
  observe(subject) {
    const channel = subject.QueryInterface(Ci.nsIHttpChannel);
    const host = channel.URI.host;
    if (host === "127.0.0.1" || host === "localhost" || host.endsWith(".test") || host.endsWith(".invalid")) return;
    if (channel.URI.spec.includes("astrelle-fix")) leaks.push(channel.URI.spec);
    channel.cancel(Cr.NS_BINDING_ABORTED);
  },
};
Services.obs.addObserver(guard, "http-on-modify-request");

// Typed into a window's address bar, and Enter on the list's first row, "Visit …".
async function type(win, text) {
  const urlbar = win.gURLBar;
  urlbar.focus();
  urlbar.value = text;
  urlbar.startQuery({ searchString: text });
  await until(() => urlbar.view.isOpen && urlbar.view.getResultAtIndex(0)?.heuristic, 5000);
  urlbar.handleCommand();
}

const entries = browser => {
  const history = browser.browsingContext.sessionHistory;
  return { urls: Array.from({ length: history.count }, (_, i) => history.getEntryAtIndex(i).URI.spec), index: history.index };
};
const noteIn = (win, browser) => win.gBrowser.readNotificationBox(browser)?.getNotificationWithValue("aether-site-ending");
const isError = browser => browser.documentURI?.spec.startsWith("about:neterror?e=dnsNotFound");

const site = path => `http://astrelle-fix.test:${port}${path}`;
const missing = path => `http://astrelle-fix.invalid:${port}${path}`;
await PlacesUtils.history.insert({ url: site("/"), visits: [{ transition: PlacesUtils.history.TRANSITIONS.TYPED }] });

const result = {};
try {
  const tab = gBrowser.addTab(site("/start"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
  gBrowser.selectedTab = tab;
  const browser = tab.linkedBrowser;
  await until(() => browser.currentURI.spec === site("/start") && !browser.webProgress.isLoadingDocument);

  await type(window, missing("/page?x=1"));
  result.corrected = await until(() => browser.currentURI.spec === site("/page?x=1") && !!noteIn(window, browser));
  await wait(500);
  const bar = noteIn(window, browser);
  result.note = bar?.messageText?.textContent ?? bar?.label ?? null;
  result.noteSays = !!result.note && result.note.includes("astrelle-fix.test") && result.note.includes("astrelle-fix.invalid");
  result.served = requests.includes(`astrelle-fix.test:${port}/page?x=1`);
  result.history = entries(browser);
  result.backSkipsError = result.history.urls.length === 2 && result.history.urls[0] === site("/start") &&
    result.history.urls[1] === site("/page?x=1") && result.history.index === 1;

  // The note's button: what was typed, in place of the corrected page, and left as it is.
  const button = bar?.querySelector("[slot='actions']") ?? bar?.shadowRoot?.querySelector("button");
  result.buttonLabel = button?.label ?? button?.textContent ?? null;
  button?.click();
  result.wentToTyped = await until(() => browser.currentURI.spec === missing("/page?x=1") && isError(browser));
  await wait(2500);
  result.typedLeftAlone = browser.currentURI.spec === missing("/page?x=1") && isError(browser) && !noteIn(window, browser);
  const after = entries(browser);
  result.typedReplacesCorrected = after.urls.length === 2 && after.urls[1] === missing("/page?x=1");

  // A private window: corrected the same way, from history it may read, with nothing written.
  const db = await PlacesUtils.promiseDBConnection();
  const count = async () => {
    const rows = await db.execute("SELECT (SELECT count(*) FROM moz_places) AS places, (SELECT count(*) FROM moz_historyvisits) AS visits, (SELECT count(*) FROM moz_origins) AS origins");
    return ["places", "visits", "origins"].map(n => rows[0].getResultByName(n)).join("/");
  };
  const before = await count();
  const priv = OpenBrowserWindow({ private: true });
  await new Promise(resolve => {
    const done = subject => {
      if (subject !== priv) return;
      Services.obs.removeObserver(done, "browser-delayed-startup-finished");
      resolve();
    };
    Services.obs.addObserver(done, "browser-delayed-startup-finished");
  });
  await wait(2000);
  const privBrowser = priv.gBrowser.selectedBrowser;
  await type(priv, missing("/private"));
  result.privateCorrected = await until(() => privBrowser.currentURI.spec === site("/private") && !!noteIn(priv, privBrowser));
  await wait(1500);
  result.privateWritesNothing = (await count()) === before;
  priv.close();
} finally {
  Services.obs.removeObserver(guard, "http-on-modify-request");
  server.close();
}
result.leaks = leaks;
return {
  ok: result.corrected && result.noteSays && result.served && result.backSkipsError && result.wentToTyped &&
    result.typedLeftAlone && result.typedReplacesCorrected && result.privateCorrected && result.privateWritesNothing && !leaks.length,
  ...result,
};
