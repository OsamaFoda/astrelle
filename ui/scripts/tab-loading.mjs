// Electricity round a loading tab's star (styles/aether.css): its bolts flicker, turn and flip at
// random, at uneven moments, a crackle made up afresh for each tab as it starts loading, so it never
// settles into a pattern. Turning, flipping and fading only, on the graphics card; not with reduced
// motion (the star stays still then, without the bolts).

const STEPS = 24; // jumps in one round of the crackle, before it starts over (2 to 3 seconds)

// A crackle: where the bolts are, how they're flipped and how bright, at uneven moments.
function crackle() {
  const moments = Array.from({ length: STEPS - 1 }, () => Math.random()).sort((a, b) => a - b);
  return [0, ...moments].map(offset => ({
    offset,
    rotate: `${Math.round(Math.random() * 360)}deg`,
    scale: `${Math.random() < 0.5 ? -1 : 1} ${(0.85 + Math.random() * 0.3).toFixed(2)}`,
    // Now and then nothing at all, as electricity comes and goes.
    opacity: Math.random() < 0.18 ? 0 : (0.45 + Math.random() * 0.55).toFixed(2),
    easing: "steps(1)",
  }));
}

export function init(win) {
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const crackling = new WeakMap(); // tab -> its crackle
  const update = tab => {
    const throbber = tab.querySelector(".tab-throbber");
    const busy = tab.hasAttribute("busy") && !reducedMotion.matches;
    if (!busy) {
      crackling.get(tab)?.cancel();
      crackling.delete(tab);
      return;
    }
    if (crackling.has(tab) || !throbber) return;
    crackling.set(tab, throbber.animate(crackle(), {
      pseudoElement: "::after",
      duration: 2000 + Math.random() * 1000,
      iterations: Infinity,
    }));
  };
  // When a tab starts or stops loading (Firefox marks it, and copies the mark onto parts of it).
  const tabs = win.gBrowser.tabContainer;
  new win.MutationObserver(records => {
    for (const record of records) {
      if (record.target.classList.contains("tabbrowser-tab")) update(record.target);
    }
  }).observe(tabs, { subtree: true, attributes: true, attributeFilter: ["busy"] });
  for (const tab of win.gBrowser.tabs) update(tab);
}
