// Frosted Glass for compact mode's sidebar (or top toolbar) when it hovers over the page (aether.compactReveal
// "over"): what's behind it then is the website, not the wallpaper, and Firefox's glass can't blur
// a web page. So the page as it's showing is snapshotted, at a quarter of its size, and the strip
// under the bar is cut out of it, blurred, and drawn behind the bar's frost, staying where that
// strip is on the screen while the bar slides over it, as glass over the page would. Taken as the
// bar starts to come in, then while it's out: four times a second while the page under it changes
// (it scrolls, or plays), so that shows through, but less and less often while it stays the same
// (at most every 2 s), and at once after a key, a click, the wheel or a page arriving. A picture
// like the last isn't drawn again. Another tab's picture fades in over the
// last one's (a tab still loading keeps the last one until it has drawn), so the glass's colour
// changes gently, not in a blink. (Sliding beside the page, the wallpaper is
// behind it and the glass blurs that itself.) Styles: aether.css.
//
// While the bar is hidden its last picture is kept, so it slides in already frosted, the fresh one
// fading in over it once it's at rest (thrown away, it slid in solid, and on a busy computer stayed
// so a moment after it stopped). Another page under it (another tab, or this one going elsewhere):
// that one's picture is taken in a quiet moment instead. The picture is only ever in memory, in
// this window, and wiped once Frosted Glass over the page is off. Not in private windows at all:
// there the bar hovering over the page is solid.

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");

const ID = "aether-hover-backdrop";
const SCALE = 0.25;
const BLUR = 4; // px of the small picture: about 16 of the page's
const EVERY = 250; // ms, while the page under the bar changes
const RESTING = 2000; // ms at most, while it stays the same
const PATIENCE = 1000; // ms: a picture not taken by then is given up on, so the next can be
const FADE = 700; // ms: another tab's picture fades in over the last one's

