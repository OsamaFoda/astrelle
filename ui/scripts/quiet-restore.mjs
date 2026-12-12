// Tabs coming back stay quiet: a tab brought back from the last session (opening Astrelle, or
// reopening a closed window or tab) that starts playing by itself as it loads (a music site
// carrying on where it was) is paused, once; sound you start yourself (a click in the page) plays.
// Play starts it as always. Sites allowed to play by
// themselves (YouTube, so a video you open plays) still do when you open them; this is only for
// a tab coming back.

const QUIET_FOR = 8000; // how long after it's back that sound starting means "by itself"

export function init(win) {
  const tabs = win.gBrowser.tabContainer;
  const back = new WeakMap(); // browser -> when it finished coming back

  tabs.addEventListener("SSTabRestored", event => back.set(event.target.linkedBrowser, win.performance.now()));
  // A click or a key in a page (seen on its way to it), when it last came.
  const touched = new WeakMap(); // browser -> when
  win.gBrowser.tabpanels.addEventListener("mousedown", event => {
    const browser = event.target.closest?.("browser");
    if (browser) touched.set(browser, win.performance.now());
  }, true);
  win.addEventListener("keydown", () => {
    const browser = win.gBrowser.selectedBrowser;
    if (browser && win.document.activeElement === browser) touched.set(browser, win.performance.now());
  }, true);
  // (Sent by the tab's browser when sound starts in it, the one behind its speaker icon.)
  win.gBrowser.addEventListener("DOMAudioPlaybackStarted", event => {
    const browser = win.gBrowser.getTabFromAudioEvent(event)?.linkedBrowser;
    const when = back.get(browser);
    if (when === undefined) return;
    back.delete(browser);
    if (win.performance.now() - when >= QUIET_FOR) return;
    // Started by you (a click or a key in the page since it came back): yours, left playing.
    if ((touched.get(browser) ?? -1) >= when) return;
    // (Its media controller takes charge a moment after sound starts: asked then too.)
    const pause = () => browser.browsingContext?.mediaController?.pause();
    pause();
    win.setTimeout(pause, 400);
  });
}
