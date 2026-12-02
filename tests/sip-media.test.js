// timeout: 45
// While Sip's autoplay saver is on, the browser's own autoplay and preloading follow it, YouTube
// may still play; switched off in Sip, the person's own settings come back within a second. A
// setting they change while it runs is theirs, through a restart and after; so is a site's rule
// of their own (here YouTube Music blocked), which the saver never replaces.
const { setSip } = ChromeUtils.importESModule("chrome://aether/content/scripts/choices.mjs");
const { sipSet, applySipMedia } = ChromeUtils.importESModule("chrome://aether/content/scripts/sip.mjs");
const wait = ms => new Promise(r => setTimeout(r, ms));
const perm = origin => Services.perms.testExactPermissionFromPrincipal(
  Services.scriptSecurityManager.createContentPrincipalFromOrigin(origin), "autoplay-media");
const int = pref => Services.prefs.getIntPref(pref);
// The person's own, before: autoplay allowed everywhere, and YouTube Music blocked.
Services.prefs.setIntPref("media.autoplay.default", 0);
Services.perms.addFromPrincipal(Services.scriptSecurityManager.createContentPrincipalFromOrigin("https://music.youtube.com"),
  "autoplay-media", Services.perms.DENY_ACTION);
await setSip(true);
await wait(1500);
const on = { autoplay: int("media.autoplay.default"), preload: int("media.preload.default"), auto: int("media.preload.auto"),
  youtube: perm("https://www.youtube.com"), music: perm("https://music.youtube.com") };
// Changed by the person while it runs; then a restart, which applies it all again.
Services.prefs.setIntPref("media.preload.auto", 2);
await applySipMedia();
const restarted = { changedKept: int("media.preload.auto") === 2, autoplay: int("media.autoplay.default") };
await sipSet({ "opt.autoplay": false });
await wait(1000);
const off = {
  autoplayTheirs: int("media.autoplay.default") === 0,
  preloadDefault: !Services.prefs.prefHasUserValue("media.preload.default"),
  changedKept: int("media.preload.auto") === 2,
  youtube: perm("https://www.youtube.com"), music: perm("https://music.youtube.com"),
};
return {
  ok: on.autoplay === 5 && on.preload === 1 && on.auto === 1 && on.youtube === Services.perms.ALLOW_ACTION && on.music === Services.perms.DENY_ACTION
    && restarted.changedKept && restarted.autoplay === 5
    && off.autoplayTheirs && off.preloadDefault && off.changedKept && off.youtube === Services.perms.UNKNOWN_ACTION && off.music === Services.perms.DENY_ACTION,
  on, restarted, off,
};
