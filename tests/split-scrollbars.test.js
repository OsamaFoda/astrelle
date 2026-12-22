// Panes changing size don't flash their pages' scrollbars (scripts/pane-stage.mjs): on a
// desktop, Firefox shows them for a second as a page's size changes, and every pane had them at every
// change of its split view. They're back the moment you scroll, the page's own and those of a box in it.
const wait = ms => new Promise(r => setTimeout(r, ms));
// (As on a desktop: over the page, shown as the mouse moves too, or as the page moves under it.)
for (const [name, value] of Object.entries({ useOverlayScrollbars: 1, scrollbarDisplayOnMouseMove: 1, scrollbarFadeBeginDelay: 1000, scrollbarFadeDuration: 400 })) Services.prefs.setIntPref(`ui.${name}`, value);
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1000);
const add = html => gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(html));
const own = add('<title>Own</title><body style="height:4000px;min-width:1500px">Own'), other = add("<title>Other</title>Other");
const boxed = add('<title>Boxed</title><body style="margin:0;overflow:hidden"><div id="box" style="height:100vh;overflow:auto"><div style="height:4000px;min-width:1500px">Boxed</div></div>');
gBrowser.selectedTab = own;
await wait(700);
gBrowser.addTabSplitView([own, other, boxed]);

const pageSide = () => {
  const scroller = () => content.document.getElementById("box") ?? content.document.documentElement;
  const bars = () => InspectorUtils.getChildrenForNode(scroller(), true, false).filter(el => el.localName === "scrollbar");
  addMessageListener("Test:Watch", async ({ data }) => {
    const out = { active: false, shown: 0 }, end = content.performance.now() + data;
    while (content.performance.now() < end) {
      for (const bar of bars()) {
        out.active ||= bar.hasAttribute("active");
        out.shown = Math.max(out.shown, +content.getComputedStyle(bar).opacity);
      }
      await new Promise(r => content.setTimeout(r, 16));
    }
    sendAsyncMessage("Test:Watched", out);
  });
  addMessageListener("Test:Wheel", () => content.windowUtils.sendWheelEvent(60, 60, 0, 3, 0, 1, 0, 0, 3, 0));
};
const pages = [own, boxed].map(tab => tab.linkedBrowser.messageManager);
for (const page of pages) page.loadFrameScript("data:application/javascript;charset=utf-8," + encodeURIComponent(`(${pageSide})();`), false);
const watch = (page, ms) => new Promise(done => {
  page.addMessageListener("Test:Watched", function got({ data }) {
    page.removeMessageListener("Test:Watched", got);
    done(data);
  });
  page.sendAsyncMessage("Test:Watch", ms);
});
await wait(1200);

const r = own.linkedBrowser.getBoundingClientRect();
synthesizeMouseEvent("mousemove", r.x + r.width / 2, r.y + r.height / 2, {}, { isDOMEventSynthesized: true });
await wait(2200);
const quiet = Promise.all(pages.map(page => watch(page, 650)));
gBrowser.removeTab(other, { animate: true });
const [ownQuiet, boxedQuiet] = await quiet;
const back = Promise.all(pages.map(page => watch(page, 600)));
for (const page of pages) page.sendAsyncMessage("Test:Wheel");
const [ownBack, boxedBack] = await back;
// (`active`: Firefox would have shown them.)
const ok = [ownQuiet, boxedQuiet].every(w => w.active && w.shown === 0) && [ownBack, boxedBack].every(w => w.shown > 0.8);
return { ok, ownQuiet, boxedQuiet, ownBack, boxedBack };
