// Mistyped site endings. When an address typed or pasted into the address bar fails because no
// such site exists (Firefox's "Hmm. We're having trouble finding that site", dnsNotFound),
// Astrelle tries the same name with another ending and goes there in the same tab, in place of
// the error page (Back doesn't land on it), with a note above the page saying so and a button to
// go to what was typed after all: wikipedia.cm -> wikipedia.org.
//
// The ending comes, in this order, from the sites the person has been to (their history), from a
// short list of well-known sites below, or from slips of the keyboard (.con -> .com). It's all
// worked out on this computer: what leaves it is only the address lookup that going to the site
// makes anyway, here before going, so Astrelle never sends anyone to a site that doesn't exist
// either (and with no connection at all, nothing changes). Nothing is written down, in private
// windows or any other. Links, redirects and pages' own scripts are left alone, and so are names
// without a dot (an intranet's "wiki") and any address that works, however unusual its ending.
//
// Firefox itself already mends a few endings no site can have before it goes (wikipedia.ogr ->
// wikipedia.org, youtube.con -> youtube.com), silently; Astrelle adds the same note to those.

const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");
const { UrlbarUtils } = ChromeUtils.importESModule("moz-src:///browser/components/urlbar/UrlbarUtils.sys.mjs");
const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
import { tr } from "./l10n.mjs";

const PREF = "aether.fixSiteEndings"; // Astrelle Settings, Layout: "Fix mistyped site endings"
const NOTICE = "aether-site-ending";

// Well-known sites, for a name the person hasn't been to yet: the world's most visited, and the
// most visited where Astrelle's languages are spoken. Where a name has several, the first wins.
const KNOWN = `
  google.com youtube.com facebook.com instagram.com whatsapp.com wikipedia.org wikimedia.org
  wiktionary.org twitter.com x.com reddit.com amazon.com yahoo.com bing.com live.com msn.com
  microsoft.com office.com outlook.com linkedin.com netflix.com tiktok.com pinterest.com twitch.tv
  discord.com telegram.org threads.net snapchat.com apple.com icloud.com github.com gitlab.com
  stackoverflow.com stackexchange.com spotify.com soundcloud.com deezer.com anghami.com zoom.us
  paypal.com ebay.com aliexpress.com alibaba.com temu.com shein.com etsy.com booking.com airbnb.com
  tripadvisor.com expedia.com imdb.com quora.com medium.com substack.com tumblr.com wordpress.com
  wordpress.org blogger.com dropbox.com adobe.com canva.com notion.so figma.com slack.com trello.com
  mozilla.org firefox.com duckduckgo.com startpage.com ecosia.org brave.com opera.com openai.com
  chatgpt.com claude.ai anthropic.com perplexity.ai deepl.com grammarly.com
  bbc.com bbc.co.uk cnn.com nytimes.com theguardian.com reuters.com apnews.com bloomberg.com
  forbes.com wsj.com washingtonpost.com time.com economist.com aljazeera.net aljazeera.com
  weather.com accuweather.com espn.com goal.com fifa.com uefa.com nba.com coursera.org udemy.com
  edx.org khanacademy.org duolingo.com w3schools.com archive.org wikihow.com fandom.com
  steampowered.com epicgames.com roblox.com minecraft.net playstation.com xbox.com nintendo.com
  ea.com samsung.com huawei.com xiaomi.com nvidia.com amd.com intel.com dell.com hp.com lenovo.com
  asus.com cloudflare.com proton.me protonmail.com gmail.com hotmail.com
  youm7.com masrawy.com almasryalyoum.com elwatannews.com shorouknews.com ahram.org.eg
  akhbarelyom.com elbalad.news vetogate.com cairo24.com filgoal.com yallakora.com kooora.com
  btolat.com alarabiya.net skynewsarabia.com independentarabia.com mbc.net mawdoo3.com sabq.org okaz.com.sa alriyadh.com emaratalyoum.com albayan.ae
  vodafone.com.eg orange.eg etisalat.eg te.eg we.com.eg jumia.com.eg noon.com talabat.com
  elmenus.com olx.com.eg dubizzle.com.eg wuzzuf.net bayt.com cib.eg banquemisr.com nbe.com.eg
  fawry.com careem.com uber.com
  lemonde.fr lefigaro.fr leparisien.fr 20minutes.fr francetvinfo.fr leboncoin.fr orange.fr free.fr
  laposte.fr ameli.fr doctolib.fr allocine.fr marmiton.org
  spiegel.de bild.de zeit.de faz.net sueddeutsche.de tagesschau.de web.de gmx.de t-online.de
  otto.de chip.de heise.de kicker.de
  elpais.com elmundo.es marca.com as.com rtve.es abc.es lavanguardia.com mercadolibre.com
  globo.com uol.com.br terra.com.br mercadolivre.com.br olx.com.br
  repubblica.it corriere.it gazzetta.it libero.it virgilio.it subito.it
  hurriyet.com.tr milliyet.com.tr sozcu.com.tr sahibinden.com trendyol.com hepsiburada.com
  n11.com eksisozluk.com
  yandex.ru mail.ru vk.com ok.ru avito.ru ozon.ru wildberries.ru gosuslugi.ru rbc.ru ria.ru
  kinopoisk.ru dzen.ru rutube.ru
  baidu.com qq.com taobao.com tmall.com jd.com weibo.com bilibili.com zhihu.com 163.com sohu.com
  douyin.com xiaohongshu.com csdn.net
  yahoo.co.jp rakuten.co.jp nicovideo.jp pixiv.net livedoor.com goo.ne.jp nhk.or.jp mercari.com
  kakaku.com
  google.com.eg google.de google.fr google.es google.it google.com.tr google.ru google.co.jp
  google.com.br google.co.uk amazon.eg amazon.sa amazon.ae amazon.de amazon.fr amazon.es amazon.it
  amazon.co.uk amazon.com.tr amazon.co.jp amazon.com.br ebay.de ebay.co.uk
`.split(/\s+/).filter(Boolean);

