// However far the highlight goes (scripts/tab-lens.mjs, flow), between two frames of a 120 Hz
// screen it never moves further than its own length: each frame's picture of it touches the last
// one's, one thing moving rather than copies of it. (Far trips went 40 px a frame, a 32 px glass.)
// From rest, and already on its way, fast, the other way.
const { flow } = ChromeUtils.importESModule("chrome://aether/content/scripts/tab-lens.mjs");
const el = document.createElement("div");
Object.assign(el.style, { position: "fixed", left: "0", top: "0", width: "200px", height: "32px" });
document.documentElement.append(el);
const num = s => (s || "").split(/[ ,]+/).map(parseFloat).filter(v => !isNaN(v));
const worst = (start, end) => {
  const { slide, duration } = flow(el, start, end);
  const keys = slide.effect.getKeyframes();
  slide.cancel();
  // Its middle and height at time t (between keyframes, in a straight line).
  const at = t => {
    const p = Math.min(1, t / duration);
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].computedOffset < p) i++;
    const a = keys[i], b = keys[i + 1], f = (p - a.computedOffset) / (b.computedOffset - a.computedOffset || 1);
    const ty = (num(a.translate)[1] ?? 0) * (1 - f) + (num(b.translate)[1] ?? 0) * f;
    const sy = (num(a.scale)[1] ?? 1) * (1 - f) + (num(b.scale)[1] ?? 1) * f;
    return [end.top + end.height / 2 + ty, end.height * sy];
  };
  let most = 0;
  for (let t = 1000 / 120; t <= duration; t += 1) {
    const [m0, h0] = at(t - 1000 / 120), [m1, h1] = at(t);
    most = Math.max(most, Math.abs(m1 - m0) / Math.min(h0, h1));
  }
  return +most.toFixed(2);
};
const box = top => ({ left: 0, top, width: 200, height: 32 });
const out = {
  near: worst(box(0), box(40)),
  far: worst(box(0), box(900)),
  veryFar: worst(box(0), box(2400)),
  turningBack: worst({ box: box(500), speed: { left: 0, right: 0, top: 4, bottom: 4 } }, box(0)),
};
el.remove();
return { ok: Object.values(out).every(v => v <= 1), ...out };
