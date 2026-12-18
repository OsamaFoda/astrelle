// The highlight is one thing that moves (scripts/tab-lens.mjs): switched to another tab while it's
// on its way, it sets off from where it's drawn at that moment, at the speed it has, bending toward
// the new tab; not from where its last trip began, the place Firefox still had for it (it jumped
// back there, 300 px).
const wait = ms => new Promise(r => setTimeout(r, ms));
const frames = n => new Promise(r => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1500);
const add = name => gBrowser.addTrustedTab(`data:text/html,<title>${name}</title>${name}`);
const tabs = Array.from({ length: 11 }, (_, i) => add("T" + i));
gBrowser.selectedTab = tabs[0];
await wait(1200);
const num = s => (s || "").split(/[ ,]+/).map(parseFloat).filter(v => !isNaN(v));
// A trip, from its own keyframes: where its glass's middle is (down the list) at time t.
const record = a => ({ start: a.startTime, d: a.effect.getComputedTiming().duration, k: a.effect.getKeyframes().map(f => ({ o: f.computedOffset, ty: num(f.translate)[1] ?? 0 })) });
const middleAt = (trip, rest, t) => {
  const p = Math.min(1, Math.max(0, (t - trip.start) / trip.d));
  let i = 0;
  while (i < trip.k.length - 2 && trip.k[i + 1].o < p) i++;
  const a = trip.k[i], b = trip.k[i + 1], f = (p - a.o) / (b.o - a.o || 1);
  return rest.top + rest.height / 2 + a.ty + (b.ty - a.ty) * f;
};
const lens = () => document.getAnimations().find(a => a.id === "aether-lens" && a.playState === "running");
gBrowser.selectedTab = tabs[10];
await frames(2);
const first = lens() && record(lens());
await wait(120);
gBrowser.selectedTab = tabs[3];
await frames(2);
const second = lens() && record(lens());
await wait(1500);
if (!first || !second) return { ok: false, first: !!first, second: !!second };
// Where each glass rests, its trip over.
const rest1 = tabs[10].querySelector(".tab-background").getBoundingClientRect();
const rest2 = tabs[3].querySelector(".tab-background").getBoundingClientRect();
const t = second.start;
const was = middleAt(first, rest1, t), from = middleAt(second, rest2, t);
// Its first moments: still going down, the way it was going, before it turns up to the tab.
const soon = middleAt(second, rest2, t + 16);
const out = { jump: +(from - was).toFixed(1), wasGoingDown: +(was - middleAt(first, rest1, t - 16)).toFixed(1), keepsGoing: +(soon - from).toFixed(1) };
return { ok: Math.abs(out.jump) <= 2 && out.wasGoingDown > 0 && out.keepsGoing > 0, ...out };