// Slips of the keyboard that make an ending no site can have, and the ending meant.
const SLIPS = {
  com: ["con", "cmo", "ocm", "vom", "xom", "cpm", "cim", "comm", "coom", "copm"],
  org: ["ogr", "prg", "rog", "orf", "ory", "orh", "otg", "irg", "orgg"],
  net: ["nte", "ner", "ent", "nett", "nwt"],
};
const SLIP = new Map(Object.entries(SLIPS).flatMap(([meant, slips]) => slips.map(slip => [slip, meant])));

// Endings only a home or office network has: never "corrected".
const PRIVATE_ENDINGS = new Set(["local", "lan", "home", "internal", "intranet", "corp", "localdomain", "home.arpa"]);

// At most this many other endings are looked up, and for no longer than this.
const MOST = 3;
const LOOKUP_MS = 5000;

// Addresses typed into the address bar, by the tab they load in, until that tab's next page.
const typed = new WeakMap();
// The notes to show when a tab's next page arrives, once it has gone to a corrected address.
const notes = new WeakMap();

const fixOn = () => Services.prefs.getBoolPref(PREF, true);

// "en.wikipedia.cm" -> { sub: "en.", name: "wikipedia", ending: "cm" }, or null for an address
// that has no name and ending (an IP address, a single word, an ending alone).
export function split(host) {
  try {
    const ending = Services.eTLD.getPublicSuffixFromHost(host);
    const base = Services.eTLD.getBaseDomainFromHost(host);
    const name = base.slice(0, -(ending.length + 1));
    if (!name || !ending) return null;
    return { sub: host.slice(0, host.length - base.length), name, ending };
  } catch {
    return null;
  }
}

