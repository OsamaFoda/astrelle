// timeout: 60
// A tab playing in a pane of the split view you're on is on screen: no media card for it in the
// sidebar; going to another tab, its card comes.
// (Output volume is zero: nothing is heard.)
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
Services.prefs.setIntPref("media.autoplay.default", 0);
Services.prefs.setIntPref("media.autoplay.blocking_policy", 0);
Services.prefs.setStringPref("media.volume_scale", "0.0");
const dir = PathUtils.join(PathUtils.profileDir, "media-split-test");
await IOUtils.makeDirectory(dir, { ignoreExisting: true });
const rate = 8000, samples = rate * 60;
const wav = new DataView(new ArrayBuffer(44 + samples * 2));
const text = (o, s) => [...s].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
text(0, "RIFF"); wav.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt "); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true);
wav.setUint16(22, 1, true); wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true);
text(36, "data"); wav.setUint32(40, samples * 2, true);
for (let i = 0; i < samples; i++) wav.setInt16(44 + i * 2, Math.round(Math.sin(i * 2 * Math.PI * 440 / rate) * 8000), true);
await IOUtils.write(PathUtils.join(dir, "tone.wav"), new Uint8Array(wav.buffer));
await IOUtils.writeUTF8(PathUtils.join(dir, "song.html"), `<!doctype html><title>Song page</title><audio id=a src="tone.wav" autoplay loop></audio><script>
  navigator.mediaSession.metadata = new MediaMetadata({ title: "Split Song", artist: "Test" });
</script>`);
const song = gBrowser.selectedTab = gBrowser.addTrustedTab(PathUtils.toFileURI(PathUtils.join(dir, "song.html")));
await wait(2500);
if (!song.soundPlaying && Services.env.get("CI") === "true") return { ok: true, skipped: "no sound device on this machine (CI)" };
const other = gBrowser.addTrustedTab("about:robots");
const third = gBrowser.addTrustedTab("about:mozilla");
gBrowser.addTabSplitView([song, other]);
gBrowser.selectedTab = other;
await wait(1500);
const card = () => [...document.querySelectorAll("sidebar-main > .aether-media")].find(c => !c.hidden && !c.hasAttribute("aether-leaving"));
const out = { playing: song.soundPlaying };
out.noCardOnScreen = !card();
gBrowser.selectedTab = third;
await wait(1500);
out.cardWhenAway = !!card();
Services.prefs.clearUserPref("media.autoplay.default");
Services.prefs.clearUserPref("media.autoplay.blocking_policy");
Services.prefs.clearUserPref("media.volume_scale");
return { ok: Object.values(out).every(Boolean), ...out };
