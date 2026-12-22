// timeout: 60
// A page of a split view picked up by its grip (scripts/split-view.mjs, scripts/pane-stage.mjs): it's
// lifted off the page and follows the mouse; over another pane, the two change places at once, that one
// gliding out from under it, never jumping; let go of, it lands in its place, and nothing is left of it
// all. Esc puts everything back. The page closed in your hand, another tab chosen meanwhile, or a press
// that never moved: nothing is left behind either. With no animations, the pane it would change places
// with is outlined instead, and they do once it's let go of.
const wait = ms => new Promise(r => setTimeout(r, ms));
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const S = window.aetherSplitView, { stage } = S;
const page = (name, colour) => gBrowser.addTrustedTab("data:text/html," + encodeURIComponent(`<title>${name}</title><body style="margin:0;background:${colour}">${"<p>some words of a page</p>".repeat(60)}`));
const out = {};
await wait(500);
const [a, b, c, d] = [["A", "#fdd"], ["B", "#dfd"], ["C", "#ddf"], ["D", "#ffd"]].map(p => page(...p));
for (const t of [d, c, b, a]) {
  gBrowser.selectedTab = t;
  await wait(250);
}
const panelOf = t => document.getElementById(t.linkedPanel);
const mouse = (type, [x, y]) => synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: false });
const order = sv => S.ordered(sv).map(t => t.label).join("");
const clean = () => !document.getElementById("aether-stage") && !document.querySelector(".aether-held, .aether-unseen, .aether-gone, [aether-pane-moving], [aether-pane-target]") && !stage.busy;
const middle = t => {
  const r = panelOf(t).getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
const seenAt = t => stage.on(t)?.els[0].querySelector(".body.left")?.getBoundingClientRect();
const settled = async () => {
  await Promise.race([stage.over(), wait(3000)]);
  await wait(60);
};
// Picks `t` up by its grip and takes it to `to`, looking at `other` on the way.
const carry = async (t, to, other) => {
  const g = panelOf(t).querySelector(".aether-pane-grip").getBoundingClientRect(), from = [g.left + g.width / 2, g.top + g.height / 2];
  // (Its bar opens as the mouse comes near.)
  mouse("mousemove", from);
  await wait(200);
  mouse("mousedown", from);
  const seen = [];
  for (let i = 1; i <= 26; i++) {
    const p = i / 26;
    mouse("mousemove", from.map((v, k) => v + (to[k] - v) * p));
    await painted();
    const at = other && stage.holding && seenAt(other);
    if (at) seen.push(at.left);
  }
  for (let i = 0; i < 60 && !stage.holding; i++) await wait(10);
  const before = panelOf(t).getBoundingClientRect();
  await wait(260);
  return { from, seen, before };
};
const sv = gBrowser.addTabSplitView([a, b, c], { insertBefore: a });
await wait(1200);
out.start = order(sv);

// To the last pane's place: the others move up, one after the other.
const cAt = middle(c), aWas = panelOf(a).getBoundingClientRect();
let trip = await carry(a, cAt, c);
const held = seenAt(a), way = [cAt[0] - trip.from[0], cAt[1] - trip.from[1]];
out.held = stage.holding && order(sv) === "BCA";
// (Where the mouse has taken it, a little smaller about where it was taken.)
const small = held.width / aWas.width;
out.follows = small > 0.9 && small < 0.96 && Math.abs(held.left - (trip.from[0] + (aWas.left - trip.from[0]) * small + way[0])) < 2 && Math.abs(held.top - (trip.from[1] + (aWas.top - trip.from[1]) * small + way[1])) < 16;
for (let i = 0; i < 12; i++) {
  await painted();
  trip.seen.push(seenAt(c)?.left ?? trip.seen.at(-1));
}
const steps = trip.seen.slice(1).map((v, i) => Math.abs(v - trip.seen[i])), moved = Math.abs(trip.seen.at(-1) - trip.seen[0]);
out.glidesAway = moved > 60 && Math.max(...steps) < moved * 0.7 || { moved, most: Math.max(...steps) };
mouse("mouseup", cAt);
out.landing = !stage.holding && stage.busy;
await settled();
out.landed = order(sv) === "BCA" && clean() && Math.abs(middle(a)[0] - cAt[0]) < 2;

// Esc: all back where it was.
trip = await carry(a, middle(b));
const away = order(sv);
document.documentElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
await settled();
out.escape = away !== "BCA" && order(sv) === "BCA" && clean() || { away, now: order(sv) };
mouse("mouseup", middle(b));
await settled();
out.stays = order(sv) === "BCA" && clean();

// Pressed, not moved.
const g = panelOf(b).querySelector(".aether-pane-grip").getBoundingClientRect();
mouse("mousedown", [g.left + 3, g.top + 3]);
await wait(200);
out.pressed = clean();
mouse("mouseup", [g.left + 3, g.top + 3]);

// Closed in your hand.
await carry(c, middle(b));
gBrowser.removeTab(c, { animate: true });
await wait(100);
mouse("mouseup", middle(b));
await settled();
const both = [a, b].map(t => Math.round(panelOf(t).getBoundingClientRect().width));
out.closed = sv.tabs.length === 2 && clean() && both.every(w => w > 200) || { tabs: sv.tabs.length, clean: clean(), both, on: gBrowser.selectedTab.label };

// Another tab chosen meanwhile.
await carry(b, middle(a));
gBrowser.selectedTab = d;
await wait(300);
const [x, y] = [innerWidth / 2, innerHeight / 2];
mouse("mouseup", [x, y]);
await settled();
out.left = clean() && gBrowser.selectedTab === d && panelOf(d).getBoundingClientRect().width > 400;

// No animations.
Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
gBrowser.selectedTab = a;
await wait(500);
const was = order(sv);
await carry(S.ordered(sv)[0], middle(S.ordered(sv)[1]));
out.outlined = !stage.busy && panelOf(S.ordered(sv)[1]).hasAttribute("aether-pane-target") && order(sv) === was;
mouse("mouseup", middle(S.ordered(sv)[1]));
await settled();
out.swappedPlain = order(sv) === [...was].reverse().join("") && clean();
Services.prefs.clearUserPref("ui.prefersReducedMotion");
const keys = ["held", "follows", "glidesAway", "landing", "landed", "escape", "stays", "pressed", "closed", "left", "outlined", "swappedPlain"];
return { ok: out.start === "ABC" && keys.every(k => out[k] === true), ...out };