export function init(win) {
  const doc = win.document;
  const root = doc.documentElement;
  const sidebar = doc.getElementById("sidebar-container");
  const toolbox = doc.getElementById("navigator-toolbox");
  if (!sidebar || !toolbox || !doc.mozSetImageElement || PrivateBrowsingUtils.isWindowPrivate(win)) return;
  // The bar that hovers: the sidebar, or with tabs on top the toolbar.
  const bar = () => (root.hasAttribute("aether-vertical") ? sidebar : toolbox);

  // Drawn off the page: the sidebar shows it through -moz-element(#aether-hover-backdrop).
  const canvas = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  const context = canvas.getContext("2d");
  doc.mozSetImageElement(ID, canvas);

  const wanted = () => ["aether-compact", "aether-over", "aether-liquid"].every(a => root.hasAttribute(a)) &&
    !root.hasAttribute("inFullscreen") && !root.hasAttribute("inDOMFullscreen");
  const out = () => {
    const r = bar().getBoundingClientRect();
    return root.hasAttribute("aether-vertical") ? r.right > 0 : r.bottom > 8; // (hidden, the toolbar rests 8 px down)
  };

  // Wiped: the canvas emptied (a 1-pixel one), and any picture still being taken thrown away.
  let wipes = 0;
  let returning = false; // it came back with the last picture: the fresh one fades in over it
  function wipe() {
    wipes++;
    win.cancelAnimationFrame(fading);
    fading = 0;
    fadeWanted = false;
    canvas.width = canvas.height = 1;
    root.removeAttribute("aether-hover-backdrop");
  }
  // The bar gone: a picture still being taken is thrown away, a fade ends where it was going, and
  // the last picture stays for when it comes again (none yet, as the page was loading: taken now,
  // quietly).
  function hidden() {
    wipes++;
    returning = false;
    if (!root.hasAttribute("aether-hover-backdrop")) takeQuietly();
    if (!fading) return;
    win.cancelAnimationFrame(fading);
    fading = 0;
    context.globalAlpha = 1;
    context.drawImage(next, 0, 0);
  }

  // The new picture is drawn here first, then onto the canvas: at once, or faded in over what's
  // there (another tab's).
  const next = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  const before = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  const flat = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas"); // the pages, before the blur
  let fadeWanted = false; // another tab is under the bar, and its picture should fade in
  let fading = 0; // the fade's frame, while one runs
  function show(faded) {
    win.cancelAnimationFrame(fading);
    fading = 0;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!faded || reduced || !root.hasAttribute("aether-hover-backdrop") || canvas.width !== next.width || canvas.height !== next.height) {
      canvas.width = next.width;
      canvas.height = next.height;
      context.drawImage(next, 0, 0);
      return;
    }
    before.width = canvas.width;
    before.height = canvas.height;
    before.getContext("2d").drawImage(canvas, 0, 0);
    const start = win.performance.now();
    const step = now => {
      const t = Math.min(1, (now - start) / FADE);
      const eased = t * t * (3 - 2 * t); // gently in and out
      context.globalAlpha = 1;
      context.drawImage(before, 0, 0);
      context.globalAlpha = eased;
      context.drawImage(next, 0, 0);
      context.globalAlpha = 1;
      fading = t < 1 ? win.requestAnimationFrame(step) : 0;
    };
    fading = win.requestAnimationFrame(step);
  }

  // Away from the window (another app, or it's minimized), the bar can stay out, but no pictures
  // are taken: nothing's looking. Coming back takes a fresh one at once.
  let away = !doc.hasFocus();
  let busy = false;
  let every = EVERY;
  let last = 0; // the last picture's fingerprint
  const fingerprint = c => {
    const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let hash = c.width * 31 + c.height;
    for (let i = 0; i < data.length; i += 16) hash = (hash * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7) >>> 0;
    return hash;
  };
  // (quiet: taken while the bar is hidden, for when it comes.)
  async function snapshot(quiet = false) {
    if (busy || away || doc.hidden || !wanted()) return;
    if (fading) return; // the four-times-a-second picture waits for a fade to end
    // The pages under the bar when it's out (its slide aside: both are fixed, so their offsets are
    // where they rest): the tab's, or in a split view every pane's it covers, which needn't be the
    // one you're on (that one may be beside them, out from under it).
    const el = bar();
    const [bx1, by1] = [el.offsetLeft, el.offsetTop], [bx2, by2] = [bx1 + el.offsetWidth, by1 + el.offsetHeight];
    const tab = win.gBrowser.selectedTab;
    const under = (tab?.splitview?.tabs ?? [tab]).map(t => t?.linkedBrowser).filter(b => b?.checkVisibility?.())
      .map(browser => ({ browser, page: browser.getBoundingClientRect(), global: browser.browsingContext?.currentWindowGlobal }))
      .filter(({ page, global }) => global && page.width && Math.min(bx2, page.right) > Math.max(bx1, page.left) && Math.min(by2, page.bottom) > Math.max(by1, page.top));
    if (!under.length) return;
    // Another tab still loading: the last picture stays until it has something to show.
    if ((fadeWanted || quiet) && under.some(({ browser }) => browser.webProgress?.isLoadingDocument)) return;
    // The part of the bar's place they cover, together.
    const x1 = Math.max(bx1, Math.min(...under.map(u => u.page.left))), y1 = Math.max(by1, Math.min(...under.map(u => u.page.top)));
    const x2 = Math.min(bx2, Math.max(...under.map(u => u.page.right))), y2 = Math.min(by2, Math.max(...under.map(u => u.page.bottom)));
    if (x2 <= x1 || y2 <= y1) return;
    el.style.setProperty("--aether-hover-at", `${x1 - el.offsetLeft}px ${y1 - el.offsetTop}px`);
    el.style.setProperty("--aether-hover-size", `${x2 - x1}px ${y2 - y1}px`);
    busy = true;
    const asked = wipes;
    const giveUp = win.setTimeout(() => (busy = false), PATIENCE);
    try {
      // Not while the bar slides: its picture is taken, and shown, once it's at rest (taken as it
      // slid in, the page drawn for it held up a frame of the slide on the graphics card; shown,
      // the bar was drawn again as it moved). It's solid till then.
      const coming = el.getAnimations().filter(animation => animation.playState === "running");
      if (coming.length) await Promise.all(coming.map(animation => animation.finished.catch(() => {})));
      if (asked !== wipes || (!quiet && !out())) return; // (it was sliding away)
      // The whole of what each shows (a region would be measured from the page's top, not from
      // where it's scrolled to), each in its place, then the strip cut out of them, blurred: a
      // little past its edges, so the blur has the page to draw on there too. (Between panes,
      // nothing: the window shows there.)
      const pictures = await Promise.all(under.map(({ global }) => global.drawSnapshot(null, SCALE, "white")));
      if (asked !== wipes) return pictures.forEach(picture => picture.close()); // the bar went while they were being taken
      const w = Math.max(1, Math.round((x2 - x1) * SCALE)), h = Math.max(1, Math.round((y2 - y1) * SCALE));
      const pad = BLUR * 3;
      flat.width = w + 2 * pad;
      flat.height = h + 2 * pad;
      const pages = flat.getContext("2d");
      under.forEach(({ page }, i) => {
        pages.drawImage(pictures[i], (page.left - x1) * SCALE + pad, (page.top - y1) * SCALE + pad);
        pictures[i].close();
      });
      next.width = w;
      next.height = h;
      const drawing = next.getContext("2d");
      drawing.filter = `blur(${BLUR}px)`;
      drawing.drawImage(flat, -pad, -pad);
      // (Set sliding again while it was being taken: shown once it's at rest, as above.)
      const sliding = bar().getAnimations().filter(animation => animation.playState === "running");
      if (sliding.length) await Promise.all(sliding.map(animation => animation.finished.catch(() => {})));
      if (asked !== wipes) return;
      // The same as last time: nothing to redraw, and the next look can wait longer.
      const print = fingerprint(next);
      const same = print === last && !fadeWanted && root.hasAttribute("aether-hover-backdrop");
      every = same ? Math.min(RESTING, every * 2) : EVERY;
      last = print;
      const fade = fadeWanted || (returning && out());
      returning = false;
      if (same) return;
      show(fade);
      fadeWanted = false;
      root.setAttribute("aether-hover-backdrop", "");
    } catch {
      // A page that can't be drawn (still loading, or gone): the frost alone, solid.
      root.removeAttribute("aether-hover-backdrop");
    } finally {
      win.clearTimeout(giveUp);
      busy = false;
    }
  }

  // As it starts to come in (its slide begins), then while it's out, and no longer: once it's gone,
  // the picture goes too.
  // Whether it's still out is checked four times a second (cheap); a picture is taken when one is
  // due (`every` after the last).
  let timer = 0;
  let due = 0;
  const stop = () => {
    win.clearTimeout(timer);
    timer = 0;
  };
  const keepUp = async () => {
    timer = 0;
    if (!wanted()) {
      last = 0;
      return wipe();
    }
    if (!out()) return hidden();
    if (win.performance.now() >= due) {
      await snapshot();
      due = win.performance.now() + every;
    }
    if (!away && !timer) timer = win.setTimeout(keepUp, EVERY);
  };
  // (As the slide begins the bar isn't out yet: the first picture is taken all the same.)
  const start = async () => {
    stop();
    every = EVERY;
    returning = root.hasAttribute("aether-hover-backdrop");
    await snapshot();
    due = win.performance.now() + every;
    if (!away && !timer) timer = win.setTimeout(keepUp, EVERY);
  };
  // Something you did, or a page arriving, can change what's under it: look again soon.
  const nudge = () => {
    if (!timer) return;
    every = EVERY;
    due = 0;
  };
  // Hidden, another page under it: its picture is taken in a quiet moment (once it has drawn).
  let quietly = 0;
  const takeQuietly = () => {
    win.clearTimeout(quietly);
    quietly = win.setTimeout(() => win.requestIdleCallback(() => {
      if (wanted() && !out() && !root.hasAttribute("aether-hover-backdrop")) snapshot(true);
    }, { timeout: 2000 }), 500);
  };
  const elsewhere = () => {
    if (!wanted() || out()) return false;
    last = 0;
    wipe();
    takeQuietly();
    return true;
  };
  for (const type of ["wheel", "keydown", "mousedown"]) win.addEventListener(type, nudge, { capture: true, passive: true });
  win.gBrowser.addProgressListener({
    onStateChange(webProgress, request, flags) {
      if (!(flags & Ci.nsIWebProgressListener.STATE_STOP)) return;
      nudge();
      if (webProgress.isTopLevel && wanted() && !out() && !root.hasAttribute("aether-hover-backdrop")) takeQuietly();
    },
    onLocationChange(webProgress, request, location, flags) {
      if (webProgress.isTopLevel && !(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT)) elsewhere();
    },
  });
  for (const el of [sidebar, toolbox]) {
    el.addEventListener("transitionrun", event => {
      if (event.target !== el || el !== bar() || event.propertyName !== "transform" || !wanted()) return;
      start();
    });
  }
  win.addEventListener("deactivate", () => {
    away = true;
    stop();
  });
  win.addEventListener("activate", () => {
    away = false;
    if (wanted() && out()) start();
    else keepUp(); // gone meanwhile: its picture goes too
  });
  // Another tab under it: a fresh picture now, not in a moment, faded in over the last.
  win.gBrowser.tabContainer.addEventListener("TabSelect", () => {
    if (elsewhere() || !wanted()) return;
    fadeWanted = true;
    every = EVERY;
    snapshot();
  });
  // Frosted Glass over the page turned off (or full screen): wiped. Turned on, or the other bar
  // hovering (tabs moved to the top, or back): a picture for it in a quiet moment.
  let was = wanted(), vertical = root.hasAttribute("aether-vertical");
  new win.MutationObserver(() => {
    const now = wanted(), moved = vertical !== root.hasAttribute("aether-vertical");
    vertical = root.hasAttribute("aether-vertical");
    if (was && !now) {
      last = 0;
      wipe();
    } else if (now && (!was || moved)) {
      elsewhere();
    }
    was = now;
  }).observe(root, { attributes: true, attributeFilter: ["aether-compact", "aether-over", "aether-liquid", "aether-vertical", "inFullscreen", "inDOMFullscreen"] });
  if (was) elsewhere();
}
