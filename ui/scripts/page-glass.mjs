// The glass over the page, live (for scripts/hover-glass.mjs). Firefox's glass can't blur a web page
// from the window, which another process draws, but a page can blur itself. So the page under
// compact mode's hovering bar is asked to: in a layer Firefox keeps over every page for its own use
// (the find bar draws its highlights there), which the page's own scripts can't see or reach, a pane
// the bar's size and shape, just where the bar is over it, blurring what's beneath. The bar is then
// only its frost on top, and what shows through it is the page as it is now, every frame: as it
// scrolls or plays, embedded videos and all. And as the bar slides away the pane goes with it: the
// bar's own slide, replayed in the page from the same moment, so the graphics card moves the two
// together. (Coming in, the bar comes with its picture of the page, and the pane is put where it
// rests.) Over a New Tab page with Supernova (newtab/supernova.mjs) the glass is clear, on purpose: it
// plays on behind the bar, sharp, under the bar's frost alone.
//
// Each page is asked by message (as in scripts/hide-items.mjs), and says once its pane is drawn, or
// that it can't have one (pinch-zoomed in, say); till then the bar shows its picture of the page.
// Where the panes are wanted is also shared with every page process (Firefox's sharedData), for a
// page Firefox starts afresh in the tab as it loads, which hasn't heard: it has its pane from its
// first frame, rather than a frame after.

const MSG = "Astrelle:Glass:";
const SHARED = "Astrelle:Glass";

