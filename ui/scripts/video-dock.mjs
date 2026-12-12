// Video in the sidebar: a video playing when you switch away from its tab keeps playing in the
// sidebar, above its tools, the sidebar's width, with Firefox's own player controls (play, mute,
// the seek bar, captions, back to its tab); going back to the tab puts it back in the page. With
// tabs on top, or the sidebar tucked away (compact mode), it floats in the page's bottom corner.
// Astrelle places it itself, so it never depends on where the desktop puts a new window (on Linux
// with Wayland, the middle of the screen).
//
// It's Firefox's Picture-in-Picture player, hosted in the window instead of a window of its own:
// the player page mirrors the video (the page's own video keeps playing, its sound and place
// intact). Astrelle adds previous and next (the site's own, as in the sidebar's media card, or
// else back to the start and on to the end), there and in Firefox's own pop-out window, and in the
// sidebar keeps the seek bar and the 5-seconds back and on, which Firefox drops when it's narrow.
// A video popped out by hand (its Picture-in-Picture button) goes there too, and stays
// when you go back to its tab, until its close button.

import { tr } from "./l10n.mjs";
import { SPRING } from "./tab-lens.mjs";

const { PictureInPicture } = ChromeUtils.importESModule("resource://gre/modules/PictureInPicture.sys.mjs");

const PLAYER = "chrome://global/content/pictureinpicture/player.xhtml";
const docked = new WeakMap(); // a player page's window -> its window's dock
let requesting = null; // the browser whose video is being asked for right now

const PLAYER_STYLE = `
  .center-controls {
    grid-template-columns: repeat(5, 1fr) !important;
    grid-template-areas: "aether-previous seekbackward playpause seekforward aether-next" !important;
  }
  #aether-previous { grid-area: aether-previous; background-image: url("chrome://aether/content/icons/track-previous.svg"); }
  #aether-next { grid-area: aether-next; background-image: url("chrome://aether/content/icons/track-next.svg"); }
  #aether-previous, #aether-next { background-size: 16px; }
  /* Docked, narrow: the seek bar and 5 seconds back and on stay; the time and the corner buttons
     past the play controls go. */
  :root[aether-docked] {
    /* (Its own window is moved by the video; docked, the browser's window isn't.) */
    &, * { -moz-window-dragging: no-drag !important; }
    .scrubber-no-drag { display: block !important; }
    #seekForward, #seekBackward { display: revert !important; }
    .start-controls, #fullscreen, #closed-caption, #audio-scrubber { display: none !important; }
    .controls-bottom-lower { grid-template-columns: 1fr auto !important; margin: 0 6px !important; }
    .center-controls { justify-self: start !important; }
  }
`;

// Previous and next in a player page (docked or a window of its own), for the video of `browser`.
function addTrackButtons(player, browser) {
  const doc = player.document;
  if (!browser || doc.getElementById("aether-previous")) return;
  // (As a sheet of the page's own: its policy turns away a <style> added to it.)
  player.windowUtils.loadSheetUsingURIString(`data:text/css;charset=utf-8,${encodeURIComponent(PLAYER_STYLE)}`, player.windowUtils.AUTHOR_SHEET);
  const center = doc.querySelector(".center-controls");
  const make = (id, before) => {
    const button = doc.createElement("button");
    button.id = id;
    button.className = "control-item control-button tooltip-over-controls center-tooltip";
    before ? center.prepend(button) : center.append(button);
    return button;
  };
  const previous = make("aether-previous", true), next = make("aether-next", false);
  const controller = () => browser.browsingContext?.mediaController;
  const label = () => {
    const keys = controller()?.supportedKeys ?? [];
    previous.title = tr(keys.includes("previoustrack") ? "astrelle-media-previous" : "astrelle-media-restart");
    next.title = tr(keys.includes("nexttrack") ? "astrelle-media-next" : "astrelle-media-skip-to-end");
    previous.setAttribute("aria-label", previous.title);
    next.setAttribute("aria-label", next.title);
  };
  label();
  let duration = 0;
  const position = event => (duration = event.duration);
  const media = controller();
  media?.addEventListener("supportedkeyschange", label);
  media?.addEventListener("positionstatechange", position);
  player.addEventListener("unload", () => {
    media?.removeEventListener("supportedkeyschange", label);
    media?.removeEventListener("positionstatechange", position);
  }, { once: true });
  previous.addEventListener("click", () => {
    const c = controller();
    if (c?.supportedKeys.includes("previoustrack")) c.prevTrack();
    else c?.seekTo(0);
  });
  next.addEventListener("click", () => {
    const c = controller();
    if (c?.supportedKeys.includes("nexttrack")) return c.nextTrack();
    // Just short of the end (a seek to the very end is ignored): the site then plays the next one.
    if (duration && Number.isFinite(duration)) c.seekTo(Math.max(0, duration - 0.25));
  });
}

