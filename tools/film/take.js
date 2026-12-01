// A take for the README's film (tools/film/film.py runs it, filling in __OUT__ and __PORT__): Astrelle
// worked with a pointer, as a person would, while ffmpeg films the screen and this logs where the
// pointer and every highlight are, frame by frame.
const OUT = "__OUT__";
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
const P = Services.prefs;
for (const [k, v] of Object.entries({ "network.proxy.type": 1, "network.proxy.http_port": Number("__PORT__"), "media.autoplay.default": 0, "media.autoplay.blocking_policy": 0, "ui.tooltip.delay_ms": 600000 })) P.setIntPref(k, v);
P.setStringPref("network.proxy.http", "127.0.0.1");
P.setStringPref("media.volume_scale", "0.0");
P.setBoolPref("aether.liquidGlass", true);
P.setBoolPref("browser.tabs.hoverPreview.enabled", false);
P.setStringPref("aether.workspaces", JSON.stringify([{ id: "home", name: "Main" }, { id: "w1", name: "Work" }, { id: "w2", name: "Study" }]));
// (Recording only: the pretend sites are http; real ones are https and show Veil's eye.)
const sheet = "data:text/css," + encodeURIComponent('#trust-icon-container.insecure { list-style-image: url("chrome://aether/content/icons/veil.svg") !important; fill: var(--aether-accent) !important; background: none !important; } #trust-icon-container #trust-label { display: none !important; } #statuspanel { visibility: collapse !important; }');
window.windowUtils.loadSheetUsingURIString(sheet, window.windowUtils.AUTHOR_SHEET);
// The real mouse is ignored (it may be resting over this window on the desktop): the window steps out
// from under it first, so nothing stays hovered.
window.moveTo(4000, 0); await wait(400);
window.windowUtils.disableNonTestMouseEvents(true);
window.moveTo(0, 0); window.resizeTo(1280, 825);
const sys = Services.scriptSecurityManager.getSystemPrincipal();
const open = host => gBrowser.addTab("http://" + host + "/", { triggeringPrincipal: sys });
await wait(1500);
const old = [...gBrowser.tabs];
const lumen = open("lumen.news.test"), fern = open("fernway.kitchen.test"), orbit = open("orbit.fm.test");
gBrowser.selectedTab = lumen;
for (const t of old) gBrowser.removeTab(t);
await wait(1200);
window.aetherWorkspaces.switchTo("w1"); await wait(800);
const mail = open("ledger.mail.test"), quill = open("quill.docs.test");
gBrowser.selectedTab = quill; await wait(700);
gBrowser.selectedTab = mail; await wait(500);
for (const t of gBrowser.visibleTabs) if (t !== mail && t !== quill) gBrowser.removeTab(t);
window.aetherWorkspaces.switchTo("w2"); await wait(800);
const astro = open("astro101.school.test");
gBrowser.selectedTab = astro; await wait(500);
for (const t of gBrowser.visibleTabs) if (t !== astro) gBrowser.removeTab(t);
window.aetherWorkspaces.switchTo("home"); await wait(800);
const rectsOf = async host => JSON.parse(await (await fetch(`http://${host}/__rects`, { cache: "no-store" })).text());
gBrowser.selectedTab = fern; await wait(800);
gBrowser.selectedTab = orbit; await wait(1500);
const playIn = (await rectsOf("orbit.fm.test")).play;
gBrowser.selectedTab = lumen; await wait(1500);
const storyIn = (await rectsOf("lumen.news.test")).story;
const box = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width ? [b.left, b.top, b.right, b.bottom] : null; };
const mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const content = box(gBrowser.selectedBrowser);
const play = [content[0] + (playIn[0] + playIn[2]) / 2, content[1] + (playIn[1] + playIn[3]) / 2];
const story = [content[0] + storyIn[0] + 170, content[1] + storyIn[1] + 26];

