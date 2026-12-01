// Pinning a tab, or unpinning it, is a movement too. Firefox moves it at once (into the pinned
// tiles, or back into the list) and the tabs around it jumped. Now it glides from where it was to
// where it goes, settling into its new shape, while the tabs it passes glide into their places on
// the tab highlight's spring. In the sidebar and with tabs on top alike; moving, growing and
// fading only, on the graphics card; at once with reduced motion.

import { SPRING } from "./tab-lens.mjs";

export function init(win) {
  const gBrowser = win.gBrowser;
  const tabs = gBrowser.tabContainer;
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const parts = () => [...tabs.querySelectorAll(".tabbrowser-tab:not([hidden]), .tab-group-label-container")];
  // The pinned tiles and the other tabs each sit in a box of their own that cuts off what's outside
  // it. When neither scrolls, they let the moving tab show on its way from one to the other
  // (styles/aether.css); when one does, opening it up would move what's in it.
  const boxes = () => [win.document.getElementById("pinned-tabs-container"), win.document.getElementById("tabbrowser-arrowscrollbox")]
    .map(box => box?.scrollbox).filter(Boolean);
  const fits = () => boxes().every(box => !box.scrollTopMax && !box.scrollLeftMax);
  let moving = 0;

  const animated = firefox => function (tab, ...rest) {
    if (reducedMotion.matches || !tab?.isConnected || tab.hidden) return firefox.call(this, tab, ...rest);
    // Where everything is on screen now (part way along, if an earlier move hasn't finished), and
    // then without the earlier move, where it lands.
    const before = new Map(parts().map(part => [part, part.getBoundingClientRect()]));
    for (const part of before.keys()) {
      for (const running of part.getAnimations()) if (running.id === "aether-pin") running.cancel();
    }
    const result = firefox.call(this, tab, ...rest);
    const rtl = win.getComputedStyle(tabs).direction === "rtl";
    const open = fits();
    const runs = [];
    for (const part of parts()) {
      const from = before.get(part);
      if (!from?.width) continue;
      const to = part.getBoundingClientRect();
      if (!to.width) continue;
      const dx = rtl ? from.right - to.right : from.left - to.left;
      const dy = from.top - to.top;
      const distance = Math.hypot(dx, dy);
      if (distance < 1 && part !== tab) continue; // the tab itself settles in even where it stays (first, with tabs on top)
      const duration = Math.min(380 + distance * 0.35, 620);
      const frames = part === tab
        ? [{ translate: `${dx}px ${dy}px`, scale: 0.92, opacity: 0.5 }, { translate: "0 0", scale: 1, opacity: 1 }]
        : [{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }];
      runs.push(part.animate(frames, { id: "aether-pin", duration, easing: SPRING }));
    }
    if (runs.length) {
      if (open) {
        moving++;
        tabs.setAttribute("aether-pin-moving", "");
      }
      tab.setAttribute("aether-pin-flying", "");
      Promise.allSettled(runs.map(run => run.finished)).then(() => {
        if (!runs.some(run => run.playState === "running")) tab.removeAttribute("aether-pin-flying");
        if (open && --moving === 0) tabs.removeAttribute("aether-pin-moving");
      });
    }
    return result;
  };
  gBrowser.pinTab = animated(gBrowser.pinTab);
  gBrowser.unpinTab = animated(gBrowser.unpinTab);
}
