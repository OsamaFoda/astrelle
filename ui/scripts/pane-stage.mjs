// The stage a split view's pages change places on (scripts/split-view.mjs): as a page joins it, leaves
// it, or its panes are laid out anew, what moves is a picture of each page, in a frame whose edges go
// from where the pane was to where it'll be. The picture is cut off at the frame's edges, never
// stretched; the page as it is at its new size fades in over it on the way; and once the frames have
// arrived, the pages themselves, laid out there underneath meanwhile, take over in one frame.
//
// They move as things do that lie on one another: a page coming in is set down among the others,
// pushing them aside; one leaving sinks away as they close over it; one passing another is lifted over
// it, its shadow falling on it. Picked up by its grip, a page is in your hand: it goes where the mouse
// does (`pick`, `carry`, `drop`), while the others change places under it.
//
// (It was the pages themselves that moved: drawn anew on every frame, and, stretched to a pane's
// changing size, drawn wrong by Firefox, lines of text sliced into bands.)
//
// Moving, fading and stretching (a frame's sides, the same all along) only, on the graphics card,
// whatever the pages and the window are busy with; and little for it to draw: a page's picture once,
// cut off square, but for the two thin bands that have the frame's round corners.
//
// A picture takes a moment (a few hundredths of a second): meanwhile the panes are held as they were.
// Astrelle's own New Tab page, drawn in the window's process, is taken without its wallpaper, see-through,
// its cards' glass made anew here: it glides over the window's own wallpaper, as it's lined up with it.

import { spring } from "./tab-lens.mjs";

const XHTML = "http://www.w3.org/1999/xhtml";
export const STAGE = "aether-stage";
const FADE = 140; // ms: a page's new picture over its old one
const PATIENCE = 150; // ms: a page too busy to be drawn by then is just shown in its place
const OPENING = 200; // ms: a New Tab page not there by then comes as an empty pane
const NEW_TAB = /^chrome:\/\/aether\/content\/newtab\//;

// The pages' spring: settled (within 2%) after SETTLE ms, never passing its place. (On the tab
// highlight's livelier one, a whole page swung past its place and back, 7 px as two swapped, and
// looked as if it shook as it settled.) What's left of its way fades out over its last quarter, so
// it lands exactly in place.
const SETTLE = 330, DAMPING = 0.97;
export const TRAVEL = Math.round(SETTLE * 1.4);
const settled = (way, to) => t => {
  if (t >= TRAVEL) return to;
  const u = Math.max(0, (t / TRAVEL - 0.75) / 0.25);
  return to + (way(t)[0] - to) * (1 - u * u * (3 - 2 * u));
};
// As an easing, for a pane setting off from a standstill.
const calm = settled(spring(0, 0, 1, DAMPING, SETTLE), 1);
// How each lies as it moves, `q` how far it has come (0 to 1) and `b` how much it's on its way (0 at
// either end): its `size`, how much of it is `here`, how `dark` it is, and how `high`, by the shadow it
// throws on the others. Those that stay give way a little; one joining is set down beside them, or,
// between two, comes up from below as they part; one leaving sinks away, the others over it; of two
// that change places, one is lifted over the other. (Lifted, a page is a little smaller, not larger:
// it's as high as the window, whose edges would cut it off.)
const LIES = {
  stays: (q, b, much, covers) => ({ size: 1 - 0.035 * b * much, here: 1, dark: 0, high: covers ? b : 0 }),
  joins: q => ({ size: 0.95 + 0.05 * q, here: 1, dark: 0, high: 1 - q }),
  rises: q => ({ size: 0.86 + 0.14 * q, here: Math.min(1, 2 * q), dark: 0, high: 0 }),
  leaves: q => ({ size: 1 - 0.2 * q, here: 1 - q, dark: 0, high: 0 }),
  over: (q, b) => ({ size: 1 - 0.04 * b, here: 1, dark: 0, high: b }),
  under: (q, b) => ({ size: 1 - 0.1 * b, here: 1, dark: 0.22 * b, high: 0 }),
  // (Picked up by its grip; and let go of.)
  held: q => ({ size: 1 - 0.07 * q, here: 1, dark: 0, high: q }),
  lands: () => ({ size: 1, here: 1, dark: 0, high: 0 }),
};
export const CALM = `linear(${Array.from({ length: 41 }, (_, i) => +calm((i / 40) * TRAVEL).toFixed(4)).join(", ")})`;

// In a page: Firefox shows a page's scrollbars for a moment whenever its size changes, and they came up
// on every pane of a split view at each change, in the pictures too. They stay out of sight for as long
// as that lasts, or till you scroll. (Not scrollbars that are always there: those have room of their own.)
function pageSide() {
  const SHEET = "data:text/css," + encodeURIComponent(`@namespace url("http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul");
    @media (-moz-overlay-scrollbars) { scrollbar { opacity: 0 !important; transition: none !important; } }`);
  const TILL = ["wheel", "mousedown", "touchstart", "keydown"];
  let hushed = null;
  const over = event => {
    const { page, timer } = hushed;
    hushed = null;
    for (const name of TILL) removeEventListener(name, over, true);
    try {
      page.clearTimeout(timer);
      page.windowUtils.removeSheetUsingURIString(SHEET, page.windowUtils.AGENT_SHEET);
    } catch {} // (it has gone)
    // (Firefox doesn't style a scrollbar anew for that, only as it comes or goes: those of what you
    // scroll are made to, or they'd stay away for as long as you went on.)
    for (let el = event?.composedTarget; el; el = el.flattenedTreeParentNode) {
      if (el.nodeType !== 1) continue;
      for (const bar of InspectorUtils.getChildrenForNode(el, true, false)) {
        if (bar.localName !== "scrollbar" || !bar.hasAttribute("active")) continue;
        bar.removeAttribute("active");
        page.getComputedStyle(bar).opacity;
        bar.setAttribute("active", "true");
      }
    }
  };
  addMessageListener("Astrelle:Hush", () => {
    const page = content;
    if (hushed && hushed.page !== page) over();
    if (hushed) page.clearTimeout(hushed.timer);
    else {
      page.windowUtils.loadSheetUsingURIString(SHEET, page.windowUtils.AGENT_SHEET);
      for (const name of TILL) addEventListener(name, over, { capture: true, passive: true });
    }
    hushed = { page, timer: page.setTimeout(() => over(), 1700) };
  });
}
let listening = false;