// The pointer: moved along a slight arc at a hand's pace (minimum jerk), every move logged. What it's
// over is hovered (as a mouse would: the element and all around it), and a click is the browser's own
// mousedown, mouseup and click there; in a page, the page's own button is pressed.
let at = [content[0] + (content[2] - content[0]) * 0.64, content[1] + (content[3] - content[1]) * 0.58];
const path = [], clicks = [];
const chainOf = el => { const out = []; for (let e = el; e; e = e.parentElement ?? e.getRootNode?.()?.host ?? null) out.push(e); return out; };
let hovered = [];
function hoverAt([x, y]) {
  const el = document.elementFromPoint(x, y);
  const now = el ? chainOf(el) : [];
  for (const e of hovered) if (!now.includes(e)) InspectorUtils.removePseudoClassLock(e, ":hover");
  for (const e of now) if (!hovered.includes(e)) InspectorUtils.addPseudoClassLock(e, ":hover", true);
  if (now[0] && now[0] !== hovered[0]) {
    hovered[0]?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, clientX: x, clientY: y, view: window, relatedTarget: now[0] }));
    now[0].dispatchEvent(new MouseEvent("mouseover", { bubbles: true, clientX: x, clientY: y, view: window, relatedTarget: hovered[0] ?? null }));
  }
  hovered = now;
}
const ease = u => u * u * u * (10 - 15 * u + 6 * u * u);
async function move(to, ms) {
  const from = at, t0 = performance.now(), dx = to[0] - from[0], dy = to[1] - from[1];
  const ctrl = [(from[0] + to[0]) / 2 + dy * 0.12, (from[1] + to[1]) / 2 - dx * 0.12];
  for (;;) {
    await frame();
    const u = Math.min(1, (performance.now() - t0) / ms), e = ease(u);
    at = [0, 1].map(k => (1 - e) ** 2 * from[k] + 2 * (1 - e) * e * ctrl[k] + e * e * to[k]);
    hoverAt(at);
    path.push([performance.now(), ...at]);
    if (u >= 1) return;
  }
}
const inPage = (browser, js) => browser.messageManager.loadFrameScript("data:," + encodeURIComponent(js), false);
async function click(pageJs) {
  const t = performance.now();
  const el = document.elementFromPoint(...at);
  const opts = { bubbles: true, cancelable: true, composed: true, button: 0, detail: 1, clientX: at[0], clientY: at[1], view: window };
  const pressed = pageJs ? [] : chainOf(el);
  for (const e of pressed) InspectorUtils.addPseudoClassLock(e, ":active", true);
  if (pageJs) inPage(gBrowser.selectedBrowser, pageJs); else el.dispatchEvent(new MouseEvent("mousedown", { ...opts, buttons: 1 }));
  await wait(95);
  for (const e of pressed) InspectorUtils.removePseudoClassLock(e, ":active");
  if (!pageJs) { el.dispatchEvent(new MouseEvent("mouseup", opts)); el.dispatchEvent(new MouseEvent("click", opts)); }
  clicks.push([t, performance.now()]);
}
hoverAt(at); path.push([performance.now(), ...at]);
await wait(3000);

const lensOf = () => document.querySelector("#tabbrowser-tabs > .aether-lens") ?? gBrowser.selectedTab.querySelector(".tab-background");
const wsLens = () => document.querySelector(".aether-ws-lens") ?? document.querySelector(".aether-ws[active]");
const card = () => document.querySelector(".aether-media:not([hidden]):not([aether-leaving])");
const pill = id => box(document.querySelector(`.aether-ws[data-ws="${id}"]`));
const snaps = {}, marks = {};
const snap = name => (snaps[name] = { sidebar: box(document.querySelector("sidebar-main")), content: box(gBrowser.selectedBrowser),
  tabs: gBrowser.visibleTabs.map(t => [t.label, box(t)]), ws: [...document.querySelectorAll(".aether-ws")].map(b => [b.textContent, box(b)]),
  media: box(card()), sel: box(gBrowser.selectedTab), lens: box(lensOf()) });
const mark = name => (marks[name] = performance.now());
snap("start");

