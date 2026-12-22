// Frosted Glass for compact mode's sidebar (or top toolbar) when it hovers over the page
// (aether.compactReveal "over"): what's behind it then is the website, not the wallpaper.
//
// Live: the page under the bar blurs itself (scripts/page-glass.mjs), in a pane just where the bar
// is over it, which slides away with the bar; the bar is then only its frost on top, and the page
// shows through it as it is now, every frame, as it scrolls or plays. Asked for as the bar starts
// to come in (its picture covers its first frames meanwhile), and put away once it's gone. Nothing
// is taken or drawn here meanwhile.
//
// Pictures, for the bar as it comes in, before the pages under it have drawn their panes, and for a
// page that can't have one (pinch-zoomed in): the page as it's showing
// is snapshotted, at a quarter of its size, and the strip under the bar is cut out of it, blurred,
// and drawn behind the bar's frost, staying where that strip is on the screen while the bar slides
// over it, as glass over the page would. Over a page that can't, they're taken while the bar is
// out: four times a second while the page under it changes (it scrolls, or plays), so that shows
// through, but less and less often while it stays the same (at most every 2 s), and at once after a
// key, a click, the wheel or a page arriving. A picture like the last isn't drawn again. Another
// tab's picture fades in over the last one's (a tab still loading keeps the last one until it has
// drawn), so the glass's colour changes gently, not in a blink. (Sliding beside the page, the
// wallpaper is behind it and the glass blurs that itself.) Styles: aether.css.
//
// While the bar is hidden a picture of the page under it is kept, so it comes in already frosted:
// taken in a quiet moment once it's gone, or once another page is under it (another tab, or this
// one going elsewhere). The pictures are only ever in memory, in this window, and wiped once
// Frosted Glass over the page is off. Not in private windows at all: there the bar hovering over
// the page is solid. With aether.liveGlass false, pictures only (as before the pages blurred
// themselves).

import { pageGlass } from "./page-glass.mjs";

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");

