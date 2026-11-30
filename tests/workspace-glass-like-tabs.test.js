// Switching workspaces, the glass moves as the tabs' does: from a short name to a long one (and
// back) both its ends travel steadily one way, never shrinking below where it started or doubling
// back; the workspace it's going to shows no glass of its own until it arrives (not a faint second
// one); and the names change colour as it goes, not the moment you click.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "w1", name: "Work" }, { id: "w2", name: "Entertainment" }]));
await wait(800);
const trip = async to => {
  window.aetherWorkspaces.switchTo(to);
  const lens = document.querySelector(".aether-ws-lens");
  const target = document.querySelector(".aether-ws[active]");
  const left = [...document.querySelectorAll(".aether-ws:not([active], .aether-ws-add)")].find(b => b.getAnimations().length);
  const animations = [lens, target, left].flatMap(el => el?.getAnimations() ?? []);
  animations.forEach(a => a.pause());
  const edges = [];
  for (let t = 0; t <= 600; t += 40) {
    animations.forEach(a => (a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime - 1)));
    const r = lens.getBoundingClientRect();
    edges.push([r.left, r.right]);
  }
  animations.forEach(a => (a.currentTime = 0));
  const style = getComputedStyle(target);
  const atStart = [style.color, left && getComputedStyle(left).color];
  const result = {
    steady: [0, 1].every(side => {
      const way = Math.sign(edges.at(-1)[side] - edges[0][side]);
      return edges.every((e, i) => !i || way * (e[side] - edges[i - 1][side]) >= -3); // (the spring's settling)
    }),
    noSecondGlass: style.backgroundImage === "none" && !target.getAnimations().some(a => a.transitionProperty),
  };
  animations.forEach(a => a.finish());
  // At the start each name still has the other's colour: the one you left, the theme's.
  result.colourWaits = !!left && atStart[0] === getComputedStyle(left).color && atStart[1] === style.color && atStart[0] !== atStart[1];
  await wait(700);
  return result;
};
const out = { long: await trip("w2"), short: await trip("home") };
return { ok: Object.values(out).every(r => Object.values(r).every(Boolean)), ...out };
