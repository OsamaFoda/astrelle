// timeout: 60
// The address bar's first search finds everything it needs already there, so the search floats out
// without losing frames: the code its results need is loaded while the browser is idle after it
// starts (it was loaded as the first search floated out), and Firefox's AI history search, which is
// off in Astrelle, isn't built just to find it off (it was, for any search of 5 letters or more).
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(4000);
const loaded = () => new Set(Cu.loadedESModules);
const before = loaded();
const ready = [
  "moz-src:///browser/components/urlbar/UrlbarTokenizer.sys.mjs",
  "chrome://browser/content/urlbar/UrlbarResult.mjs",
].every(url => before.has(url));
gURLBar.focus();
gURLBar.inputField.value = "astrelle";
gURLBar.inputField.dispatchEvent(new Event("input", { bubbles: true }));
await wait(800);
const after = loaded();
const out = {
  ready,
  searched: gURLBar.view.isOpen,
  nothingLoadedAsItSearched: [...after].filter(url => !before.has(url) && /urlbar|Urlbar/.test(url)).length === 0,
  noAiHistorySearch: !after.has("resource://gre/modules/PlacesSemanticHistoryManager.sys.mjs"),
};
gURLBar.handleRevert();
gBrowser.selectedBrowser.focus();
return { ok: Object.values(out).every(Boolean), ...out };