const KEYS = ["x", "y", "w", "h"];
export const alike = (a, b, by = 1) => KEYS.every(k => Math.abs(a[k] - b[k]) < by);

// Where a page that's leaving goes, or one joining comes from: `box` its place among `here` (the
// panes' places, by tab), `there` the places without it. The panes that take its room push it out, as
// far as they come, or, with one on either side of it, close over it (`still`: it stays put itself).
// Null if none does.
export function pushed(box, here, there) {
  const overlap = (a, b, at, size) => Math.min(a[at] + a[size], b[at] + b[size]) - Math.max(a[at], b[at]);
  const cover = b => Math.max(0, overlap(b, box, "x", "w")) * Math.max(0, overlap(b, box, "y", "h"));
  // Those right beside it first; or else (across a corner) any wholly on one side of it.
  for (const direct of [true, false]) {
    const by = { left: 0, right: 0, top: 0, bottom: 0 }, stays = { left: false, right: false, top: false, bottom: false };
    let across = 0, down = 0;
    for (const [tab, a] of here) {
      const b = there.get(tab);
      if (!b || a === box) continue;
      const beside = overlap(a, box, "y", "h") > 1, above = overlap(a, box, "x", "w") > 1;
      const push = (side, amount, grows) => {
        stays[side] = true;
        if (!grows) return;
        if (Math.abs(amount) > Math.abs(by[side])) by[side] = amount;
        if (side === "left" || side === "right") across += cover(b) + 1;
        else down += cover(b) + 1;
      };
      if (beside || !direct) {
        const right = b.x + b.w - a.x - a.w, left = b.x - a.x;
        if (a.x + a.w <= box.x + 1) push("left", right, right > 1);
        else if (a.x >= box.x + box.w - 1) push("right", left, left < -1);
      }
      if (above || !direct) {
        const bottom = b.y + b.h - a.y - a.h, top = b.y - a.y;
        if (a.y + a.h <= box.y + 1) push("top", bottom, bottom > 1);
        else if (a.y >= box.y + box.h - 1) push("bottom", top, top < -1);
      }
    }
    if (!across && !down) continue;
    const out = { ...box, still: false };
    const along = (first, last, at, size) => {
      const a = by[first], b = by[last];
      if (!a && !b) return;
      if ((a && b) || (a && stays[last]) || (b && stays[first])) {
        out[at] += a;
        out[size] += b - a;
        out.still = true;
      } else {
        out[at] += a || b;
      }
    };
    // (Both ways only across a corner; else the way it's most covered from.)
    if (!direct || across >= down) along("left", "right", "x", "w");
    if (!direct || down > across) along("top", "bottom", "y", "h");
    return out;
  }
  return null;
}

