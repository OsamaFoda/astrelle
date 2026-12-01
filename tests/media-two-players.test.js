// timeout: 60
// Two tabs playing (YouTube and YouTube Music, say) while you are on another: a card each, the one
// heard last on top, each with its own track, and each card's buttons reach its own tab; on one of
// the tabs, only the other's card stays; closing one (✕ pauses it), the other keeps its place and
// settles without a jump.
// (Output volume is zero: nothing is heard.)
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
const page = (name, title) => IOUtils.writeUTF8(PathUtils.join(dir, name), `<!doctype html><title>${title} page</title><audio id=a src="tone.wav" autoplay loop></audio><script>
  navigator.mediaSession.metadata = new MediaMetadata({ title: "${title}", artist: "Test" });
</script>`);
await IOUtils.write(PathUtils.join(dir, "tone.wav"), new Uint8Array(wav.buffer));
await page("video.html", "Video");
await page("music.html", "Music");
const video = gBrowser.selectedTab = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "video.html")));
await wait(2500);
const music = gBrowser.selectedTab = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "music.html")));
await wait(2500);
if (!music.soundPlaying && Services.env.get("CI") === "true") return { ok: true, skipped: "no sound device on this machine (CI)" };
const other = gBrowser.selectedTab = gBrowser.addTrustedTab("about:robots");
await wait(1500);
const titles = () => [...document.querySelectorAll(".aether-media:not([hidden])")].map(c => c.querySelector(".aether-media-title").textContent);
const out = { both: titles() };
// The second card's pause reaches its own tab, not the first's.
document.querySelectorAll(".aether-media:not([hidden])")[1]?.querySelector(".aether-media-play").click();
await wait(1000);
out.ownTab = !video.linkedBrowser.browsingContext.mediaController.isPlaying && music.linkedBrowser.browsingContext.mediaController.isPlaying;
gBrowser.selectedTab = music;
await wait(1200);
out.onMusic = titles();
video.linkedBrowser.browsingContext.mediaController.play();
gBrowser.selectedTab = other;
await wait(1500);
// Closing the top card: it pauses its own tab and goes from where it is; the card under it stays
// the one under it (not swapped above it), and settles without a jump.
const [topCard, lowCard] = document.querySelectorAll(".aether-media:not([hidden])");
const topTab = [video, music].find(t => t.label.startsWith(topCard.querySelector(".aether-media-title").textContent));
const tops = [lowCard.getBoundingClientRect().top];
topCard.querySelector(".aether-media-close").click();
const order = () => { const all = [...document.querySelectorAll(".aether-media")]; return all.indexOf(lowCard) > all.indexOf(topCard) || !topCard.isConnected; };
let keptOrder = true;
const began = performance.now();
while (performance.now() - began < 1200) {
  await new Promise(r => requestAnimationFrame(r));
  keptOrder &&= order();
  tops.push(lowCard.getBoundingClientRect().top);
}
const steps = tops.slice(1).map((t, i) => t - tops[i]);
out.keptOrder = keptOrder;
out.closedPaused = !topTab.linkedBrowser.browsingContext.mediaController.isPlaying;
out.settles = Math.max(...steps.map(Math.abs)) < 40 && steps.every(d => d >= -0.5);
return { ok: out.both.join() === "Music,Video" && out.ownTab && out.onMusic.join() === "Video" && out.keptOrder && out.closedPaused && out.settles, ...out, steps: steps.map(Math.round).filter(Boolean).join(" ") };