// In the page.
function pageSide() {
  const NS = "http://www.w3.org/1999/xhtml";
  // While the bar is over this page: {id, x, y, width, height, radius, blur, zoom}, where it rests, in
  // the window's pixels from the page's corner; `cut`, how far it reaches past each of the page's sides
  // there (top, right, bottom, left); and `end`, where its last slide left it (hidden, the
  // bar's pane waits just out of sight, where the bar is, for it to come again).
  let wanted = null;
  // (What's shared is for a page that hasn't heard yet; once told, what it was told holds: a tab
  // moved to another window, told to put its pane away, is shown again as it arrives there, before
  // what's shared has caught up.)
  let heard = false;
  const shared = () => (heard ? null : Services.cpmm.sharedData.get("Astrelle:Glass")?.get(docShell.browsingContext.browserId) ?? null);
  let layer = null, mover = null, pane = null, madeIn = null;
  let moves = [];
  let shape = ""; // its size and place, as last set
  let watching = null; // the document whose pinch-zoom is watched

  const remove = () => {
    for (const move of moves) move.cancel();
    moves = [];
    try {
      if (layer && madeIn === content.document) content.document.removeAnonymousContent(layer);
    } catch {}
    layer = mover = pane = madeIn = null;
    shape = "";
  };
  // Pinch-zoomed in, the layer zooms with the page and no longer lines up with the bar.
  const zoomedIn = () => (content.visualViewport?.scale ?? 1) > 1.001;
  // (`sliding`: it's about to slide, which leaves it where it ends.)
  const place = (sliding = false) => {
    const doc = content.document;
    if (doc && watching !== doc) {
      watching = doc;
      content.visualViewport?.addEventListener("resize", () => {
        if (watching === content.document && wanted && zoomedIn() === !!pane) refresh();
      });
    }
    if (!wanted || !doc?.insertAnonymousContent || zoomedIn()) {
      remove();
      return false;
    }
    try {
      if (madeIn !== doc || !pane) {
        remove();
        layer = doc.insertAnonymousContent();
        const holder = doc.createElementNS(NS, "div");
        mover = doc.createElementNS(NS, "div");
        pane = doc.createElementNS(NS, "div");
        mover.append(pane);
        holder.append(mover);
        layer.root.append(holder);
        madeIn = doc;
        shape = "";
      }
      // The page zoomed (Ctrl and +), its pixels are bigger than the window's: the pane is measured
      // in the window's, then scaled down to the page's. It slides in a holder of its own: Firefox
      // can't slide something blurring on the graphics card, only what it's in (by itself it moved
      // a frame behind the bar). It fades by itself, though: in a holder fading, it had nothing
      // under it to blur.
      // (Its shape the same as it waits for the bar, only its slide is set: the page drawn anew, as
      // the bar came in, held up a frame of its slide.)
      const { x, y, width, height, radius, blur, zoom, cut } = wanted;
      const clear = doc.documentElement.hasAttribute("aether-clear-glass");
      const now = JSON.stringify([x, y, width, height, radius, blur, zoom, cut, clear]);
      if (now !== shape) {
        shape = now;
        mover.parentNode.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;transform-origin:0 0;" +
          (zoom !== 1 ? `transform:scale(${1 / zoom})` : "");
        mover.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;pointer-events:none`;
        // (No further than the page goes: past its side there's nothing to blur, and with that blurred
        // in the glass was half see-through along it, the page's text sharp there.)
        const [top, right, bottom, left] = cut;
        pane.style.cssText = `position:absolute;inset:${top}px ${right}px ${bottom}px ${left}px;border-radius:${radius};${clear ? "" : `backdrop-filter:blur(${blur}px);`}pointer-events:none`;
        for (const [corner, off] of [["TopLeft", top || left], ["TopRight", top || right], ["BottomRight", bottom || right], ["BottomLeft", bottom || left]]) {
          if (off) pane.style[`border${corner}Radius`] = "0";
        }
      }
      if (!sliding) for (const { prop, value } of wanted.end ?? []) (prop === "opacity" ? pane : mover).style.setProperty(prop, value);
      return true;
    } catch {
      remove();
      return false;
    }
  };
  // The bar's slide, from the moment it started (by the clock all of Firefox shares), so wherever
  // the page is in it by the time it hears, it's where the bar is. Once it ends, it stays put there
  // (held a second longer as it ended: put to rest just then, the page was drawn again in the
  // slide's last frame; leaving, it's put away before that).
  const slide = list => {
    for (const move of moves) move.cancel();
    moves = (list ?? []).map(({ keyframes, delay, duration, easing, start }) => {
      const move = ("opacity" in keyframes[0] ? pane : mover).animate(keyframes, { delay, duration, easing, fill: "both", endDelay: 1000 });
      move.startTime = start - content.performance.timeOrigin;
      return move;
    });
    const these = moves;
    Promise.all(these.map(move => move.finished)).then(() => {
      if (moves !== these) return;
      for (const move of these) {
        try {
          move.commitStyles();
        } catch {}
        move.cancel();
      }
      moves = [];
    }, () => {});
  };
  // Said once it's drawn (the frame after the one it's in).
  const answer = () => {
    const id = wanted?.id;
    if (!pane) return sendAsyncMessage("Astrelle:Glass:shown", { id, ok: false });
    content.requestAnimationFrame(() => content.requestAnimationFrame(() => {
      if (wanted?.id === id) sendAsyncMessage("Astrelle:Glass:shown", { id, ok: !!pane });
    }));
  };
  const refresh = () => {
    place();
    answer();
  };

  addMessageListener("Astrelle:Glass:show", ({ data }) => {
    heard = true;
    wanted = data;
    // (A slide over already, as the bar's resting place hidden is given, is none: the pane is put
    // where it ends, at once. Slid there in a page whose clock wasn't running yet, a New Tab page
    // as the window starts, it stayed where the bar rests out, a blurred strip at the window's edge
    // with no sidebar there, till that page's clock ran.)
    const now = content.performance.timeOrigin + content.performance.now();
    const moves = (data.moves ?? []).some(({ start, delay, duration }) => start + delay + duration > now) ? data.moves : [];
    if (place(moves.length > 0)) {
      slide(moves);
      // Said at once: its slide is set to start with the bar's, drawn in this page's next frame.
      if (moves.length) sendAsyncMessage("Astrelle:Glass:sliding", { id: data.id });
    }
    answer();
  });
  addMessageListener("Astrelle:Glass:hide", () => {
    heard = true;
    wanted = null;
    remove();
  });
  // Another page in the tab while the bar is over it: it gets its pane too, as soon as it has
  // anything in it, before it's first drawn (Firefox draws a page early, well before it's all
  // there). (Kept for going back, a page puts its pane away, or it would be there when it came back.)
  for (const type of ["DOMDocElementInserted", "DOMContentLoaded", "pageshow"]) {
    addEventListener(type, event => {
      if (event.target !== content.document) return;
      wanted ??= shared();
      if (wanted && madeIn !== content.document) refresh();
    });
  }
  addEventListener("pagehide", event => {
    if (event.target === content.document) remove();
  });
}

let started = false;
// Where the panes are wanted (browserId → where, as last asked), for pages started afresh.
const placed = new Map();
// (Each browser's id as it was asked: gone, its tab closed, it has none to be let go of by.)
const ids = new WeakMap();
let sharing = false;
const share = () => {
  if (sharing) return;
  sharing = true;
  Promise.resolve().then(() => {
    sharing = false;
    Services.ppmm.sharedData.set(SHARED, new Map(placed));
    Services.ppmm.sharedData.flush();
  });
};
// The glass of the pages in this window: show(browser, place) puts a pane in a browser's page (with
// place.moves, the bar's slide to replay), hide(browser) takes it away, and answered(browser, {id,
// ok}) hears once a page has drawn it, or can't; sliding(browser, {id}), as soon as its slide is
// set (before it's drawn).
export function pageGlass(win, answered, sliding = () => {}) {
  if (!started) {
    started = true;
    Services.mm.loadFrameScript("data:application/javascript;charset=utf-8," + encodeURIComponent(`(${pageSide})();`), true);
  }
  win.messageManager.addMessageListener(MSG + "shown", ({ target, data }) => answered(target, data));
  win.messageManager.addMessageListener(MSG + "sliding", ({ target, data }) => sliding(target, data));
  return {
    show: (browser, place) => {
      // (Where its slide leaves it: kept, for a page made afresh meanwhile.)
      const end = place.moves.flatMap(({ keyframes }) => Object.entries(keyframes.at(-1))
        .filter(([prop]) => ["transform", "translate", "opacity"].includes(prop)).map(([prop, value]) => ({ prop, value })));
      browser.messageManager?.sendAsyncMessage(MSG + "show", { ...place, end });
      ids.set(browser, browser.browserId);
      placed.set(browser.browserId, { ...place, end, moves: [] });
      share();
    },
    hide: browser => {
      browser.messageManager?.sendAsyncMessage(MSG + "hide");
      if (placed.delete(ids.get(browser) ?? browser.browserId)) share();
    },
  };
}