function routeToDock() {
  if (PictureInPicture.aetherDock) return;
  PictureInPicture.aetherDock = true;
  const handle = PictureInPicture.handlePictureInPictureRequest;
  PictureInPicture.handlePictureInPictureRequest = async function (wgp, videoData) {
    const browser = wgp.browsingContext.top.embedderElement;
    const docking = requesting = browser ?? null;
    try {
      return await handle.call(this, wgp, videoData);
    } finally {
      requesting = null;
      docking?.ownerGlobal.aetherVideoDock?.shown();
    }
  };
  const open = PictureInPicture.openPipWindow;
  PictureInPicture.openPipWindow = function (parentWin, videoData) {
    const dock = requesting && parentWin.aetherVideoDock;
    // (Its tab still showing: popped out by hand, not switched away from.)
    if (dock) return dock.open(videoData, requesting, requesting.docShellIsActive);
    const browser = requesting;
    return open.call(this, parentWin, videoData).then(player => {
      try {
        addTrackButtons(player, browser);
      } catch (e) {
        console.error(e);
      }
      return player;
    });
  };
  // The video changing size (an ad, then the video): the dock takes its new shape. (The player
  // would move and resize its window: here, that's Astrelle's whole window.)
  const resize = PictureInPicture.resizePictureInPictureWindow;
  PictureInPicture.resizePictureInPictureWindow = function (videoData, actorRef) {
    const win = this.getWeakPipPlayer(actorRef);
    const dock = win && docked.get(win);
    return dock ? dock.fit(videoData) : resize.call(this, videoData, actorRef);
  };
  const close = PictureInPicture.closePipWindow;
  PictureInPicture.closePipWindow = async function (pipWin) {
    const dock = docked.get(pipWin);
    return dock ? dock.close() : close.call(this, pipWin);
  };
}

