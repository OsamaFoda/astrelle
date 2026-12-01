// Closing a tab in the sidebar (its ✕, Ctrl+W): the tab fades out while the tabs under it glide up
// into its place, never jumping, and it's gone once they're there. A pinned tab goes at once, as in
// Firefox.
const wait = ms => new Promise(r => setTimeout(r, ms));
const add = () => gBrowser.addTab("about:robots", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
const tabsNow = [add(), add(), add(), add()];
await wait(1500);
const [victim, next] = [tabsNow[1], tabsNow[2]];
const start = victim.getBoundingClientRect().top, from = next.getBoundingClientRect().top;
gBrowser.removeTab(victim, { animate: true });
const tops = [], fades = [];
const began = performance.now();
while (performance.now() - began < 700) {
  await new Promise(r => requestAnimationFrame(r));
  tops.push(next.getBoundingClientRect().top);
  if (victim.isConnected) fades.push(Number(getComputedStyle(victim).opacity));
}
const steps = tops.map((t, i) => Math.abs(t - (i ? tops[i - 1] : from)));
const glides = {
  movedUp: Math.abs(tops.at(-1) - start) < 1.5,
  noJump: Math.max(...steps) < (from - start) * 0.7 && tops.filter(t => t > start + 1 && t < from - 1).length >= 2,
  fadedOut: fades.length > 1 && fades.at(-1) < fades[0],
  gone: !victim.isConnected,
};
gBrowser.pinTab(tabsNow[0]);
gBrowser.removeTab(tabsNow[0], { animate: true });
const pinnedAtOnce = !tabsNow[0].isConnected;
return { ok: Object.values(glides).every(Boolean) && pinnedAtOnce, ...glides, pinnedAtOnce, steps: steps.map(Math.round).join(" ") };
