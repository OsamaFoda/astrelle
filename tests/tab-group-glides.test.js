// timeout: 60
// A tab group closing or opening in the sidebar: what's under it glides up or down into place on
// the graphics card (Firefox moved it at once), and settles where Firefox puts it; an opened group's
// tabs fade in. The group's own label stays where it is.
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(1200);
const tabs = [];
for (let i = 0; i < 8; i++) tabs.push(gBrowser.addTrustedTab("about:robots", { skipAnimation: true }));
const group = gBrowser.addTabGroup(tabs.slice(2, 5), { label: "Work", insertBefore: tabs[2] });
gBrowser.selectedTab = tabs[0];
await wait(1500);
const under = tabs[6], label = group.querySelector(".tab-group-label-container");
const top = el => el.getBoundingClientRect().top;
const results = {};
for (const what of ["collapse", "expand"]) {
  const labelAt = top(label), from = top(under);
  group.collapsed = what === "collapse";
  await frame(); await frame();
  const fades = what === "expand" ? group.tabs.flatMap(t => t.getAnimations()).filter(a => a.effect.getKeyframes().some(k => "opacity" in k)) : [];
  const midway = top(under);
  await wait(60);
  const glides = under.getAnimations().filter(a => a.playState === "running");
  const onCard = glides.length > 0 && glides.every(a => a.isRunningOnCompositor);
  await wait(600);
  results[what] = {
    glides: onCard,
    midway: what === "collapse" ? midway > top(under) + 2 : midway < top(under) - 2,
    moved: what === "collapse" ? top(under) < from - 100 : top(under) > from + 100,
    settled: under.getAnimations().length === 0,
    labelStill: Math.abs(top(label) - labelAt) < 1,
    fadesIn: what === "collapse" || fades.length === 3,
  };
}
return { ok: Object.values(results).every(r => Object.values(r).every(Boolean)), ...results };
