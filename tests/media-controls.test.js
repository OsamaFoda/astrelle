// timeout: 60
// Media controls in the sidebar: while a tab you're not on plays (a local tone, with the site's
// track details, previous/next and position, as music sites give), the card shows it, and its
// buttons reach the page: pause, play, next, mute; its words go to the tab (where it hides); ✕
// hides it. The progress line shows where it is. (Output volume is zero: nothing is heard.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setIntPref("media.autoplay.default", 0);
Services.prefs.setIntPref("media.autoplay.blocking_policy", 0);
Services.prefs.setStringPref("media.volume_scale", "0.0");
// A 60 s tone (a WAV) and a page that plays it and describes it, as a music site does.
const dir = PathUtils.join(PathUtils.profileDir, "media-test");
await IOUtils.makeDirectory(dir, { ignoreExisting: true });
const rate = 8000, seconds = 60, samples = rate * seconds;
const wav = new DataView(new ArrayBuffer(44 + samples * 2));
const text = (o, s) => [...s].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
text(0, "RIFF"); wav.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt "); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true);
wav.setUint16(22, 1, true); wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true);
text(36, "data"); wav.setUint32(40, samples * 2, true);
for (let i = 0; i < samples; i++) wav.setInt16(44 + i * 2, Math.round(Math.sin(i * 2 * Math.PI * 440 / rate) * 8000), true);
await IOUtils.write(PathUtils.join(dir, "tone.wav"), new Uint8Array(wav.buffer));
await IOUtils.writeUTF8(PathUtils.join(dir, "song.html"), `<!doctype html><title>Song page</title><audio id=a src="tone.wav" autoplay loop></audio><script>
  navigator.mediaSession.metadata = new MediaMetadata({ title: "Test Song", artist: "Test Artist" });
  navigator.mediaSession.setActionHandler("nexttrack", () => document.title = "next pressed");
  navigator.mediaSession.setActionHandler("previoustrack", () => document.title = "previous pressed");
  document.getElementById("a").addEventListener("playing", () => navigator.mediaSession.setPositionState({ duration: 60, position: 21, playbackRate: 1 }));
</script>`);
const song = gBrowser.selectedTab = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "song.html")));
await wait(3000);
if (!song.soundPlaying && Services.env.get("CI") === "true") return { ok: true, skipped: "no sound device on this machine (CI)" };
const other = gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(1500);
// (A card goes when its tab is on or done with; one that plays again gets a new card.)
let card = document.querySelector(".aether-media");
const q = s => card.querySelector(s);
const out = {
  soundPlaying: song.soundPlaying, active: song.linkedBrowser.browsingContext.mediaController.isActive,
  shown: !card.hidden, title: q(".aether-media-title").textContent, artist: q(".aether-media-artist").textContent,
  prev: !q(".aether-media-previous").hidden, next: !q(".aether-media-next").hidden, playing: q(".aether-media-play").hasAttribute("playing"),
  progress: !q(".aether-media-track").hidden,
};
// The line starts where the song has got to (21 s of 60, a little on by now), not full, and moves
// on from there by itself, a step at a time: nothing animating all the while (which had the
// window drawn on every frame of the song).
const bar = q(".aether-media-bar");
const lineNow = () => bar.getBoundingClientRect().width / q(".aether-media-track").getBoundingClientRect().width;
out.lineAt = +lineNow().toFixed(2);
await wait(1500);
out.lineGlides = lineNow() > out.lineAt + 0.005 && !bar.getAnimations().some(a => a.playState === "running");
// The card and the workspaces' row (moved down to the sidebar's foot) don't cover each other.
const cardBox = card.getBoundingClientRect(), wsBox = document.getElementById("aether-workspaces")?.getBoundingClientRect();
out.clearOfWorkspaces = !wsBox || cardBox.bottom <= wsBox.top + 1 || cardBox.top >= wsBox.bottom - 1;
out.cardBox = [Math.round(cardBox.top), Math.round(cardBox.bottom)]; out.wsBox = wsBox && [Math.round(wsBox.top), Math.round(wsBox.bottom)];
q(".aether-media-play").click(); await wait(1000);
out.pausedByCard = !song.linkedBrowser.browsingContext.mediaController.isPlaying && !q(".aether-media-play").hasAttribute("playing");
q(".aether-media-play").click(); await wait(1000);
out.playingAgain = song.linkedBrowser.browsingContext.mediaController.isPlaying;
q(".aether-media-next").click(); await wait(800);
out.nextReachedPage = song.linkedBrowser.contentTitle;
q(".aether-media-mute").click(); await wait(500);
out.muted = song.muted && q(".aether-media-mute").hasAttribute("muted");
q(".aether-media-mute").click(); await wait(300);
q(".aether-media-title").click(); await wait(800);
out.wentToTab = gBrowser.selectedTab === song && card.hidden;
gBrowser.selectedTab = other; await wait(800);
card = document.querySelector(".aether-media") ?? card;
out.backWhenAway = !card.hidden;
q(".aether-media-close").click(); await wait(900); // it slides out first
out.closed = card.hidden;
// A site without previous/next of its own: back to the start, and on to the end.
await IOUtils.writeUTF8(PathUtils.join(dir, "plain.html"), `<!doctype html><title>Plain page</title><audio id=a src="tone.wav" autoplay></audio><script>
  const a = document.getElementById("a");
  a.addEventListener("playing", () => navigator.mediaSession.setPositionState({ duration: 60, position: a.currentTime, playbackRate: 1 }), { once: true });
  a.addEventListener("seeked", () => document.title = "at " + Math.round(a.currentTime));
</script>`);
const plain = gBrowser.selectedTab = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "plain.html")));
await wait(3000);
gBrowser.selectedTab = other;
// (The tab just left waits a moment for its card, in case its video goes to the video dock.)
for (const end = Date.now() + 2000; Date.now() < end && !document.querySelector(".aether-media:not([hidden])")?.getAnimations().length;) {
  await new Promise(r => requestAnimationFrame(r));
}
card = document.querySelector(".aether-media") ?? card;
out.animatesIn = card.getAnimations().length > 0;
// Coming, it slides in from the sidebar's edge (the left here): partway, it's left of where it lands.
const coming = card.getAnimations()[0];
if (coming) {
  coming.pause();
  const length = coming.effect.getComputedTiming().duration;
  coming.currentTime = length;
  const lands = card.getBoundingClientRect().left;
  coming.currentTime = length * 0.5;
  out.slidesIn = Math.round(card.getBoundingClientRect().left - lands);
  coming.play();
}
await wait(900);
out.plainShown = !card.hidden && q(".aether-media-title").textContent === "Plain page";
out.plainButtons = !q(".aether-media-previous").hidden && !q(".aether-media-next").hidden && !q(".aether-media-next").disabled;
// The line seeks: a click halfway goes to the middle; Home, to the start.
const line = q(".aether-media-track"), lineBox = line.getBoundingClientRect();
const at = x => ({ clientX: x, clientY: lineBox.top + 1, button: 0, pointerId: 1, bubbles: true });
out.lineIsSlider = line.getAttribute("role") === "slider" && Number(line.getAttribute("aria-valuemax")) === 60;
line.dispatchEvent(new PointerEvent("pointerdown", at(lineBox.left + lineBox.width / 2)));
line.dispatchEvent(new PointerEvent("pointerup", at(lineBox.left + lineBox.width / 2)));
await wait(800);
out.clickedMiddle = plain.linkedBrowser.contentTitle;
line.focus();
line.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
await wait(800);
out.homeKey = plain.linkedBrowser.contentTitle;
q(".aether-media-next").click(); await wait(800);
out.skippedToEnd = plain.linkedBrowser.contentTitle;
const restingLeft = card.getBoundingClientRect().left;
gBrowser.selectedTab = plain; await wait(200);
out.animatesOut = card.getAnimations().length > 0;
// Going, it slides out to the sidebar's edge (the left here): frozen partway, it's well left of where it was.
const going = card.getAnimations()[0];
if (going) { going.pause(); going.currentTime = going.effect.getComputedTiming().duration * 0.45; }
out.slidesLeft = Math.round(card.getBoundingClientRect().left - restingLeft);
going?.play();
const ok = out.soundPlaying && out.shown && out.clearOfWorkspaces && out.title === "Test Song" && out.artist === "Test Artist" && out.prev && out.next && out.playing && out.progress
  && out.lineAt > 0.3 && out.lineAt < 0.6 && out.lineGlides
  && out.pausedByCard && out.playingAgain && out.nextReachedPage === "next pressed" && out.muted && out.wentToTab && out.backWhenAway && out.closed
  && out.animatesIn && out.plainShown && out.plainButtons && out.lineIsSlider && out.clickedMiddle === "at 30" && out.homeKey === "at 0" && out.skippedToEnd === "at 60" && out.animatesOut && out.slidesLeft < -40 && out.slidesIn < -20;
return { ok, ...out };