let knownEndings = null;
function knownEndingsOf(name) {
  if (!knownEndings) {
    knownEndings = new Map();
    for (const site of KNOWN) {
      const parts = split(site);
      if (!parts || parts.sub) continue;
      if (!knownEndings.has(parts.name)) knownEndings.set(parts.name, []);
      knownEndings.get(parts.name).push(parts.ending);
    }
  }
  return knownEndings.get(name) ?? [];
}

// The other endings the person has been to this name with, the most visited first. Only read:
// a private window may look, and writes nothing.
async function visitedEndingsOf(name, ending) {
  const db = await PlacesUtils.promiseDBConnection();
  const like = text => text.replace(/[\\%_]/g, c => "\\" + c);
  const rows = await db.executeCached(
    `SELECT o.host FROM moz_origins o
     WHERE (o.host LIKE :start ESCAPE '\\' OR o.host LIKE :inside ESCAPE '\\')
       AND EXISTS (SELECT 1 FROM moz_places p WHERE p.origin_id = o.id AND p.visit_count > 0)
     ORDER BY o.frecency DESC LIMIT 100`,
    { start: `${like(name)}.%`, inside: `%.${like(name)}.%` });
  const endings = [];
  for (const row of rows) {
    const parts = split(row.getResultByName("host").replace(/:\d+$/, "")); // its port, if any, aside
    if (parts?.name === name && parts.ending !== ending) endings.push(parts.ending);
  }
  return endings;
}

// The other endings worth trying for this name, best first.
export async function endingsFor({ name, ending }) {
  let visited = [];
  try {
    visited = await visitedEndingsOf(name, ending);
  } catch (e) {
    console.warn("Astrelle: site endings, history", e);
  }
  const all = [...visited, ...knownEndingsOf(name), ...(SLIP.has(ending) ? [SLIP.get(ending)] : [])];
  return [...new Set(all)].filter(other => other !== ending);
}

// Whether a site of this name exists: the address lookup that going there would make.
function exists(host, originAttributes) {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), LOOKUP_MS);
    const done = found => {
      clearTimeout(timer);
      resolve(found);
    };
    try {
      Services.dns.asyncResolve(host, Ci.nsIDNSService.RESOLVE_TYPE_DEFAULT, 0, null, {
        QueryInterface: ChromeUtils.generateQI(["nsIDNSListener"]),
        onLookupComplete: (request, record, status) => done(Components.isSuccessCode(status)),
      }, Services.tm.mainThread, originAttributes);
    } catch (e) {
      console.warn("Astrelle: site endings, lookup", e);
      done(false);
    }
  });
}

const systemPrincipal = () => Services.scriptSecurityManager.getSystemPrincipal();

function originAttributesOf(browser) {
  try {
    return browser.browsingContext.originAttributes;
  } catch {
    return {};
  }
}

// A typed address failed for want of a site: go to the same name with an ending that exists.
async function mend(browser, failed, load) {
  if (!fixOn() || Date.now() - load.time > 60000) return;
  if (!browser.documentURI?.spec.startsWith("about:neterror?e=dnsNotFound&")) return;
  if (!["http", "https"].includes(failed.scheme) || failed.asciiHost !== load.host) return; // redirected elsewhere
  const parts = split(failed.asciiHost);
  if (!parts || PRIVATE_ENDINGS.has(parts.ending)) return;
  // The tab notes the time of its page (the error page) once its listeners, this one too, have
  // heard of it.
  await null;
  const stamp = browser.lastLocationChange;
  const hosts = (await endingsFor(parts)).slice(0, MOST).map(ending => parts.sub + parts.name + "." + ending);
  const originAttributes = originAttributesOf(browser);
  const found = await Promise.all(hosts.map(host => exists(host, originAttributes)));
  const host = hosts[found.indexOf(true)];
  // Not if the person has gone on meanwhile (another page, or another address on its way).
  if (!host || browser.lastLocationChange !== stamp || typed.has(browser) || browser.currentURI?.spec !== failed.spec) return;
  const fixed = failed.mutate().setHost(host).finalize();
  notes.set(browser, { typed: failed, fixed });
  browser.loadURI(fixed, {
    triggeringPrincipal: systemPrincipal(),
    loadFlags: Ci.nsIWebNavigation.LOAD_FLAGS_REPLACE_HISTORY,
    schemelessInput: load.schemelessInput,
  });
}