export function init(win) {
  routeToDock();
  const doc = win.document;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const holder = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
  holder.id = "aether-video-dock";
  holder.hidden = true;
  doc.documentElement.append(holder);
  let frame = null;
  let ratio = 16 / 9;
  let from = null; // the browser whose video it is
  let byHand = false; // popped out by hand: going back to its tab leaves it be

  // Where it goes: in the sidebar, above its tools, as wide as it; else the page's bottom corner.
  const place = () => {
    const sidebar = doc.querySelector("sidebar-main");
    const rtl = win.getComputedStyle(doc.documentElement).direction === "rtl";
    const box = sidebar?.getBoundingClientRect();
    const inSidebar = Services.prefs.getBoolPref("sidebar.verticalTabs", false) && box?.width > 120
      && sidebar.checkVisibility() && !doc.documentElement.hasAttribute("aether-compact");
    let width, left, bottom;
    if (inSidebar) {
      width = box.width - 16;
      left = box.left + 8;
      // At the foot of the tab list's part of the sidebar, above the workspaces' row if it's
      // there: in room kept for it there (styles/aether.css), the tabs and media cards ending 8px
      // above it.
      const area = [...sidebar.querySelectorAll(":scope > #vertical-tabs, :scope > .aether-media-room")]
        .filter(el => el.checkVisibility()).at(-1)?.getBoundingClientRect() ?? box;
      const ws = parseFloat(win.getComputedStyle(doc.documentElement).getPropertyValue("--aether-ws-height")) || 0;
      bottom = win.innerHeight - area.bottom + ws;
    } else {
      const page = doc.getElementById("tabbrowser-tabbox")?.getBoundingClientRect() ?? { left: 0, right: win.innerWidth, width: win.innerWidth, bottom: win.innerHeight };
      // (The page's own edges, not where it is right now: compact mode's sidebar coming out pushes
      // it aside for a moment, partly out of the window.)
      const start = Math.max(page.left, 8), end = Math.min(page.right, win.innerWidth - 8);
      width = Math.min(340, page.width / 3);
      left = rtl ? start + 16 : end - 16 - width;
      bottom = win.innerHeight - page.bottom + 16;
    }
    holder.toggleAttribute("in-sidebar", inSidebar);
    room(inSidebar ? Math.round(width / ratio) + 8 : 0);
    holder.style.width = `${Math.round(width)}px`;
    holder.style.height = `${Math.round(width / ratio)}px`;
    holder.style.left = `${Math.round(left)}px`;
    holder.style.bottom = `${Math.round(bottom)}px`;
  };
  const room = px => px ? doc.documentElement.style.setProperty("--aether-dock-room", `${px}px`)
    : doc.documentElement.style.removeProperty("--aether-dock-room");
  win.addEventListener("resize", () => !holder.hidden && place());
  const shape = videoData => {
    ratio = videoData.videoWidth > 0 && videoData.videoHeight > 0 ? videoData.videoWidth / videoData.videoHeight : 16 / 9;
    ratio = Math.min(Math.max(ratio, 1), 2.4);
  };

  const dock = {
    open(videoData, browser, poppedOut) {
      from = browser;
      byHand = poppedOut;
      shape(videoData);
      frame?.remove();
      // (A <browser>, as Firefox's own sidebar hosts its pages: the page's video inside it is drawn.)
      frame = doc.createXULElement("browser");
      frame.setAttribute("disableglobalhistory", "true");
      holder.replaceChildren(frame);
      told();
      frame.loadURI(Services.io.newURI(PLAYER), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      holder.hidden = false;
      place();
      if (!reducedMotion.matches) {
        holder.animate([{ opacity: 0, translate: "0 16px", scale: "0.94" }, { opacity: 1, translate: "0 0", scale: "1" }],
          { duration: 420, easing: SPRING });
      }
      return new Promise(resolve => {
        const loaded = event => {
          if (event.target !== frame.contentDocument) return;
          frame.removeEventListener("load", loaded, true);
          const player = frame.contentWindow;
          try {
            player._openDurationTimerId = player.Glean?.pictureinpicture.windowOpenDuration.start();
          } catch {}
          // Its window is Astrelle's: never moved or resized from in here.
          player.resizeTo = player.moveTo = player.resizeBy = player.moveBy = () => {};
          player.document.documentElement.setAttribute("aether-docked", "");
          addTrackButtons(player, from);
          docked.set(player, dock);
          resolve(player);
        };
        frame.addEventListener("load", loaded, true);
      });
    },
    fit(videoData) {
      shape(videoData);
      if (!holder.hidden) place();
    },
    // The player set up (its page swaps in a new browser for the video): in a window of its own
    // it's drawn as the window shows; here, it's told to be.
    shown() {
      const inner = frame?.contentDocument?.getElementById("browser");
      if (inner) inner.docShellIsActive = true;
    },
    async close() {
      const going = frame;
      if (!going) return;
      if (!reducedMotion.matches) {
        await holder.animate([{ opacity: 1, translate: "0 0", scale: "1" }, { opacity: 0, translate: "0 16px", scale: "0.94" }],
          { duration: 220, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
      }
      if (frame === going) {
        frame = null;
        from = null;
        holder.hidden = true;
        room(0);
        told();
        for (const a of holder.getAnimations()) a.cancel();
      }
      going.remove(); // its page unloads: Firefox puts the video back in its page
    },
  };
  // The browser whose video it's playing, if any; the media cards leave it to the dock
  // (scripts/media-controls.mjs), told as it comes and goes.
  Object.defineProperty(dock, "browser", { get: () => (frame ? from : null) });
  const told = () => win.dispatchEvent(new win.CustomEvent("AetherVideoDock"));
  win.aetherVideoDock = dock;
  // Back to its tab (unless popped out by hand), or its tab closed: back in its page (the dock
  // goes, and with it the player).
  const tabs = win.gBrowser.tabContainer;
  // (Back to its tab: to it, or to another pane of its split view, which shows it too.)
  const home = event => {
    if (!from) return;
    const tab = win.gBrowser.getTabForBrowser(from);
    if (event.type === "TabClose") return event.target === tab && dock.close();
    const shown = event.target === tab || (!!tab?.splitview && event.target.splitview === tab.splitview);
    if (shown && !byHand) dock.close();
  };
  tabs.addEventListener("TabSelect", home);
  tabs.addEventListener("TabClose", home);
}