const ID = "aether-hover-backdrop";
const SCALE = 0.25;
const BLUR = 4; // px of the small picture: about 16 of the page's
const EVERY = 250; // ms, while the page under the bar changes
const RESTING = 2000; // ms at most, while it stays the same
const PATIENCE = 1000; // ms: a picture not taken by then is given up on, so the next can be
const FADE = 700; // ms: another tab's picture fades in over the last one's
const LIVE = "aether.liveGlass";
const PANE_BLUR = 16; // px of the page's own blur: the picture's, at the page's size
const ANSWER = 400; // ms: a page that hasn't drawn its pane by then gets pictures meanwhile
const LATE = 1000; // ms at most that the bar, leaving, waits held out for a busy page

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
  const liveWanted = () => Services.prefs.getBoolPref(LIVE, true);
  // (Hidden, the sidebar is past the window's edge: the left one, or in right-to-left languages the
  // right one; the toolbar rests 8 px down.)
  const out = () => {
    const r = bar().getBoundingClientRect();
    return root.hasAttribute("aether-vertical") ? r.right > 0 && r.left < win.innerWidth : r.bottom > 8;
  };
  const moving = () => bar().getAnimations().some(animation => animation.transitionProperty && animation.playState === "running");
  // Where the bar rests (sliding, its slide taken off), in the window.
  const rest = el => {
    const r = el.getBoundingClientRect(), style = win.getComputedStyle(el);
    const { e, f } = style.transform === "none" ? { e: 0, f: 0 } : new win.DOMMatrixReadOnly(style.transform);
    const [tx = 0, ty = 0] = style.translate === "none" ? [] : style.translate.split(" ").map(parseFloat);
    return new win.DOMRect(r.x - e - tx, r.y - f - ty, r.width, r.height);
  };
  // Where a page rests (one still on its way into a split view, its way taken off).
  const restOfPage = browser => {
    const page = browser.getBoundingClientRect(), panel = browser.closest(".split-view-panel");
    const translate = panel ? win.getComputedStyle(panel).translate : "none";
    if (translate === "none") return page;
    const [x = 0, y = 0] = translate.split(" ").map(parseFloat);
    return new win.DOMRect(page.x - x, page.y - y, page.width, page.height);
  };
  // The pages under it where it rests: the tab's, or in a split view every pane's it covers, which
  // needn't be the one you're on (that one may be beside them, out from under it).
  const pagesUnder = (at = rest(bar())) => {
    const tab = win.gBrowser.selectedTab;
    return (tab?.splitview?.tabs ?? [tab]).map(t => t?.linkedBrowser).filter(b => b?.checkVisibility?.())
      .map(browser => ({ browser, page: restOfPage(browser) }))
      .filter(({ page }) => page.width && Math.min(at.right, page.right) > Math.max(at.left, page.left) && Math.min(at.bottom, page.bottom) > Math.max(at.top, page.top));
  };

  // Where the bar rests and the pages under it there, measured while nothing's sliding (measured
  // as a slide started, it held up its first frames): kept, and measured again in a quiet moment
  // once the window, the tab or the pages under it change.
  let where = null, remeasuring = 0;
  const measure = () => {
    const el = bar(), at = rest(el), style = win.getComputedStyle(el);
    const radius = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(corner => style[`border${corner}Radius`]).join(" ");
    return (where = { el, at, radius, under: pagesUnder(at) });
  };
  const measured = () => (where?.el === bar() && where.under.every(({ browser }) => browser.isConnected) ? where : measure());
  const remeasure = () => {
    where = null;
    win.cancelIdleCallback(remeasuring);
    remeasuring = win.requestIdleCallback(() => wanted() && !moving() && measure(), { timeout: 500 });
  };

  // The pages' own glass: browser → {id, live (its pane is drawn), answered, at (when asked)}.
  const panes = new Map();
  let asks = 0;
  let glass = null; // (set up the first time it's wanted)
  // (Their size changing, as a find bar opens or split panes are dragged: where the bar is over
  // them changes too. Not as they're first watched: that's at once, as the bar starts to come in.)
  const sizes = new WeakMap();
  const resized = new win.ResizeObserver(entries => {
    let changed = false;
    for (const { target, contentRect: { width, height } } of entries) {
      const size = `${width}x${height}`;
      if (sizes.has(target) && sizes.get(target) !== size) changed = true;
      sizes.set(target, size);
    }
    if (!changed) return;
    remeasure();
    relayout();
  });
  // The bar's slide (each of its moves: sliding, fading), as a page replays it, from the moment
  // it started.
  const slidesOf = el => el.getAnimations().filter(a => ["transform", "translate", "opacity"].includes(a.transitionProperty));
  const asMoves = running => running.filter(a => a.startTime !== null && a.playState !== "idle").map(a => {
    const { delay, duration, easing } = a.effect.getTiming();
    const keyframes = a.effect.getKeyframes().map(k => ({ offset: k.offset, easing: k.easing, [a.transitionProperty]: k[a.transitionProperty] }));
    return { keyframes, delay, duration, easing, start: win.performance.timeOrigin + a.startTime };
  });
  const slideOf = async el => {
    const running = slidesOf(el);
    await Promise.all(running.map(a => a.ready.catch(() => {})));
    return asMoves(running);
  };
  // A split view's pages change places as pictures of them (scripts/pane-stage.mjs), which don't have
  // the pages' own glass in them: the stage has a pane under the bar itself meanwhile, made and
  // moved as theirs are (scripts/page-glass.mjs). Without it the bar's frost was gone while they
  // were on their way.
  let stage = null; // {on, mover, pane, moves}
  const stageGlass = (moves, { at, radius }) => {
    if (!stage) return;
    const { on, mover, pane } = stage, area = on.getBoundingClientRect();
    Object.assign(mover.style, { left: `${at.left - area.left}px`, top: `${at.top - area.top}px`, width: `${at.width}px`, height: `${at.height}px` });
    pane.style.borderRadius = radius;
    for (const move of stage.moves) move.cancel();
    stage.moves = [];
    for (const part of [mover, pane]) for (const prop of ["transform", "translate", "opacity"]) part.style.removeProperty(prop);
    // (Where each of its moves ends, and there on its way; one that's over, as where it waits hidden
    // is given, just there.)
    const now = win.performance.timeOrigin + win.performance.now();
    for (const { keyframes, delay, duration, easing, start } of moves) {
      const prop = ["transform", "translate", "opacity"].find(name => name in keyframes[0]), part = prop === "opacity" ? pane : mover;
      part.style.setProperty(prop, keyframes.at(-1)[prop]);
      if (start + delay + duration <= now) continue;
      const move = part.animate(keyframes, { delay, duration, easing, fill: "both" });
      move.startTime = start - win.performance.timeOrigin;
      stage.moves.push(move);
    }
    if (!on.contains(mover)) on.append(mover);
  };
  win.aetherBarOver = () => wanted() && out();
  win.aetherStageGlass = on => {
    if (!on || !wanted() || !liveWanted()) return void (stage = null);
    const mover = doc.createElementNS("http://www.w3.org/1999/xhtml", "div"), pane = mover.cloneNode();
    mover.className = "aether-stage-glass";
    pane.style.backdropFilter = `blur(${PANE_BLUR}px)`;
    mover.append(pane);
    stage = { on, mover, pane, moves: [] };
    stageGlass(moving() ? asMoves(slidesOf(bar())) : out() ? [] : parked(), measured());
  };
  // Each page under the bar is asked for its pane (sliding with the bar, or where it rests), and
  // any other that has one puts it away. A page already showing one stays live meanwhile: as
  // another tab comes under the bar, its pane is drawn with it, or a frame after.
  const showPanes = (moves = [], { at, radius, under } = moves.length ? measured() : measure()) => {
    const live = bar().hasAttribute("aether-hover-live");
    stageGlass(moves, { at, radius });
    // (A page you've just left keeps its pane while it stays under the new one, as you switch,
    // scripts/tab-open.mjs: put away at once, it showed sharp under the sidebar meanwhile.)
    for (const browser of [...panes.keys()]) {
      if (under.some(u => u.browser === browser)) continue;
      if (browser.closest(".aether-going")) leaving.add(browser);
      else hidePane(browser);
    }
    for (const { browser, page } of under) {
      const id = ++asks;
      if (!panes.has(browser)) {
        resized.observe(browser);
        browser.addEventListener("SwapDocShells", goingElsewhere);
      }
      panes.set(browser, { id, live: panes.has(browser) ? panes.get(browser).live : live, answered: false, at: win.performance.now() });
      glass ??= pageGlass(win, answered, sliding);
      glass.show(browser, { id, x: at.left - page.left, y: at.top - page.top, width: at.width, height: at.height, radius, blur: PANE_BLUR, zoom: browser.fullZoom || 1, moves });
    }
    lookLive();
  };
  const leaving = new Set();
  win.addEventListener("AstrelleDissolved", () => {
    const under = panes.size ? measured().under : [];
    for (const browser of leaving) if (!under.some(u => u.browser === browser)) hidePane(browser);
    leaving.clear();
  });
  const notLive = () => {
    for (const el of [sidebar, toolbox]) el.removeAttribute("aether-hover-live");
  };
  // A page switched to comes in over the last (scripts/tab-open.mjs) once its own pane under the
  // bar is drawn, if it's to have one: coming in before, it showed through the bar sharp, its pane
  // coming a few frames later (the old page's, blurred, under it till then). `most` ms at the latest.
  const waiters = new Map(); // browser -> what waits for its pane
  const heard = browser => {
    for (const resolve of waiters.get(browser) ?? []) resolve();
    waiters.delete(browser);
  };
  win.aetherGlassDrawn = (browsers, most = 300) => Promise.race([
    Promise.all(browsers.map(browser => {
      const pane = panes.get(browser);
      if (!pane || pane.answered) return null;
      return new Promise(resolve => waiters.set(browser, [...(waiters.get(browser) ?? []), resolve]));
    })),
    new Promise(resolve => win.setTimeout(resolve, most)),
  ]);
  function hidePane(browser) {
    heard(browser);
    leaving.delete(browser);
    panes.delete(browser);
    resized.unobserve(browser);
    browser.removeEventListener("SwapDocShells", goingElsewhere);
    glass?.hide(browser);
  }
  // A tab dragged to another window takes its page along, pane and all, as the sidebar it was
  // dragged out of is still over it: put away just before it goes (where it goes, nothing knows of
  // it). Closed, it's let go of.
  function goingElsewhere(event) {
    hidePane(event.currentTarget);
    lookLive();
  }
  const hidePanes = () => {
    for (const browser of [...panes.keys()]) hidePane(browser);
    lookLive();
  };
  // The bar hidden, the pages under it keep their panes where its slide left them, just out of
  // sight, ready to slide in with it again (made as it came, a pane's first frame held up the
  // slide's). Another page under it meanwhile has one put there too.
  // (Where it'll be once it's still: a slide under way taken at its end, not where it's passing.
  // Taken there as the window started, compact mode's own hiding of the bar still under way, the
  // page's pane was parked in sight: a blurred strip at the window's edge, with no sidebar there,
  // till the sidebar had been out and back.)
  const parked = () => ["transform", "translate", "opacity"].map(prop => {
    const going = bar().getAnimations().find(a => a.transitionProperty === prop && a.playState === "running");
    const value = going?.effect.getKeyframes().at(-1)?.[prop] ?? win.getComputedStyle(bar())[prop];
    return { keyframes: [{ offset: 0, [prop]: value }, { offset: 1, [prop]: value }], delay: 0, duration: 1, easing: "linear", start: 0 };
  });
  // Settled where it waits hidden, the pages' panes are parked there (again): its slide away over,
  // or compact mode turning on as the window started.
  const repark = () => {
    if (wanted() && liveWanted() && !out() && !moving() && panes.size) showPanes(parked());
  };
  // Live while every page under the bar has its pane drawn. Hidden, with its panes put away, the
  // bar stays as it was: live, it comes in live, its panes sliding in with it (its picture covers
  // its first frames meanwhile, aether.css), so nothing changes once it's there (coming in with its
  // picture, then going live at rest, the glass changed as it arrived; and the bar drawn anew
  // mid-slide held up its frames). (Marked on the bar itself: on the window, the whole window was
  // styled again.)
  function lookLive() {
    const quiet = !panes.size && wanted() && !out();
    const under = panes.size ? measured().under : [];
    const live = under.length > 0 && under.every(({ browser }) => panes.get(browser)?.live);
    for (const el of [sidebar, toolbox]) {
      if (el !== bar()) el.removeAttribute("aether-hover-live");
      else if (!quiet) el.toggleAttribute("aether-hover-live", live);
    }
  }
  function sliding(browser, { id }) {
    const pane = panes.get(browser);
    if (pane?.id === id) pane.sliding = true;
  }
  function answered(browser, { id, ok }) {
    const pane = panes.get(browser);
    if (!pane || pane.id !== id) return;
    pane.live = ok;
    pane.answered = true;
    heard(browser);
    lookLive();
    if (holding && [...panes.values()].every(p => p.answered)) hold(false);
  }
  // A page that hasn't drawn its pane in good time, or can't: pictures of it, as before.
  const needsPictures = () => !liveWanted() || measured().under.some(({ browser }) => {
    const pane = panes.get(browser);
    return !pane?.live && (!pane || pane.answered || win.performance.now() - pane.at > ANSWER);
  });
  // The window resized, or the page zoomed: the bar rests somewhere else over it.
  let relaying = 0;
  function relayout() {
    if (relaying) return;
    relaying = win.requestAnimationFrame(() => {
      relaying = 0;
      if (panes.size && wanted() && out() && !moving()) showPanes();
      else if (wanted() && !moving()) measure();
    });
  }
  // Leaving, the bar waits held out (a second at most) for a page that hasn't heard by the time it
  // would move, busy: its pane would stay behind, blurring the page where the bar had been.
  let holding = false, guarding = 0, released = 0;
  const hold = on => {
    win.clearTimeout(released);
    if (holding === on) return;
    holding = on;
    win.dispatchEvent(new win.CustomEvent(on ? "AstrelleBarsHold" : "AstrelleBarsRelease", { detail: "glass" }));
    if (on) released = win.setTimeout(() => hold(false), LATE);
  };
  const guard = moves => {
    win.clearTimeout(guarding);
    const begins = Math.min(...moves.map(m => m.start + m.delay)) - (win.performance.timeOrigin + win.performance.now());
    guarding = win.setTimeout(() => {
      if (!panes.size || [...panes.values()].every(p => p.answered)) return;
      hold(true);
      showPanes(); // (back where it rests, as the bar stays: the page hears that after the slide it missed)
    }, Math.max(0, begins - 30));
  };
  // Coming in live, the bar waits a moment before it moves (aether.css: --aether-live-wait), for the
  // pages under it to have their panes coming with it. Over one that hasn't said so by a frame
  // before then (busy), its picture covers its first frames instead, fading as it slides on
  // (aether-glass-bridge).
  let bridging = 0;
  const unbridge = () => {
    win.clearTimeout(bridging);
    for (const el of [sidebar, toolbox]) el.removeAttribute("aether-hover-bridge");
  };
  const bridgeIfLate = (el, moves) => {
    unbridge();
    const begins = Math.min(...moves.map(m => m.start + m.delay)) - (win.performance.timeOrigin + win.performance.now());
    bridging = win.setTimeout(() => {
      if (el === bar() && [...panes.values()].some(p => !p.answered && !p.sliding)) el.setAttribute("aether-hover-bridge", "");
    }, Math.max(0, begins - 12));
  };
  // Asked again (another tab under it, say): sliding with the bar if it's sliding.
  const ask = async () => showPanes(moving() ? await slideOf(bar()) : []);
  // The bar starts to slide. Away: the pages under it slide their panes away with it. In: they
  // slide theirs in with it (live, it waits a moment for them: bridgeIfLate). Pictures, where
  // they're wanted, once it's at rest.
  let slides = 0;
  const moved = async el => {
    stop();
    const mine = ++slides;
    const moves = await slideOf(el);
    if (mine !== slides || !wanted() || el !== bar()) return;
    const coming = moves.find(m => "transform" in m.keyframes[0])?.keyframes.at(-1).transform === "none";
    if (coming && liveWanted()) {
      showPanes(moves);
      bridgeIfLate(el, moves);
    } else if (!coming && liveWanted() && panes.size) {
      unbridge();
      showPanes(moves);
      guard(moves);
    }
    await Promise.all(el.getAnimations().filter(a => a.transitionProperty).map(a => a.finished.catch(() => {})));
    if (mine !== slides) return;
    if (coming) unbridge();
    every = EVERY;
    due = 0;
    returning = root.hasAttribute("aether-hover-backdrop");
    keepUp();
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
  // The bar gone: the pages put their panes away, a picture still being taken is thrown away, a
  // fade ends where it was going, and the last picture stays for when it comes again. Taken now,
  // quietly, if there's none yet (the page was loading) or the page was live meanwhile (the last
  // may be from as it came in).
  function hidden() {
    wipes++;
    returning = false;
    unbridge();
    const wasLive = panes.size > 0;
    hold(false);
    if (wasLive || !root.hasAttribute("aether-hover-backdrop")) takeQuietly(wasLive);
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
    // The pages under the bar when it's out.
    const el = bar(), at = rest(el);
    const [bx1, by1, bx2, by2] = [at.left, at.top, at.right, at.bottom];
    const under = pagesUnder().map(u => ({ ...u, global: u.browser.browsingContext?.currentWindowGlobal })).filter(u => u.global);
    if (!under.length) return;
    // Another tab still loading: the last picture stays until it has something to show.
    if ((fadeWanted || quiet) && under.some(({ browser }) => browser.webProgress?.isLoadingDocument)) return;
    // The part of the bar's place they cover, together.
    const x1 = Math.max(bx1, Math.min(...under.map(u => u.page.left))), y1 = Math.max(by1, Math.min(...under.map(u => u.page.top)));
    const x2 = Math.min(bx2, Math.max(...under.map(u => u.page.right))), y2 = Math.min(by2, Math.max(...under.map(u => u.page.bottom)));
    if (x2 <= x1 || y2 <= y1) return;
    el.style.setProperty("--aether-hover-at", `${x1 - bx1}px ${y1 - by1}px`);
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

  // While it's out, and no longer once it's gone: whether it's still out is checked four times a
  // second (cheap); a picture, where one's wanted, is taken when one is due (`every` after the last).
  let timer = 0;
  let due = 0;
  const stop = () => {
    win.clearTimeout(timer);
    timer = 0;
  };
  // (While it's out, a page under it that hasn't been asked for its pane, as the bar came out
  // before Frosted Glass over the page was on, is asked now, once the bar's at rest.)
  const keepUp = async () => {
    timer = 0;
    if (!wanted()) {
      last = 0;
      hidePanes();
      notLive();
      return wipe();
    }
    if (!out()) return hidden();
    if (!liveWanted() && panes.size) hidePanes();
    if (!liveWanted()) notLive();
    if (liveWanted() && !moving() && measured().under.some(({ browser }) => !panes.has(browser))) await ask();
    if (needsPictures() && win.performance.now() >= due) {
      await snapshot();
      due = win.performance.now() + every;
    }
    if (!away && !timer) timer = win.setTimeout(keepUp, EVERY);
  };
  // (Coming back to the window with the bar out.)
  const start = async () => {
    stop();
    every = EVERY;
    returning = root.hasAttribute("aether-hover-backdrop");
    due = 0;
    keepUp();
  };
  // Something you did, or a page arriving, can change what's under it: look again soon.
  const nudge = () => {
    if (!timer) return;
    every = EVERY;
    due = 0;
  };
  // Hidden, another page under it: its picture is taken in a quiet moment (once it has drawn).
  let quietly = 0;
  const takeQuietly = (fresh = false) => {
    win.clearTimeout(quietly);
    quietly = win.setTimeout(() => win.requestIdleCallback(() => {
      if (wanted() && !out() && (fresh || !root.hasAttribute("aether-hover-backdrop"))) snapshot(true);
    }, { timeout: 2000 }), 500);
  };
  const elsewhere = () => {
    if (!wanted() || out()) return false;
    last = 0;
    wipe();
    takeQuietly();
    if (liveWanted()) showPanes(parked());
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
  // Another page under the bar while it's out: asked again. (A page puts its pane in the next page
  // in the tab itself, but Firefox may load that one in another process, which hasn't heard.)
  win.gBrowser.addTabsProgressListener({
    onLocationChange(browser, webProgress, request, location, flags) {
      if (panes.has(browser) && webProgress.isTopLevel && !(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT) && wanted() && out()) ask();
    },
  });
  for (const el of [sidebar, toolbox]) {
    el.addEventListener("transitionrun", event => {
      if (event.target !== el || event.pseudoElement || el !== bar() || event.propertyName !== "transform" || !wanted()) return;
      moved(el);
    });
    el.addEventListener("transitionend", event => {
      if (event.target === el && !event.pseudoElement && el === bar() && ["transform", "translate"].includes(event.propertyName)) repark();
    });
  }
  // (As the window starts, its hiding may be over before this is here to hear of it.)
  win.setTimeout(() => win.requestAnimationFrame(repark), 1000);
  // A split view's panes went to other places (scripts/split-view.mjs; on their way there still, seen
  // as pictures): two swapped, the same size as before, the bar's glass stayed with the page that had
  // been under it, at its old place there, and the page now under it showed through sharp. Asked
  // again, for where they rest now.
  win.addEventListener("AstrelleSplitPanesMoved", () => {
    remeasure();
    if (panes.size && wanted() && liveWanted() && !out() && !moving()) showPanes(parked());
    else relayout();
  });
  for (const [type, capture] of [["resize", false], ["FullZoomChange", true]]) {
    win.addEventListener(type, () => {
      remeasure();
      relayout();
    }, capture);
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
  win.addEventListener("unload", () => hidePanes(), { once: true });
  // A tab closing: its page is let go of. Not the one you were on, though, till it's gone from sight:
  // it stays a moment under the page you go to, till that comes in over it (scripts/tab-open.mjs),
  // its pane with it. (Put away as the tab closed, it showed through the bar sharp meanwhile,
  // closing tabs quickly.)
  win.gBrowser.tabContainer.addEventListener("TabClose", event => {
    const browser = event.target.linkedBrowser;
    if (!panes.has(browser)) return;
    if (browser.closest(".aether-going")) leaving.add(browser);
    else goingElsewhere({ currentTarget: browser });
  });
  // Another tab under it: its page draws its own pane (the last page's goes with it). Over one that
  // can't, a fresh picture now, not in a moment, faded in over the last.
  win.gBrowser.tabContainer.addEventListener("TabSelect", () => {
    remeasure();
    if (elsewhere() || !wanted()) return;
    if (liveWanted()) ask();
    fadeWanted = true;
    every = EVERY;
    if (needsPictures()) snapshot();
  });
  // Frosted Glass over the page turned off (or full screen): wiped. Turned on, or the other bar
  // hovering (tabs moved to the top, or back): a picture for it in a quiet moment.
  let was = wanted(), vertical = root.hasAttribute("aether-vertical");
  new win.MutationObserver(() => {
    const now = wanted(), flipped = vertical !== root.hasAttribute("aether-vertical");
    vertical = root.hasAttribute("aether-vertical");
    remeasure();
    if (was && !now) {
      last = 0;
      hidePanes();
      notLive();
      wipe();
    } else if (now && (!was || flipped)) {
      elsewhere();
    }
    was = now;
  }).observe(root, { attributes: true, attributeFilter: ["aether-compact", "aether-over", "aether-liquid", "aether-vertical", "inFullscreen", "inDOMFullscreen"] });
  if (was) elsewhere();
}