// "Went to wikipedia.org: wikipedia.cm doesn't exist", above the page, with a button to go to
// what was typed after all (in place of the corrected page, so Back still skips it). Firefox
// clears it with the next page.
async function note(win, browser, { typed: what, fixed }) {
  const box = win.gBrowser.getNotificationBox(browser);
  box.getNotificationWithValue(NOTICE)?.close();
  await box.appendNotification(NOTICE, {
    label: tr("astrelle-site-ending-went", { fixed: fixed.displayHost, typed: what.displayHost }),
    priority: box.PRIORITY_INFO_LOW,
  }, [{
    label: tr("astrelle-site-ending-go-typed", { typed: what.displayHost }),
    callback: () => {
      browser.loadURI(what, {
        triggeringPrincipal: systemPrincipal(),
        loadFlags: Ci.nsIWebNavigation.LOAD_FLAGS_REPLACE_HISTORY,
      });
    },
  }]);
}

// The address bar's result for what was typed itself ("Visit …", or Enter with the list
// closed, or Paste & Go), not a suggestion from history, bookmarks or a search.
const isTypedAddress = details =>
  !details || (details.type === UrlbarUtils.RESULT_TYPE.URL && details.source === UrlbarUtils.RESULT_SOURCE.OTHER_LOCAL);

const hostOf = text => {
  try {
    return Services.io.newURI(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : "http://" + text).asciiHost;
  } catch {
    return "";
  }
};

function watchAddressBar(win) {
  const urlbar = win.gURLBar;
  const firefoxLoad = urlbar?._loadURL;
  if (typeof firefoxLoad !== "function") return;
  urlbar._loadURL = function (url, event, where, params, details, ...rest) {
    try {
      const uri = Services.io.newURI(url);
      if (params && isTypedAddress(details) && ["http", "https"].includes(uri.scheme)) {
        const load = { host: uri.asciiHost, time: Date.now(), schemelessInput: params.schemelessInput };
        // Firefox mended the ending of what was typed before going (wikipedia.ogr -> .org): the
        // same name, and an ending no site can have.
        const wrote = hostOf(this.untrimmedValue?.trim() ?? "");
        const asTyped = split(wrote), asLoaded = split(load.host);
        const mended = asTyped && asLoaded && asTyped.ending !== asLoaded.ending && asTyped.sub === asLoaded.sub &&
          asTyped.name === asLoaded.name && !Services.eTLD.getKnownPublicSuffixFromHost(wrote);
        const typedURI = mended ? uri.mutate().setHost(wrote).finalize() : null;
        const firefoxCreated = params.resolveOnContentBrowserCreated;
        params.resolveOnContentBrowserCreated = browser => {
          typed.set(browser, load);
          if (typedURI && fixOn()) notes.set(browser, { typed: typedURI, fixed: uri });
          firefoxCreated?.(browser);
        };
      }
    } catch (e) {
      // Not an address of a site (a search, a bookmarklet): Firefox's alone.
    }
    return firefoxLoad.call(this, url, event, where, params, details, ...rest);
  };
}

export function init(win) {
  watchAddressBar(win);
  win.gBrowser.addTabsProgressListener({
    onLocationChange(browser, webProgress, request, location, flags) {
      if (!webProgress.isTopLevel || flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT) return;
      if (location.spec === "about:blank") return; // a new tab's first, empty page
      const pending = notes.get(browser);
      if (pending) {
        notes.delete(browser);
        note(win, browser, pending).catch(e => console.error("Astrelle: site endings, note", e));
      }
      const load = typed.get(browser);
      if (!load) return;
      typed.delete(browser);
      if (flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_ERROR_PAGE) {
        mend(browser, location, load).catch(e => console.error("Astrelle: site endings", e));
      }
    },
  });
}