export function paneStage(win) {
  const doc = win.document;
  const tabbox = doc.getElementById("tabbrowser-tabbox"), tabpanels = doc.getElementById("tabbrowser-tabpanels");
  const panelOf = tab => doc.getElementById(tab.linkedPanel);
  let stage = null; // {el, under, over}, while anything's on it: under every page their shadows, over those the pages
  let turn = 0; // which change it's showing
  let going = false; // whether there's one (its pictures may still be on their way)
  let forgotten = 0; // (held for a change that never came: let go of)
  let chosen = null; // the pane you're on, in its ring of the theme's colour
  if (!listening) {
    listening = true;
    Services.mm.loadFrameScript("data:application/javascript;charset=utf-8," + encodeURIComponent(`(${pageSide})();`), true);
  }
  const held = new Map(); // tab → {panel, box}, kept as it was
  const pictures = new Map(); // tab → its page's picture (a promise), as it was when the change began
  const frames = new Map(); // tab → its frame, on its way
  const waiting = []; // who waits for it all to be over
  let hand = null; // the page picked up by its grip: {tab, grab, to, by, track, frame, carriers, since}

  const div = (parent, className = "") => {
    const el = doc.createElementNS(XHTML, "div");
    if (className) el.className = className;
    parent.append(el);
    return el;
  };
  const px = (x, y) => `${x.toFixed(2)}px ${y.toFixed(2)}px`;
  // A box, or a place, on the screen's own pixels, as Firefox draws a page (of three side by side, the
  // third starts between two: its picture, drawn there, was a shade softer than the page itself).
  const onPixels = (v, from) => Math.round((v + from) * win.devicePixelRatio) / win.devicePixelRatio - from;
  const crisp = box => {
    const { left, top } = win.windowUtils.getBoundsWithoutFlushing(tabbox);
    const x = onPixels(box.x, left), y = onPixels(box.y, top);
    return { x, y, w: onPixels(box.x + box.w, left) - x, h: onPixels(box.y + box.h, top) - y };
  };

  // ----- Pictures ------------------------------------------------------------------------------
  // A canvas, of a picture handed to it whole. (One drawn into is composited by itself, as a page is,
  // and glass over it, compact mode's bar, blurs only what's in the window: what was under it
  // showed sharp.)
  const canvasOf = (bitmap, alpha = false) => {
    const canvas = doc.createElementNS(XHTML, "canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("bitmaprenderer", { alpha }).transferFromImageBitmap(bitmap);
    return canvas;
  };
  // What's along a picture's right side: row by row, the colour of the row above while there's any of
  // it among the row's last pixels (the page's ground, seen between letters), or else their middling
  // one, of whatever reaches that side.
  // (The very last pixel was drawn out into a dark bar wherever a letter was cut off.)
  const ALONG = 11, INTO = 40; // so many of the last so many px
  const sideOf = (drawn, width, height) => {
    const from = Math.max(0, width - 2 - Math.round(INTO * win.devicePixelRatio));
    const sheet = new win.OffscreenCanvas(ALONG, height).getContext("2d", { willReadFrequently: true });
    sheet.imageSmoothingEnabled = false;
    sheet.drawImage(drawn, from, 0, width - 2 - from, height, 0, 0, ALONG, height);
    const all = new Uint32Array(sheet.getImageData(0, 0, ALONG, height).data.buffer), side = new Uint32Array(height);
    const light = p => (p & 255) * 3 + ((p >> 8) & 255) * 6 + ((p >> 16) & 255);
    for (let y = 0, last = null; y < height; y++) {
      const row = all.subarray(y * ALONG, (y + 1) * ALONG);
      if (last === null || !row.includes(last)) last = [...row].sort((a, b) => light(a) - light(b))[ALONG >> 1];
      side[y] = last;
    }
    const pixels = new Uint8ClampedArray(side.buffer), column = new win.OffscreenCanvas(1, height);
    column.getContext("2d", { willReadFrequently: true }).putImageData(new win.ImageData(pixels, 1, height), 0, 0);
    return { edge: canvasOf(column.transferToImageBitmap()), ground: `rgb(${pixels.slice(-12, -9).join(", ")})` };
  };
  // A page's, as it's showing now, at the screen's own density: {canvas, x, y, w, h}, in the window's
  // pixels, from its pane's corner (a find bar may be over it); `edge`, a column of what's along its
  // right side, for the room beside it while its frame is wider than it is, and `ground`, that
  // column's last colour, for the room below.
  const take = async tab => {
    const browser = tab.linkedBrowser, global = browser?.browsingContext?.currentWindowGlobal;
    if (!global) return null;
    // (Its zoom as Firefox draws it, in whole 60ths of a px: 110% is 111%, on a screen of twice the
    // density, and its picture came out a hundredth too small.)
    const unit = Math.max(1, Math.round(60 / win.devicePixelRatio / (browser.fullZoom || 1)));
    const density = 60 / unit, zoom = density / win.devicePixelRatio;
    const at = win.windowUtils.getBoundsWithoutFlushing(browser), pane = win.windowUtils.getBoundsWithoutFlushing(panelOf(tab));
    const view = browser.isRemoteBrowser ? null : browser.contentWindow;
    const clear = !!view && NEW_TAB.test(browser.currentURI?.spec ?? "");
    let asked, cards = [];
    if (view) {
      const rect = new win.DOMRect(view.scrollX, view.scrollY, view.innerWidth, view.innerHeight);
      const page = view.document.documentElement;
      if (clear) {
        // (Drawn at once, before the page itself is again: nothing of this is ever seen.)
        browser.setAttribute("transparent", "true");
        page.setAttribute("aether-clear", "");
        cards = [...view.document.querySelectorAll(".glass")].filter(el => el.checkVisibility()).map(el => {
          const r = el.getBoundingClientRect(), style = view.getComputedStyle(el);
          return { x: r.x * zoom, y: r.y * zoom, w: r.width * zoom, h: r.height * zoom, radius: `${parseFloat(style.borderRadius) * zoom}px`, glass: style.backdropFilter };
        });
      }
      try {
        asked = global.drawSnapshot(rect, density, clear ? "rgba(0, 0, 0, 0)" : "white");
      } finally {
        if (clear) {
          browser.removeAttribute("transparent");
          page.removeAttribute("aether-clear");
        }
      }
    } else {
      asked = global.drawSnapshot(null, density, "white");
    }
    try {
      const drawn = await asked, { width, height } = drawn;
      const { edge, ground } = clear ? {} : sideOf(drawn, width, height);
      return { canvas: canvasOf(drawn, clear), edge, ground, x: onPixels(at.left, 0) - onPixels(pane.left, 0), y: onPixels(at.top, 0) - onPixels(pane.top, 0), w: width / win.devicePixelRatio, h: height / win.devicePixelRatio, clear, cards };
    } catch {
      return null; // (a page gone meanwhile, or that can't be drawn)
    }
  };
  // A New Tab page's still opening, once it's all there (ui/newtab/newtab.mjs says so), at the size it
  // has in its pane: a few hundredths of a second, as it's drawn with the window itself. Null if it's
  // another page, or takes too long: it's then shown as any page opening is.
  const takeOpening = async tab => {
    const browser = tab.linkedBrowser, there = () => browser.contentWindow?.aetherReady;
    if (!there()) {
      await new Promise(done => {
        browser.addEventListener("AstrelleNewTabReady", done, { once: true });
        win.setTimeout(done, 2 * OPENING);
        win.aetherWhenDrawn?.([browser], 2 * OPENING).then(() => NEW_TAB.test(browser.currentURI?.spec ?? "") || done());
      });
    }
    const picture = there() ? await take(tab) : null;
    return picture && { ...picture, whole: true };
  };
  // Some of its rows, `wide` px across, what's past its edges filled in as above: for a frame's bands.
  const rows = ({ canvas, edge, ground, w, h, clear }, top, bottom, wide) => {
    const density = canvas.width / w, part = new win.OffscreenCanvas(Math.round(wide * density), Math.max(1, Math.round((bottom - top) * density)));
    const context = part.getContext("2d", { willReadFrequently: true }), up = Math.round(top * density);
    if (ground) {
      context.fillStyle = ground;
      context.fillRect(0, 0, part.width, part.height);
    }
    // (From under the picture on: its last column, or row, may be empty, its size rounded up, and
    // showed as a dark hairline.)
    if (edge && part.width > canvas.width) context.drawImage(edge, 0, 0, 1, edge.height, canvas.width - 2, -up, part.width - canvas.width + 2, edge.height);
    context.drawImage(canvas, 0, -up);
    return canvasOf(part.transferToImageBitmap(), clear);
  };

  // ----- Frames --------------------------------------------------------------------------------
  // A pane's, on its way `from` one box `to` another (on the page area, in px), setting off at
  // `speed` (px a ms) if it was moving, all its parts by one `clock`. Every part goes from one place
  // to another as the frame's box does, by itself: nothing in between is ever laid out.
  const REACH = 48; // px round a frame its shadow may reach
  const LINE = 2; // px inside it, of its line
  const LENGTH = 100; // px of a side, to be stretched
  const makeFrame = ({ tab, from, to, speed = null, lay = null, role = "stays", covers = false, glow = 0, level = 1, leaves = false, joins = false, grab = null, on = stage }, clock) => {
    const ways = Object.fromEntries(KEYS.map(k => [k, settled(spring(from[k], speed?.[k] ?? 0, to[k], DAMPING, SETTLE), to[k])]));
    const boxAt = t => Object.fromEntries(KEYS.map(k => [k, ways[k](t)]));
    // (On its way already, however it lay then goes over into this.)
    const much = Math.min(1, Math.max(...KEYS.map(k => Math.abs(to[k] - from[k]))) / 120), lie = q => LIES[role](q, 4 * q * (1 - q), much, covers);
    const start = lie(0), lieAt = t => {
      const q = calm(Math.max(t, 0)), now = lie(q);
      return Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v + ((lay ?? start)[k] - start[k]) * (1 - q)]));
    };
    const round = parseFloat(win.getComputedStyle(tabpanels).getPropertyValue("--aether-radius")) || 0;
    const corner = REACH + round;
    // (From a standstill, all on one curve: two places and an easing. Moving, each way has its own,
    // and one closing to nothing stops short: a place every 8 ms.)
    const steps = Math.round(TRAVEL / 8), dense = !!speed || [from, to].some(b => Math.min(b.w, b.h) < 2 * corner);
    const boxes = dense ? Array.from({ length: steps + 1 }, (_, i) => boxAt((TRAVEL * i) / steps)) : [from, to];
    const W = Math.max(...boxes.map(b => b.w)), H = Math.max(...boxes.map(b => b.h));
    const el = div(on.over, "aether-frame"), under = div(on.under, "aether-frame");
    el.style.zIndex = level;
    el.setAttribute("aether-frame-of", tab.linkedPanel);
    const frame = { tab, boxAt, lieAt, els: [el, under], clock, leaves, lit: null, rings: [], picture: null, shown: [], animations: [] };
    const run = (part, keyframes, timing) => frame.animations.push(clock.run(part.animate(keyframes, { id: STAGE, fill: "both", ...timing })));
    // A part w by h, where `place` says for each box the frame has; and `scale`, how much it's stretched.
    const put = (part, w, h, place, scale = null) => {
      Object.assign(part.style, { width: `${w}px`, height: `${h}px` });
      for (const [prop, at] of [["translate", boxes.map(b => px(...place(b)))], ["scale", scale && boxes.map(b => scale(b).map(v => Math.max(v, 0).toFixed(5)).join(" "))]]) {
        if (!at) continue;
        if (at.every(v => v === at[0])) part.style[prop] = at[0];
        else run(part, at.map(v => ({ [prop]: v })), { duration: TRAVEL, easing: dense ? "linear" : CALM });
      }
      return part;
    };
    // All of it larger or smaller, about its middle; one joining from a side, about the edge it pushes
    // the others with, so that the gap between them stays as it is.
    const lies = Array.from({ length: steps + 1 }, (_, i) => lieAt((TRAVEL * i) / steps));
    const clamped = v => Math.min(1, Math.max(0, v)).toFixed(4);
    const lying = (part, prop, value) => {
      const at = lies.map(value);
      if (at.every(v => v === at[0])) part.style[prop] = at[0];
      else run(part, at.map(v => ({ [prop]: v })), { duration: TRAVEL, easing: "linear" });
    };
    const lead = (a, b) => (role !== "joins" || Math.abs(a - b) < 1 ? 0.5 : a > b ? 0 : 1);
    const about = lies.map((_, i) => {
      if (grab) return grab;
      const b = boxAt((TRAVEL * i) / steps);
      return [b.x + b.w * lead(from.x, to.x), b.y + b.h * lead(from.y, to.y)];
    });
    // (Lifted, it throws a shadow: on whatever it passes over; or, one that stays, only on those it
    // closes over, not on the others beside it.)
    const high = lies.some(l => l.high > 0.01) ? div(role === "stays" ? stage.over : el, "aether-frame-high") : null;
    if (role === "stays" && high) {
      high.style.zIndex = 1;
      frame.els.push(high);
    }
    for (const part of [el, under, ...(role === "stays" && high ? [high] : [])]) {
      if (lies.every(l => l.size === 1)) break;
      lying(part, "scale", l => l.size.toFixed(5));
      lying(part, "translate", (l, i) => px(...about[i].map(at => (1 - l.size) * at)));
    }

    // What's in it, cut off at its edges: by two clips, one in the other, one anchored to its left
    // and one to its right, moving with them; in them, what it's cut out of moves back by as much, so
    // it stays put as they pass over it. In three parts: a band as high as its corners are round at
    // its top and at its bottom, with those corners, and all that's between, cut off square. (Round
    // corners on a clip that moves cost the graphics card as much as drawing what's in it again, at
    // each: on the whole of a page, twice what the pages themselves had cost.)
    const grounds = [];
    const cut = (name, h, y, origin) => {
      const left = put(div(el, `aether-frame-clip ${name} left`), W, h, b => [b.x, b.y + y(b)]);
      const right = put(div(left, `aether-frame-clip ${name} right`), W, h, b => [b.w - W, origin.clip?.(b) ?? 0]);
      if (high && role !== "stays") grounds.push(div(right, "aether-frame-ground"));
      const inside = put(div(right), 0, 0, b => [W - b.w, -y(b) - (origin.clip?.(b) ?? 0)]);
      if (lies.some(l => l.dark)) lying(div(right, "aether-frame-dark"), "opacity", l => Math.max(0, l.dark).toFixed(4));
      return inside;
    };
    const bands = round && H > 2 * round;
    // (What's between reaches a pixel under each band: larger or smaller, the two would part by a hair.)
    const body = cut("body", bands ? H - 2 * round + 2 : H, () => (bands ? round - 1 : 0), { clip: b => b.h - H });
    const top = bands ? cut("top", round, () => 0, {}) : null;
    const bottom = bands ? cut("bottom", round, b => b.h - round, {}) : null;

    // Its shadow and its line: a piece at each corner, and between them a length of each side,
    // stretched to what there is (it's the same all along). Under every page, or they'd fall on the
    // ones beside it.
    const size = 4 * corner, inner = b => [b.w - 2 * corner, b.h - 2 * corner];
    const box = REACH + corner, thick = REACH + LINE, far = corner - size, middle = -(size - LENGTH) / 2;
    const pieces = [
      [box, box, b => [b.x - REACH, b.y - REACH], [REACH, REACH]],
      [box, box, b => [b.x + b.w - corner, b.y - REACH], [far, REACH]],
      [box, box, b => [b.x + b.w - corner, b.y + b.h - corner], [far, far]],
      [box, box, b => [b.x - REACH, b.y + b.h - corner], [REACH, far]],
      [LENGTH, thick, b => [b.x + corner, b.y - REACH], [middle, REACH], b => [inner(b)[0] / LENGTH, 1]],
      [LENGTH, thick, b => [b.x + corner, b.y + b.h - LINE], [middle, LINE - size], b => [inner(b)[0] / LENGTH, 1]],
      [thick, LENGTH, b => [b.x - REACH, b.y + corner], [REACH, middle], b => [1, inner(b)[1] / LENGTH]],
      [thick, LENGTH, b => [b.x + b.w - LINE, b.y + corner], [LINE - size, middle], b => [1, inner(b)[1] / LENGTH]],
    ];
    const surround = (where, fading) => {
      // (As one: faded piece by piece, a hairline showed where two meet.)
      if (fading) lying(where, "opacity", fading);
      for (const [w, h, place, [x, y], scale] of pieces) {
        const piece = put(div(where, "aether-frame-piece"), w, h, place, scale), edges = div(piece, "aether-frame-edges");
        Object.assign(edges.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
        const ring = div(edges, "aether-frame-ring");
        ring.style.opacity = glow;
        frame.rings.push(ring);
      }
    };
    // (One leaving takes its shadow with it, off the sidebar beside the pages.)
    surround(under, leaves ? l => clamped(l.here) : joins ? (l, i) => clamped(i / steps) : null);
    // (Lifted, and the same size all the way: its shadow whole, moving with it. In pieces, larger or
    // smaller as it is, a hairline showed on the others where two of them meet.)
    if (high && boxes.every(b => b.w === W && b.h === H)) {
      const edges = div(put(div(high), W, H, b => [b.x, b.y]), "aether-frame-edges"), ring = div(edges, "aether-frame-ring");
      edges.style.inset = 0;
      ring.style.opacity = glow;
      frame.rings.push(ring);
      lying(high, "opacity", l => clamped(l.high));
    } else if (high) surround(high, l => clamped(l.high));
    // The pane you're on, or not any more: its ring fades in, or out, from what it is now.
    frame.glow = () => (frame.lit === null ? glow : +win.getComputedStyle(frame.rings[0]).opacity);
    frame.light = on => {
      if (on === frame.lit) return;
      const now = frame.glow(), then = on ? 1 : 0;
      frame.lit = on;
      if (now !== then) for (const ring of frame.rings) frame.animations.push(ring.animate({ opacity: [now, then] }, { id: STAGE, duration: 200, easing: "ease", fill: "both" }));
    };

    // A picture of its page in it, at its top left corner (a New Tab page's in its middle, as it's
    // laid out).
    frame.show = (picture, fadeIn = false) => {
      frame.picture = picture;
      if (picture.clear) together(true);
      // (See-through itself: lifted over another, it has the wallpaper's colour behind it.)
      for (const ground of picture.clear ? grounds.splice(0) : []) {
        ground.style.display = "block";
        lying(ground, "opacity", l => clamped(role === "joins" ? l.high : 3 * l.high));
      }
      const at = b => [picture.x + (picture.clear ? (b.w - picture.w) / 2 : 0), picture.y];
      const parts = [];
      const add = (part, w, h, x = 0, y = 0, where = body) => {
        where.append(part);
        parts.push(put(part, w, h, b => [at(b)[0] + x, at(b)[1] + y]));
      };
      for (const { x, y, w, h, radius, glass } of picture.cards) {
        const card = doc.createElementNS(XHTML, "div");
        Object.assign(card.style, { borderRadius: radius, backdropFilter: glass });
        add(card, w, h, x, y);
      }
      const wide = Math.max(W - picture.x, picture.w);
      if (picture.ground && !fadeIn && picture.y + picture.h < H - 0.5) {
        const below = doc.createElementNS(XHTML, "div");
        below.style.background = picture.ground;
        add(below, wide, H - picture.y - picture.h + 1, 0, picture.h - 1);
      }
      if (picture.edge && wide > picture.w + 0.5) add(picture.edge, wide - picture.w + 1, picture.h, picture.w - 1);
      add(picture.canvas, picture.w, picture.h);
      if (bands) {
        for (const [where, y] of [[top, () => 0], [bottom, b => b.h - round]]) {
          // (The rows it shows on its way.)
          const seen = boxes.map(b => y(b) - at(b)[1]), first = Math.floor(Math.min(...seen)), last = Math.ceil(Math.max(...seen)) + round;
          add(rows(picture, first, last, wide), wide, last - first, 0, first, where);
        }
      }
      if (fadeIn) {
        const timing = { duration: FADE, easing: "ease-in-out", id: STAGE, fill: "both" };
        frame.fading = Promise.allSettled([
          ...parts.map(part => part.animate({ opacity: [0, 1] }, timing).finished),
          // (See-through itself, it doesn't hide the old one: that one fades out as it comes.)
          ...(picture.clear ? frame.shown.flat().map(part => part.animate({ opacity: [1, 0] }, timing).finished) : []),
        ]);
      } else if (lies.some(l => l.here < 1)) {
        // (As one, or a line would show where its parts overlap; but each part of a New Tab page by
        // itself: its glass would have nothing to blur.)
        for (const part of picture.clear ? parts : [el]) lying(part, "opacity", l => clamped(l.here));
      }
      frame.shown.push(parts);
    };
    return frame;
  };
  const remove = frame => {
    for (const animation of frame.animations) animation.cancel();
    for (const el of frame.els) el.remove();
  };
  // Picked up, a page follows the pointer `by` so much, on two carriers of its own (over the others, and
  // for its shadow under them). It had a moment to be drawn first: it catches up with the pointer.
  const CATCH = 140;
  const follow = () => {
    if (!hand?.frame) return;
    hand.asked = 0;
    const p = Math.min(1, (doc.timeline.currentTime - hand.since) / CATCH), much = p * p * (3 - 2 * p);
    hand.by = hand.to.map(v => v * much);
    for (const el of hand.carriers) el.style.translate = px(...hand.by);
    if (p < 1) hand.asked = win.requestAnimationFrame(follow);
  };
  const carry = (x, y) => {
    if (!hand) return;
    hand.to = [x, y];
    hand.track = [...hand.track.filter(([t]) => t > win.performance.now() - 70), [win.performance.now(), x, y]];
    if (hand.frame) hand.asked ||= win.requestAnimationFrame(follow);
  };
  // Where the page in your hand is seen, as a pane on its way there: it's let go of.
  const letFall = () => {
    const { frame, grab, by, track } = hand;
    hand = null;
    const box = frame.boxAt(0), lay = frame.lieAt(doc.timeline.currentTime - (frame.clock.start ?? doc.timeline.currentTime));
    const [first, last] = [track[0], track.at(-1)], took = last ? Math.max(8, win.performance.now() - first[0]) : 1;
    const [x, y] = ["w", "h"].map((k, i) => grab[i] + lay.size * (box["xy"[i]] + box[k] / 2 - grab[i]) + by[i] - box[k] / 2);
    const [vx, vy] = [1, 2].map(i => (last ? Math.max(-2.5, Math.min(2.5, (last[i] - first[i]) / took)) : 0));
    return { box: { ...box, x, y }, speed: { x: vx, y: vy, w: 0, h: 0 }, lay };
  };
  // Where a pane on its way is now, and how fast it's going there.
  const where = tab => {
    const frame = frames.get(tab);
    if (!frame) return held.has(tab) ? { box: held.get(tab).box, speed: null, lay: null } : null;
    const t = frame.clock.start === null ? 0 : doc.timeline.currentTime - frame.clock.start;
    const box = frame.boxAt(Math.max(t, 0)), lay = frame.lieAt(t);
    if (t <= 0 || t >= TRAVEL) return { box, speed: null, lay };
    const a = frame.boxAt(Math.max(t - 1, 0)), b = frame.boxAt(t + 1), per = t + 1 - Math.max(t - 1, 0);
    return { box, speed: Object.fromEntries(KEYS.map(k => [k, (b[k] - a[k]) / per])), lay };
  };

  // ----- Panes, held and hidden ----------------------------------------------------------------
  // As it is, in `box`, while a picture of its page is taken, whatever's made of it meanwhile. (The
  // picture's asked for first: laid out anew before it, the page would be in it as it's to be.)
  const hold = (tab, box) => {
    const panel = panelOf(tab);
    if (!panel || held.has(tab) || frames.has(tab)) return;
    if (!pictures.has(tab)) pictures.set(tab, take(tab));
    held.set(tab, { panel, box });
    win.clearTimeout(forgotten);
    forgotten = win.setTimeout(() => !going && end(), 600);
    for (const k of KEYS) panel.style.setProperty(`--aether-held-${k}`, `${box[k]}px`);
    panel.classList.add("aether-held");
  };
  const letGo = () => {
    win.clearTimeout(forgotten);
    for (const { panel } of held.values()) {
      panel.classList.remove("aether-held");
      for (const k of KEYS) panel.style.removeProperty(`--aether-held-${k}`);
    }
    held.clear();
  };
  // Under the stage, a page is laid out and draws itself as ever, unseen (styles/aether.css): it isn't
  // told, and it's there at once as the stage goes.
  const hide = tab => panelOf(tab)?.classList.add("aether-unseen");
  const show = tab => panelOf(tab)?.classList.remove("aether-unseen");

  // ----- A change ------------------------------------------------------------------------------
  // (And what goes along with it elsewhere, in the tab list: it sets off with the pages.)
  const besides = [];
  const setOff = at => {
    for (const animation of besides.splice(0)) if (animation.playState === "paused") animation.startTime = at;
  };
  const along = animation => {
    if (!going) return;
    animation.pause();
    besides.push(animation);
  };
  // What's moving on the stage starts as one: on the frame after the one it's first drawn in, or,
  // on its way already, at once (stopping, it would stumble).
  const newClock = atOnce => {
    const clock = { start: atOnce ? doc.timeline.currentTime : null, all: [] };
    clock.run = animation => {
      clock.all.push(animation);
      if (clock.start === null) animation.pause();
      else animation.startTime = clock.start;
      return animation;
    };
    clock.drawn = new Promise(done => win.requestAnimationFrame(() => win.requestAnimationFrame(() => {
      if (clock.start === null) {
        clock.start = doc.timeline.currentTime;
        for (const animation of clock.all) if (animation.playState === "paused") animation.startTime = clock.start;
      }
      setOff(clock.start);
      done();
    })));
    clock.over = clock.drawn.then(() => new Promise(done => win.setTimeout(done, TRAVEL)));
    return clock;
  };
  const makeStage = () => {
    const el = div(tabbox);
    el.id = STAGE;
    // At its bottom, a canvas drawn into, nothing in it to see: composited by itself (as above), it
    // parts what's over it from the window under it, whose wallpaper isn't drawn again on every frame
    // then (half the graphics card's work, as the theme's is several gradients the window's size).
    const apart = doc.createElementNS(XHTML, "canvas"), context = apart.getContext("2d");
    apart.width = apart.height = 1;
    context.fillRect(0, 0, 1, 1);
    context.clearRect(0, 0, 1, 1);
    el.append(apart);
    stage = { el, under: div(el, "aether-stage-under"), over: div(el, "aether-stage-over") };
    tabpanels.setAttribute("aether-stage", "");
    win.aetherStageGlass?.(el);
  };
  // (Not with a New Tab page on it: its cards' glass has that wallpaper to blur.)
  const together = on => stage?.el.toggleAttribute("aether-together", on);
  // Whether two panes' ways cross (two swapped, or laid out another way).
  const meet = (one, other) => {
    const at = ({ from, to }, p) => Object.fromEntries(KEYS.map(k => [k, from[k] + (to[k] - from[k]) * p]));
    return [0.25, 0.5, 0.75].some(p => {
      const a = at(one, p), b = at(other, p);
      return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 8 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 8;
    });
  };
  // What each does on its way: of two that cross, the one drawn over the other is lifted.
  const roleOf = (move, moves) => {
    if (move.role) return move.role;
    if (move.leaves) return "leaves";
    if (move.joins) return "joins";
    const mine = moves.indexOf(move), crossed = moves.filter(other => other !== move && !other.leaves && !other.joins && meet(move, other));
    if (!crossed.length) return "stays";
    return crossed.some(other => other.level > move.level || (other.level === move.level && moves.indexOf(other) > mine)) ? "under" : "over";
  };
  // Everything there is, on its way: `moves`, the panes ({tab, from, to}, and how), each staying,
  // leaving (`leaves`) or new to the split view (`joins`: nothing waits for it, but a New Tab page
  // opening, there in a moment; till there's a picture of its page it comes as an empty pane, and the
  // page fades in on the way). `up` is called as they're
  // all on the stage. Resolves once they've arrived and the pages have taken over (or something else has).
  const go = async (moves, up = () => {}) => {
    const mine = ++turn;
    going = true;
    // (The page in your hand stays there, whatever the others do; closed, it sinks away there.)
    const inHand = move => hand?.tab === move.tab;
    if (hand?.frame && !moves.some(move => inHand(move) && !move.leaves)) {
      const { tab } = hand, at = letFall();
      moves = moves.map(move => (move.tab === tab ? { ...move, at, to: at.box } : move));
    }
    const coming = moves.filter(move => move.joins), here = moves.filter(move => !move.joins);
    // (A page joining has been told its new size by now: open already, it can be drawn so at once,
    // long before it says it has drawn itself.)
    const early = new Map(), opening = [];
    for (const { tab } of coming) {
      hide(tab);
      const opens = tab.hasAttribute("busy") && !tab.linkedBrowser.isRemoteBrowser;
      if (!pictures.has(tab) && (opens || !tab.hasAttribute("busy"))) pictures.set(tab, opens ? takeOpening(tab) : take(tab));
      const taken = pictures.get(tab)?.then(picture => picture && early.set(tab, picture));
      if (opens) opening.push(taken);
    }
    const enough = opening.length && new Promise(done => win.setTimeout(done, OPENING));
    const late = new Promise(done => win.setTimeout(done, PATIENCE, null));
    const ready = new Map(await Promise.all(here.map(async ({ tab }) => [tab, frames.get(tab)?.picture ?? await Promise.race([pictures.get(tab), late])])));
    if (opening.length) await Promise.race([Promise.all(opening), enough]);
    if (mine !== turn) return;
    up();
    const before = new Map(here.map(move => [move.tab, move.at ?? where(move.tab)]));
    const clock = newClock([...before.values()].some(now => now?.speed));
    const old = new Map(frames);
    if (!stage) makeStage();
    together([...ready.values()].some(picture => picture?.clear));
    for (const move of moves) {
      const { tab } = move, now = before.get(tab), picture = ready.get(tab) ?? early.get(tab);
      if (inHand(move)) continue;
      frames.delete(tab);
      // (One that couldn't be drawn is just in its place, or gone.)
      if (!move.joins && !picture && !old.has(tab)) {
        show(tab);
        continue;
      }
      hide(tab);
      const frame = makeFrame({ ...move, from: now?.speed ? now.box : crisp(now?.box ?? move.from), to: crisp(move.to), speed: now?.speed, lay: now?.lay, glow: old.get(tab)?.glow() ?? (move.lit ? 1 : 0), role: roleOf(move, moves), covers: moves.some(other => (other.leaves || other.role === "rises") && meet(move, other)) }, clock);
      if (picture) frame.show(picture);
      frame.light(tab === chosen);
      frames.set(tab, frame);
    }
    // (One leaving already, as another change comes, carries on.)
    for (const [tab, frame] of old) if (frames.get(tab) !== frame || !(frame.leaves || frame === hand?.frame)) remove(frame);
    // The pages themselves go to their new places only once their pictures are on the screen: told
    // of its new size, a page draws itself anew on its own, and it was seen so for a frame, in its old
    // place, before the window had drawn the pictures over it.
    await clock.drawn;
    if (mine !== turn) return;
    for (const { tab, leaves } of moves) if (!leaves) tab.linkedBrowser.messageManager?.sendAsyncMessage("Astrelle:Hush");
    letGo();
    for (const { tab, leaves } of moves) panelOf(tab)?.classList.toggle("aether-gone", !!leaves);
    tabpanels.getBoundingClientRect();
    win.dispatchEvent(new win.CustomEvent("AstrelleSplitPanesMoved"));
    // At their new sizes, underneath, each fades in over its picture as it's ready.
    const redrawn = moves.map(async ({ tab, to, leaves, joins }) => {
      const frame = frames.get(tab);
      if (!frame || leaves || frame === hand?.frame) return;
      const first = joins && !frame.picture && await pictures.get(tab);
      if (first && mine === turn) frame.show(first, doc.timeline.currentTime - clock.start > 50);
      const was = frame.picture;
      const browser = win.windowUtils.getBoundsWithoutFlushing(tab.linkedBrowser);
      if (was && (!joins || was.whole) && Math.abs(was.w - browser.width) < 2 && Math.abs(was.h - browser.height) < 2) return;
      await win.aetherWhenDrawn?.([tab.linkedBrowser], 1000);
      const picture = mine === turn ? await take(tab) : null;
      if (mine !== turn || !picture) return;
      frame.show(picture, !!was || doc.timeline.currentTime - clock.start > 50);
      await frame.fading;
    });
    const moving = clock.all.map(animation => animation.finished);
    await Promise.race([Promise.allSettled([...moving, ...redrawn]), clock.over.then(() => new Promise(done => win.setTimeout(done, 400)))]);
    // (And with the bar's own glass on them, in compact mode.)
    if (mine === turn) await win.aetherGlassDrawn?.(moves.filter(move => !move.leaves).map(({ tab }) => tab.linkedBrowser));
    // (Once they've been seen there: what moves is drawn a frame late, and the pages took over from
    // pictures a pixel or two short of their places.)
    if (mine === turn) await new Promise(done => win.requestAnimationFrame(() => win.requestAnimationFrame(done)));
    if (mine === turn && !hand) end();
  };
  // One of the panes (at `places`) picked up at `grab`, on the page area: all of them go on the stage,
  // where they are, that one lifted over the others. False if they can't.
  const pick = async (tab, places, grab) => {
    end();
    const mine = ++turn;
    going = true;
    hand = { tab, grab, to: [0, 0], by: [0, 0], track: [], frame: null };
    for (const [each, place] of places) hold(each, place);
    const late = new Promise(done => win.setTimeout(done, PATIENCE, null));
    const ready = await Promise.all([...places.keys()].map(each => Promise.race([pictures.get(each), late])));
    if (mine !== turn) return false;
    if (!ready.every(Boolean)) return end(), false;
    makeStage();
    together(ready.some(picture => picture.clear));
    const clock = newClock(false), carriers = [div(stage.over, "aether-carrier"), div(stage.under, "aether-carrier")];
    [...places].forEach(([each, place], i) => {
      hide(each);
      const box = crisp(place), mineToo = each === tab;
      const frame = makeFrame({ tab: each, from: box, to: box, role: mineToo ? "held" : "stays", level: 2, glow: each === chosen ? 1 : 0, ...(mineToo && { grab, on: { over: carriers[0], under: carriers[1] } }) }, clock);
      frame.show(ready[i]);
      frame.light(each === chosen);
      frames.set(each, frame);
      if (mineToo) frame.els.push(...carriers);
    });
    await clock.drawn;
    if (mine !== turn) return false;
    letGo();
    Object.assign(hand, { frame: frames.get(tab), carriers, since: doc.timeline.currentTime });
    follow();
    return true;
  };
  // Let go of: it lands in its place among the panes (`moves`), from where it is, as it was moving.
  const drop = moves => {
    if (!hand?.frame) return end();
    const { tab } = hand, at = letFall();
    return go(moves.map(move => (move.tab === tab ? { ...move, at, role: "lands", level: 5 } : move)));
  };
  // Over, at once: the pages are in their places.
  const end = () => {
    turn++;
    going = false;
    hand = null;
    setOff(doc.timeline.currentTime);
    letGo();
    for (const frame of frames.values()) remove(frame);
    frames.clear();
    pictures.clear();
    const unseen = tabpanels.querySelectorAll(":scope > :is(.aether-gone, .aether-unseen)");
    for (const panel of unseen) panel.classList.remove("aether-gone", "aether-unseen");
    // (Shown before the stage is off, or they'd fade in: styles/aether.css.)
    for (const panel of unseen) win.getComputedStyle(panel).opacity;
    tabpanels.removeAttribute("aether-stage");
    win.aetherStageGlass?.(null);
    stage?.el.remove();
    stage = null;
    for (const done of waiting.splice(0)) done();
  };

  // The pane you're on (none, with one page): it's the one in the ring from now on.
  const light = tab => {
    chosen = tab;
    for (const frame of frames.values()) frame.light(frame.tab === tab);
  };

  return {
    hold, go, end, light, pick, carry, drop, along,
    // Whether you have one in your hand, off the page.
    get holding() { return !!hand?.frame; },
    // Whether anything's on it, or held for it; and whether that's on its way.
    get busy() { return going || !!stage || held.size > 0; },
    get going() { return going; },
    // Once it's all over (at once, if nothing's on it).
    over: () => new Promise(done => (going || stage || held.size ? waiting.push(done) : done())),
    // This page's frame, if it's on it.
    on: tab => frames.get(tab),
  };
}