// A magenta square in the corner, gone at the moment marked "sync", to line the film up with this log.
const flag = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
flag.style.cssText = "position:fixed;left:0;top:0;width:10px;height:10px;background:#ff00ff;z-index:2147483647";
document.documentElement.append(flag);
await wait(300);
const { Subprocess } = ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");
const ffmpeg = await Subprocess.call({ command: "/bin/sh", stdin: "pipe",
  arguments: ["-c", `exec ffmpeg -y -loglevel error -thread_queue_size 32 -f x11grab -draw_mouse 0 -framerate 60 -i $DISPLAY -c:v libx264 -preset ultrafast -crf 12 -pix_fmt yuv420p ${OUT}/screen.mkv 2>${OUT}/ffmpeg.log`] });
const log = [];
let recording = true;
const loop = (async () => {
  while (recording) {
    await frame();
    log.push([performance.now(), box(lensOf()), box(wsLens()), box(card()), box(gBrowser.selectedTab), gBrowser.selectedTab.hasAttribute("busy") ? 1 : 0]);
  }
})();
await wait(1500);
mark("sync"); flag.remove();
await wait(2000);

mark("tabs");
await wait(250);
await move(mid(box(fern)), 700); await wait(120); await click();
await wait(950);
await move(mid(box(orbit)), 450); await wait(100); await click();
await wait(750);
mark("play");
await move(play, 700); await wait(150); await click('content.document.getElementById("pp").click()');
await wait(900);
const playing = orbit.linkedBrowser.browsingContext.mediaController?.isPlaying ?? null;
mark("media");
await move(mid(box(lumen)), 700); await wait(100); await click();
await wait(1000);
snap("card");
const next = box(document.querySelector(".aether-media:not([aether-leaving]) .aether-media-next"));
if (next) { await move(mid(next), 600); await wait(150); await click(); }
await wait(1200);
mark("ws");
await move(mid(pill("w1")), 650); await wait(100); await click(); await wait(1250);
await move(mid(pill("w2")), 400); await wait(100); await click(); await wait(1250);
await move(mid(pill("home")), 450); await wait(100); await click(); await wait(1000);
snap("back");
mark("load");
await move(story, 800); await wait(150); await click('content.document.querySelector("[data-rec=story]").click()'); mark("story");
await wait(400);
const navigated = lumen.hasAttribute("busy");
if (!navigated) lumen.linkedBrowser.loadURI(Services.io.newURI("http://lumen.news.test/race.html"), { triggeringPrincipal: sys });
for (let i = 0; i < 200 && lumen.hasAttribute("busy"); i++) await wait(25);
mark("loaded");
await wait(1300);
mark("close");
await move(mid(box(fern)), 650); await wait(300);
const x = box(fern.querySelector(".tab-close-button"));
if (x) { await move(mid(x), 320); await wait(120); await click(); }
await wait(1300);
mark("end");
await move([content[0] + (content[2] - content[0]) * 0.62, content[1] + (content[3] - content[1]) * 0.6], 900);
await wait(3600);
recording = false;
await loop;
try { await ffmpeg.stdin.write("q"); await ffmpeg.stdin.close(); } catch {} await ffmpeg.wait();
await IOUtils.writeUTF8(`${OUT}/log.json`, JSON.stringify({ log, path, clicks, marks, snaps, play, story, dpr: window.devicePixelRatio, inner: [window.innerWidth, window.innerHeight], outer: [window.outerWidth, window.outerHeight] }));
const gaps = log.slice(1).map((f, i) => f[0] - log[i][0]);
return { frames: log.length, seconds: ((log.at(-1)[0] - log[0][0]) / 1000).toFixed(1), slowFrames: gaps.filter(g => g > 25).length, worst: Math.max(...gaps).toFixed(0),
  playing, navigated, closeButton: !!x, next: !!next, dpr: window.devicePixelRatio, inner: [window.innerWidth, window.innerHeight], outer: [window.outerWidth, window.outerHeight],
  tabs: gBrowser.visibleTabs.map(t => t.label), sidebar: snaps.start.sidebar, content, card: snaps.card.media };
