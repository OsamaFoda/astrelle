// However far the highlight goes (scripts/tab-lens.mjs, flow), between two frames of a 120 Hz
// screen it never moves further than its own length: each frame's picture of it touches the last
// one's, one thing moving rather than copies of it. (Far trips went 40 px a frame, a 32 px glass.)
// From rest, and already on its way, fast, the other way.
const { flow } = ChromeUtils.importESModule("chrome://aether/content/scripts/tab-lens.mjs");
const el = document.createElement("div");
Object.assign(el.style, { position: "fixed", left: "0", top: "0", width: "200px", height: "32px" });
document.documentElement.append(el);
const worst = (start, end) => {
  const { slides, trip } = flow(el, start, end);
  // Its middle and height at time t of its way, as it's drawn.
  const at = t => {
    const b = trip.at(trip.slide.startTime + t)?.box ?? end;
    return [b.top + b.height / 2, b.height];
  };
  let most = 0;
  for (let t = 1000 / 120; t <= trip.duration; t += 1) {
    const [m0, h0] = at(t - 1000 / 120), [m1, h1] = at(t);
    most = Math.max(most, Math.abs(m1 - m0) / Math.min(h0, h1));
  }
  slides.forEach(a => a.cancel());
  return +most.toFixed(2);
};
const box = top => ({ left: 0, top, width: 200, height: 32 });
const out = {
  near: worst(box(0), box(40)),
  far: worst(box(0), box(900)),
  veryFar: worst(box(0), box(2400)),
  turningBack: worst({ box: box(500), speed: { left: 0, right: 0, top: 3, bottom: 3 } }, box(0)),
};
el.remove();
return { ok: Object.values(out).every(v => v <= 1), ...out };
