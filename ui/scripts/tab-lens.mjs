// The sliding tab highlight: when you switch tabs, the selected tab's glass slides over from the
// tab you left, stretching a little along the way like a drop of liquid, and settles. It glides
// beneath the names of the tabs in between. Switched off with the aether.tabLens pref (in Astrelle
// Settings), and still when the computer asks for reduced motion.
//
// The slide and the stretch are two animations (of translate and scale), so the slide follows
// one smooth curve while the stretch swells and relaxes on its own. Neither names an end value:
// each ends on whatever the tab's own style is, so nothing jumps when they finish.

const PREF = "aether.tabLens";
// A soft spring: glides in, overshoots by about 1% and settles (damping 0.82).
export const SPRING = `linear(${Array.from({ length: 41 }, (_, i) => {
  const t = i / 40, damping = 0.82, stiffness = 6.1, wobble = stiffness * Math.sqrt(1 - damping ** 2);
  const x = 1 - Math.exp(-damping * stiffness * t) * (Math.cos(wobble * t) + (damping * stiffness / wobble) * Math.sin(wobble * t));
  return i === 40 ? 1 : x.toFixed(4);
}).join(", ")})`;
const SWELL = "cubic-bezier(0.45, 0, 0.55, 1)";

export function init(win) {
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const tabs = win.gBrowser.tabContainer;
  let standIn = null; // the glass making a trip between pinned and other tabs (styles/aether.css)
  const land = () => {
    standIn?.remove();
    standIn = null;
    for (const tab of tabs.querySelectorAll("[aether-lens-across]")) tab.removeAttribute("aether-lens-across");
  };

  win.gBrowser.tabContainer.addEventListener("TabSelect", event => {
    if (!Services.prefs.getBoolPref(PREF, true) || reducedMotion.matches) return;
    const from = event.detail?.previousTab;
    const to = event.target;
    // Nothing to slide from if that tab is gone or in another workspace: going to a tab in another
    // workspace (Astrelle Settings left open there, say) changes the whole list, and its glass
    // would slide in from where the other list's tab was.
    const workspaceOf = win.aetherWorkspaces?.workspaceOf;
    if (!from?.isConnected || from.hidden || from === to) return;
    const [fromSpace, toSpace] = workspaceOf && !from.pinned && !to.pinned ? [workspaceOf(from), workspaceOf(to)] : [];
    if (fromSpace && toSpace && fromSpace !== toSpace) return;
    const start = from.querySelector(".tab-background")?.getBoundingClientRect();
    // A tab that's still opening (top tabs) keeps growing, and the scale would grow with it, so
    // its glass starts at its own size. Asked now, at the switch: Firefox marks the tab as opened
    // (fadein) in a frame or two, which can be before the slide below starts.
    const opening = !to.hasAttribute("fadein");
    if (!start?.width) return;

    // Where the tab lands is measured just before the next frame is drawn: right after the switch
    // a new tab can still move to the top of the list (scripts/new-tab-position.mjs), and the tab
    // you closed still takes up its row.
    win.requestAnimationFrame(() => {
      // (A workspace that changed meanwhile has hidden the tab it came from.)
      if (!to.selected || !to.isConnected || (from.isConnected && from.hidden)) return;
      const glass = to.querySelector(".tab-background");
      if (!glass) return;
      // Back to a tab whose glass is still on its way: measured where it rests, not mid-slide.
      for (const running of glass.getAnimations()) {
        if (running.id === "aether-lens") running.cancel();
      }
      land(); // a trip still under way ends where it is
      const end = glass.getBoundingClientRect();
      if (!end.width) return;

      // Centre to centre: the stretch below (scale) is about the glass's centre, so tabs of
      // different sizes (a pinned one and the rest) line up at the start.
      const dx = start.left + start.width / 2 - (end.left + end.width / 2);
      const dy = start.top + start.height / 2 - (end.top + end.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance < 1 || distance > 2000) return;

      // Longer trips stretch more, along the way it travels, and thin out across it.
      const stretch = Math.min(1 + distance / 1200, 1.15);
      const [midX, midY] = Math.abs(dy) > Math.abs(dx) ? [1 / Math.sqrt(stretch), stretch] : [stretch, 1 / Math.sqrt(stretch)];
      const duration = Math.min(380 + distance * 0.35, 620);

      // Between a pinned tab and the others, the stand-in travels, laid over where the glass rests.
      let moving = glass;
      if (from.pinned !== to.pinned) {
        const box = tabs.getBoundingClientRect();
        standIn = win.document.createXULElement("box");
        standIn.className = "aether-lens";
        Object.assign(standIn.style, { left: `${end.left - box.left}px`, top: `${end.top - box.top}px`, width: `${end.width}px`, height: `${end.height}px` });
        tabs.append(standIn);
        to.setAttribute("aether-lens-across", "");
        moving = standIn;
      }

      to.setAttribute("aether-lens-moving", "");
      const slide = moving.animate([{ translate: `${dx}px ${dy}px`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING });
      const [sx, sy] = opening ? [1, 1] : [start.width / end.width, start.height / end.height];
      if (Math.abs(sx - 1) > 0.25 || Math.abs(sy - 1) > 0.25) {
        // Between tabs of very different sizes (a pinned one and the rest), the change of size is
        // the stretch: it grows or shrinks in step with the slide, on the same spring, so both its
        // edges move steadily one way. (Stretched on top, it overshot and came back.)
        moving.animate([{ scale: `${sx} ${sy}`, offset: 0 }], { id: "aether-lens", duration, easing: SPRING });
      } else {
        moving.animate([
          { scale: `${sx} ${sy}`, easing: SWELL },
          { scale: `${midX} ${midY}`, offset: 0.4, easing: SWELL },
        ], { id: "aether-lens", duration: duration * 0.9 });
      }
      slide.finished.catch(() => {}).finally(() => {
        if (moving === standIn) land();
        if (!glass.getAnimations().some(a => a.id === "aether-lens" && a.playState === "running")) {
          to.removeAttribute("aether-lens-moving");
        }
      });
    });
  });
}
