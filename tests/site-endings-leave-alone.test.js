// timeout: 90
// Mistyped site endings are fixed only for an address typed into the address bar that fails for
// want of a site: an address that works is left alone however odd its ending, a link to a
// missing site is left to fail, nothing happens when no other ending fits, and nothing with
// the switch in Astrelle Settings off (it's on at first). No real website: a server on this
// computer answers for astrelle-fix.test and astrelle-odd.zzzq; nothing ending in .invalid exists.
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
        const page = path === "/links"
          ? `<!doctype html><meta charset=utf-8><title>Links</title><a id=link href="http://astrelle-fix.invalid:${port}/linked">A link</a><script>setTimeout(() => document.getElementById("link").click(), 1500)</script>`
          : "<!doctype html><meta charset=utf-8><title>Astrelle test</title><p>Hello";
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
Services.prefs.setStringPref("network.dns.localDomains", "astrelle-fix.test,astrelle-odd.zzzq");

// Anything that would leave this computer is stopped, and noted if it carries the test's names.
const leaks = [];
const guard = {
  observe(subject) {
    const channel = subject.QueryInterface(Ci.nsIHttpChannel);
    const host = channel.URI.host;
    if (host === "127.0.0.1" || host === "localhost" || host === "astrelle-odd.zzzq" || host.endsWith(".test") || host.endsWith(".invalid")) return;
    if (channel.URI.spec.includes("astrelle-")) leaks.push(channel.URI.spec);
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

const at = (name, path) => `http://${name}:${port}${path}`;
for (const name of ["astrelle-fix.test", "astrelle-odd.test"]) {
  await PlacesUtils.history.insert({ url: at(name, "/"), visits: [{ transition: PlacesUtils.history.TRANSITIONS.TYPED }] });
}

const result = {};
// Waits a while, then whether the tab still shows the error page for this address, unnoted.
const leftFailing = async (browser, url) => {
  const failed = await until(() => browser.currentURI.spec === url && isError(browser));
  await wait(2500);
  return failed && browser.currentURI.spec === url && isError(browser) && !noteIn(window, browser);
};
try {
  const tab = gBrowser.addTab("about:blank", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
  gBrowser.selectedTab = tab;
  const browser = tab.linkedBrowser;

  // An ending that works, however odd: left alone.
  await type(window, at("astrelle-odd.zzzq", "/odd"));
  await until(() => browser.currentURI.spec === at("astrelle-odd.zzzq", "/odd") && !browser.webProgress.isLoadingDocument);
  await wait(2000);
  result.workingLeftAlone = browser.currentURI.spec === at("astrelle-odd.zzzq", "/odd") && !isError(browser) &&
    !noteIn(window, browser) && requests.includes(`astrelle-odd.zzzq:${port}/odd`);

  // A link to a missing site, on a page that was typed (the page clicks it a moment after it
  // opens): left to fail.
  await type(window, at("astrelle-fix.test", "/links"));
  result.linksPage = await until(() => browser.currentURI.spec === at("astrelle-fix.test", "/links"));
  result.linkLeftFailing = await leftFailing(browser, at("astrelle-fix.invalid", "/linked"));

  // No other ending for this name: nothing happens.
  await type(window, at("astrelle-none.invalid", "/none"));
  result.noCandidateLeftFailing = await leftFailing(browser, at("astrelle-none.invalid", "/none"));

  // The switch off: nothing happens either.
  Services.prefs.setBoolPref("aether.fixSiteEndings", false);
  await type(window, at("astrelle-fix.invalid", "/off"));
  result.switchedOffLeftFailing = await leftFailing(browser, at("astrelle-fix.invalid", "/off"));
  Services.prefs.clearUserPref("aether.fixSiteEndings");

  // The switch, in Astrelle Settings: on at first, and it turns the feature off and on.
  const settings = gBrowser.addTrustedTab("about:astrelle");
  gBrowser.selectedTab = settings;
  await wait(2500);
  const doc = settings.linkedBrowser.contentDocument;
  const toggle = doc.querySelector('[data-bool-pref="aether.fixSiteEndings"]');
  result.switchOnAtFirst = toggle?.checked === true;
  result.switchWords = toggle?.closest("label")?.querySelector("b")?.textContent;
  toggle?.click();
  const off = !Services.prefs.getBoolPref("aether.fixSiteEndings", true);
  toggle?.click();
  result.switchWorks = off && Services.prefs.getBoolPref("aether.fixSiteEndings", false);
} finally {
  Services.obs.removeObserver(guard, "http-on-modify-request");
  server.close();
}
result.leaks = leaks;
return {
  ok: result.workingLeftAlone && result.linksPage && result.linkLeftFailing && result.noCandidateLeftFailing && result.switchedOffLeftFailing &&
    result.switchOnAtFirst && result.switchWords === "Fix mistyped site endings" && result.switchWorks && !leaks.length,
  ...result,
};
