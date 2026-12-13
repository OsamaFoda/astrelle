// Media controls in the sidebar, like Zen's: while audio or video plays in another tab (YouTube,
// music), a glass card under the tabs shows what's playing, with play/pause, previous and next
// (when the site offers them), mute, and the way back to its tab. It goes when you're on that tab,
// when the media ends or its tab closes, or with ✕, which pauses it too (until that tab plays
// again). Several tabs playing (YouTube and YouTube Music, say) have a card each, the one you heard
// last on top, up to MOST of them.
//
// It asks Firefox's media controller (the one behind the keyboard's media keys and the desktop's
// media panel): what's playing (the site's track details, or its tab's title and icon), whether
// it's playing, where it is, and which buttons the site supports. Tabs down the side only.

import { tr } from "./l10n.mjs";
import { SPRING } from "./tab-lens.mjs";
import { SPRING_TIME } from "./motion.mjs";

const VERTICAL_TABS = "sidebar.verticalTabs";
const MOST = 3;
const CONTROLLER_EVENTS = ["activated", "deactivated", "metadatachange", "playbackstatechange", "positionstatechange", "supportedkeyschange"];

export function init(win) {
  const doc = win.document;
  const { gBrowser } = win;
  const main = doc.querySelector("sidebar-main");
  if (!main) return;

  const html = (tag, className, parent) => {
    const el = doc.createElement(tag);
    if (className) el.className = className;
    parent?.append(el);
    return el;
  };
  const controllerOf = tab => {
    try {
      return tab.linkedBrowser?.browsingContext?.mediaController ?? null;
    } catch {
      return null;
    }
  };

  // Where each tab's media is, as its site last said (sites say so when it starts, seeks or
  // pauses, not all the time): kept for every tab from the start, so its card has it when it
  // comes out later.
  const positions = new WeakMap(); // controller -> { duration, playbackRate, position, at, playing }
  const watched = new WeakSet();
  const watch = tab => {
    const c = controllerOf(tab);
    if (!c || watched.has(c)) return;
    watched.add(c);
    c.addEventListener("positionstatechange", e => {
      positions.set(c, { duration: e.duration, playbackRate: e.playbackRate, position: e.position, at: win.performance.now(), playing: c.isPlaying });
    });
    c.addEventListener("playbackstatechange", () => {
      // Carry the time it played into the position, before it stops or starts again.
      const p = positions.get(c);
      if (!p) return;
      if (p.playing) p.position = Math.min(p.position + ((win.performance.now() - p.at) / 1000) * (p.playbackRate || 1), p.duration);
      p.at = win.performance.now();
      p.playing = c.isPlaying;
    });
  };

  // The tabs that played most recently first, so the cards show the ones you last heard.
  let recent = [];
  const dismissed = new WeakSet(); // closed with ✕, until they play again
  const playedNow = tab => {
    recent = [tab, ...recent.filter(t => t !== tab && t.isConnected)];
    dismissed.delete(tab);
  };
  for (const tab of gBrowser.tabs) {
    watch(tab);
    if (tab.soundPlaying) playedNow(tab);
  }

  // Which tabs: ones with media that aren't on screen (the tab you're on, or a pane of the split
  // view you're on), nor the one whose video is playing in the video dock (scripts/video-dock.mjs:
  // it has its controls), the last heard first.
  function choose() {
    if (!Services.prefs.getBoolPref(VERTICAL_TABS, false)) return [];
    const docked = win.aetherVideoDock?.browser;
    const onScreen = new Set(gBrowser.selectedTab?.splitview?.tabs ?? [gBrowser.selectedTab]);
    return recent.filter(tab => tab.isConnected && !onScreen.has(tab) && !dismissed.has(tab) && tab.linkedBrowser !== docked
      && !justLeft.has(tab) && controllerOf(tab)?.isActive).slice(0, MOST);
  }
  win.addEventListener("AetherVideoDock", () => update());

  const cards = new Map(); // tab -> its card

  // Moves the other cards' places at once (`change`: a card shown or gone), and glides each from
  // where it was, added to any glide it's already in.
  function glideOthers(change, duration, except) {
    const before = new Map([...main.querySelectorAll(".aether-media")].filter(el => el !== except && !el.hidden)
      .map(el => [el, el.getBoundingClientRect().top]));
    change();
    for (const [el, top] of before) {
      if (!el.isConnected || el.hidden) continue;
      const dy = top - el.getBoundingClientRect().top;
      if (Math.abs(dy) >= 1) el.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], { duration, easing: SPRING, composite: "add" });
    }
  }
  // Room under the cards for the workspaces' row (styles/aether.css), always after them.
  const room = html("div", "aether-media-room");
  room.setAttribute("slot", "tabstrip");
  main.append(room);
  function update() {
    const wanted = choose();
    for (const [tab, card] of cards) {
      if (!wanted.includes(tab)) card.leave();
    }
    // A new one comes in above the others (the last heard on top); the others stay where they are,
    // and one going stays in its place as it goes.
    for (const tab of wanted) {
      let card = cards.get(tab);
      if (!card || card.leaving) {
        card?.drop();
        card = makeCard(tab);
        cards.set(tab, card);
        main.insertBefore(card.element, main.querySelector(".aether-media:not([aether-leaving])") ?? room);
      }
      card.refresh();
      card.come();
    }
    // (Only if it's not already last: moved, even where it was, the sidebar is laid out again, and
    // this runs on every tab switch.)
    if (main.lastElementChild !== room) main.append(room);
  }

  function makeCard(tab) {
    // In the sidebar's slot for the tab list, after it: Firefox's own tab list stays as it is.
    const element = html("div", "aether-media");
    element.setAttribute("slot", "tabstrip");
    element.hidden = true;
    const head = html("div", "aether-media-head", element);
    const art = html("img", "aether-media-art", head);
    art.alt = "";
    const words = html("div", "aether-media-words", head);
    const title = html("div", "aether-media-title", words);
    const artist = html("div", "aether-media-artist", words);
    const close = html("button", "aether-media-button aether-media-close", head);
    const controls = html("div", "aether-media-controls", element);
    const previous = html("button", "aether-media-button aether-media-previous", controls);
    const playPause = html("button", "aether-media-button aether-media-play", controls);
    const next = html("button", "aether-media-button aether-media-next", controls);
    const mute = html("button", "aether-media-button aether-media-mute", controls);
    const track = html("div", "aether-media-track", element);
    const bar = html("div", "aether-media-bar", track);
    const knob = html("div", "aether-media-knob", track);
    track.setAttribute("role", "slider");
    track.tabIndex = 0;
    for (const [button, id] of [[close, "astrelle-media-close"], [previous, "astrelle-media-previous"], [next, "astrelle-media-next"]]) {
      button.title = tr(id);
      button.setAttribute("aria-label", tr(id));
    }

    const controller = controllerOf(tab);
    const onController = () => update();
    for (const type of CONTROLLER_EVENTS) controller?.addEventListener(type, onController);

    // Coming, room opens for the card, so what's above moves aside smoothly rather than jump, and
    // it slides in from the sidebar's edge (the left, or the right in right-to-left languages) on
    // Astrelle's spring. Going, it slides back out to that edge, as the sidebar itself does in
    // compact mode, and then the room it took closes up.
    let moving = null;
    const card = {
      element,
      tab,
      leaving: false,
      come: () => appear(true),
      leave: () => appear(false),
      refresh: () => show(),
      drop: () => {
        win.clearInterval(ticking);
        moving?.cancel();
        for (const type of CONTROLLER_EVENTS) controller?.removeEventListener(type, onController);
        element.hidden = true;
        element.remove();
        if (cards.get(tab) === card) cards.delete(tab);
      },
    };
    // Coming, the card slides in from the sidebar's edge as it fades in, on the tab highlight's
    // spring (scripts/tab-lens.mjs); going, it slides out to the edge as it fades (a plain glide: a
    // spring's overshoot would show it again), then its place closes. Its place opens and closes at
    // once, laid out the once rather than on every frame, and the cards that moves glide there: only
    // moving and fading, on the graphics card (scripts/motion.mjs).
    function appear(on) {
      if (on === !element.hidden && !moving?.leaving) return;
      card.leaving = !on;
      element.toggleAttribute("aether-leaving", !on);
      moving?.cancel();
      const duration = win.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : SPRING_TIME;
      glideOthers(() => (element.hidden = false), duration, element);
      const resting = win.getComputedStyle(element);
      // Shown now, the line can glide (it couldn't start while the card was hidden).
      if (on) progress(controller?.isPlaying);
      const edge = `${(resting.direction === "rtl" ? 1 : -1) * (element.getBoundingClientRect().width + 16)}px 0`;
      moving = on
        ? element.animate([{ opacity: 0, translate: edge }, { opacity: 1, translate: "0 0" }], { duration: duration * 1.4, easing: SPRING })
        : element.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: edge }],
          { duration: duration * 0.8, easing: "cubic-bezier(0.4, 0, 0.9, 0.6)", fill: "forwards" });
      moving.leaving = !on;
      const done = moving;
      done.finished.then(() => {
        if (moving !== done) return;
        moving = null;
        if (!on) glideOthers(() => card.drop(), duration, element); // gone: a tab that plays again gets a new card
      }, () => {});
    }

    function show() {
      if (!controller) return;
      let details = {};
      try {
        details = controller.getMetadata() ?? {};
      } catch {} // a page with no track details of its own
      let host = "";
      try {
        host = tab.linkedBrowser.currentURI.host.replace(/^www\./, "");
      } catch {}
      title.textContent = details.title || tab.label;
      artist.textContent = details.artist || host;
      element.title = tr("astrelle-media-go-to-tab", { title: title.textContent });
      // The site's picture for it (the largest that's small enough), or the tab's icon. (With no
      // picture of its own, Firefox offers the tab's icon as one: that's drawn as an icon.)
      const icon = tab.getAttribute("image");
      const pictures = (details.artwork ?? []).filter(a => a.src && a.src !== icon && /^(https?|data|blob):/.test(a.src) && !/favicon/i.test(a.src));
      const size = a => Math.max(0, ...String(a.sizes ?? "").split(/\s+/).map(s => parseInt(s, 10) || 0));
      const picture = pictures.filter(a => size(a) <= 256).sort((a, b) => size(b) - size(a))[0] ?? pictures[0];
      const src = picture?.src || icon || "chrome://global/skin/icons/defaultFavicon.svg";
      if (art.getAttribute("src") !== src) art.src = src;
      art.toggleAttribute("icon", !picture);

      const playing = controller.isPlaying;
      playPause.toggleAttribute("playing", playing);
      playPause.title = tr(playing ? "astrelle-media-pause" : "astrelle-media-play");
      playPause.setAttribute("aria-label", playPause.title);
      // Previous and next are always there: the site's own, or else back to the start and on to
      // the end (where a video site plays the next video, as YouTube does, and a player its next
      // track). On to the end needs to know how long it is.
      const keys = controller.supportedKeys ?? [];
      const label = (button, id) => {
        button.title = tr(id);
        button.setAttribute("aria-label", button.title);
      };
      label(previous, keys.includes("previoustrack") ? "astrelle-media-previous" : "astrelle-media-restart");
      label(next, keys.includes("nexttrack") ? "astrelle-media-next" : "astrelle-media-skip-to-end");
      next.disabled = !keys.includes("nexttrack") && !positions.get(controller)?.duration;
      mute.toggleAttribute("muted", tab.muted);
      mute.title = tr(tab.muted ? "astrelle-media-unmute" : "astrelle-media-mute");
      mute.setAttribute("aria-label", mute.title);
      progress(playing);
    }

    // The thin line along the bottom: where it is now, moved on (while playing) about a pixel at a
    // time, at the media's own pace. The bar is the line's whole length scaled down to how far it's
    // got, and the dot rides on a layer moved to its end, so a step is a small redraw; gliding the
    // whole song through on the graphics card instead had it drawing every frame of the song
    // (~4% of a processor core, for a line that moves a pixel a second).
    let ticking = 0;
    function place(at) {
      bar.style.scale = `${at} 1`;
      knob.style.translate = `${(at - 1) * 100}%`;
    }
    function progress(playing) {
      const position = positions.get(controller);
      if (!position?.duration || !Number.isFinite(position.duration)) {
        track.hidden = true;
        return;
      }
      track.hidden = false;
      const rate = position.playbackRate || 1;
      const now = currentTime(position);
      track.setAttribute("aria-label", tr("astrelle-media-position"));
      track.setAttribute("aria-valuemin", 0);
      track.setAttribute("aria-valuemax", Math.round(position.duration));
      track.setAttribute("aria-valuenow", Math.round(now));
      track.setAttribute("aria-valuetext", `${clock(now)} / ${clock(position.duration)}`);
      win.clearInterval(ticking);
      if (dragging) return; // the line follows the pointer meanwhile
      place(now / position.duration);
      if (!playing) return;
      // (A step a pixel long, or 4 a second for something short.)
      const every = Math.max(250, position.duration / rate * 1000 / (track.clientWidth || 200));
      ticking = win.setInterval(() => {
        const at = positions.get(controller);
        if (!element.isConnected || !at?.duration) return win.clearInterval(ticking);
        if (!doc.hidden && !element.hidden && !dragging) place(Math.min(1, currentTime(at) / at.duration));
      }, every);
    }

    // The line is a slider too: click or drag along it to go to that point, or use the arrow keys
    // (5 seconds), Page Up and Down (a tenth of it), Home and End. Left to right whatever the
    // language, as a timeline is.
    let dragging = false;
    function seek(seconds) {
      const position = positions.get(controller);
      if (!position?.duration) return;
      const to = Math.max(0, Math.min(seconds, position.duration - 0.25));
      controller.seekTo(to);
      // Where it went, until the page says so itself (and if it doesn't).
      positions.set(controller, { ...position, position: to, at: win.performance.now() });
      progress(controller.isPlaying);
    }
    const fraction = event => {
      const box = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    };
    track.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !positions.get(controller)?.duration) return;
      event.preventDefault();
      try {
        track.setPointerCapture(event.pointerId); // drags on past the line's ends
      } catch {}
      dragging = true;
      track.toggleAttribute("dragging", true);
      place(fraction(event));
    });
    track.addEventListener("pointermove", event => {
      if (dragging) place(fraction(event));
    });
    const drop = event => {
      if (!dragging) return;
      dragging = false;
      track.toggleAttribute("dragging", false);
      if (event.type === "pointerup") seek(fraction(event) * positions.get(controller).duration);
      else progress(controller?.isPlaying);
    };
    track.addEventListener("pointerup", drop);
    track.addEventListener("pointercancel", drop);
    track.addEventListener("keydown", event => {
      const position = positions.get(controller);
      if (!position?.duration) return;
      const now = currentTime(position);
      const to = { ArrowRight: now + 5, ArrowLeft: now - 5, ArrowUp: now + 5, ArrowDown: now - 5,
        PageUp: now + position.duration / 10, PageDown: now - position.duration / 10, Home: 0, End: position.duration }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      seek(to);
    });

    playPause.addEventListener("click", () => (controller?.isPlaying ? controller.pause() : controller?.play()));
    previous.addEventListener("click", () => {
      if (controller?.supportedKeys.includes("previoustrack")) controller.prevTrack();
      else controller?.seekTo(0);
    });
    next.addEventListener("click", () => {
      if (controller?.supportedKeys.includes("nexttrack")) return controller.nextTrack();
      const duration = positions.get(controller)?.duration;
      // Just short of the end (a seek to the very end is ignored): it ends by itself a moment later,
      // which is what a site waits for to play the next one.
      if (duration && Number.isFinite(duration)) controller.seekTo(Math.max(0, duration - 0.25));
    });
    mute.addEventListener("click", () => {
      tab.toggleMuteAudio();
      update();
    });
    // ✕ pauses it and puts the card away (until that tab plays again).
    close.addEventListener("click", () => {
      controller?.pause();
      dismissed.add(tab);
      update();
    });
    // The picture and the words take you to its tab.
    for (const part of [art, words]) {
      part.addEventListener("click", () => {
        gBrowser.selectedTab = tab;
      });
    }
    return card;
  }

  // Where it is now, in seconds: the last position it gave, and the time it has played since.
  function currentTime(position) {
    const elapsed = position.playing ? ((win.performance.now() - position.at) / 1000) * (position.playbackRate || 1) : 0;
    return Math.min(position.position + elapsed, position.duration);
  }
  const clock = seconds => {
    const s = Math.floor(seconds % 60), m = Math.floor(seconds / 60) % 60, h = Math.floor(seconds / 3600);
    return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(s).padStart(2, "0")}`;
  };

  const tabs = gBrowser.tabContainer;
  tabs.addEventListener("TabAttrModified", event => {
    const changed = event.detail?.changed ?? [];
    if (changed.includes("soundplaying") && event.target.soundPlaying) playedNow(event.target);
    if (changed.some(name => ["soundplaying", "muted", "label", "image", "activemedia-blocked"].includes(name))) update();
  });
  // The tab you've just left (or the panes of the split view you've left) waits a moment for its
  // card: its video may be about to go to the video dock, which then has its controls (a card
  // coming and going at once would flash).
  let justLeft = new Set();
  let leftWait = 0;
  tabs.addEventListener("TabSelect", event => {
    const previous = event.detail?.previousTab;
    justLeft = new Set(previous ? previous.splitview?.tabs ?? [previous] : []);
    win.clearTimeout(leftWait);
    if (justLeft.size) {
      leftWait = win.setTimeout(() => {
        justLeft = new Set();
        update();
      }, 700);
    }
    update();
  });
  // A split view made, changed or separated: what's on screen changes.
  for (const type of ["SplitViewCreated", "SplitViewRemoved", "SplitViewTabChange"]) {
    win.addEventListener(type, () => win.setTimeout(update, 0), true);
  }
  tabs.addEventListener("TabOpen", event => watch(event.target));
  tabs.addEventListener("TabClose", event => {
    recent = recent.filter(t => t !== event.target);
    win.setTimeout(update, 0);
  });
  // A tab's page can move to another process (a new controller): ask again when it navigates.
  gBrowser.addTabsProgressListener({
    onLocationChange: browser => {
      const tab = gBrowser.getTabForBrowser(browser);
      if (!tab) return;
      watch(tab);
      // Its card listens to the old controller: a new card for the new one.
      const card = cards.get(tab);
      if (card && !card.leaving) card.drop();
      if (recent.includes(tab)) win.setTimeout(update, 0);
    },
  });
  Services.prefs.addObserver(VERTICAL_TABS, update);
  win.addEventListener("unload", () => Services.prefs.removeObserver(VERTICAL_TABS, update), { once: true });
  update();
  // (The one heard last, and all of them in order.)
  win.aetherMedia = { update, get tab() { return choose()[0] ?? null; }, get tabs() { return choose(); } };
}
