// The desktop launcher shows Astrelle's icon from a copy named after what's in it
// (astrelle-<hash>.svg): the desktop remembers icons by file name, so under the old name a new icon
// kept showing the old one. Older copies go. In this test's own data folder (dev.py's XDG_DATA_HOME).
const { updateLauncher, ICON_URL } = ChromeUtils.importESModule("chrome://aether/content/scripts/app-icon.mjs");
const data = Services.env.get("XDG_DATA_HOME");
const launcher = PathUtils.join(data, "applications", "aether.desktop");
const folder = PathUtils.join(data, "aether", "icons");
await IOUtils.makeDirectory(PathUtils.parent(launcher));
await IOUtils.makeDirectory(folder);
await IOUtils.writeUTF8(PathUtils.join(folder, "astrelle.svg"), "<svg>old</svg>");
await IOUtils.writeUTF8(PathUtils.join(folder, "aurora.svg"), "<svg>older</svg>");
await IOUtils.writeUTF8(launcher, `[Desktop Entry]\nName=Astrelle\nIcon=${PathUtils.join(folder, "astrelle.svg")}\n`);
await updateLauncher();
const icon = (await IOUtils.readUTF8(launcher)).match(/^Icon=(.*)$/m)[1];
const files = (await IOUtils.getChildren(folder)).map(f => PathUtils.filename(f));
const same = (await IOUtils.readUTF8(icon)) === (await (await fetch(ICON_URL)).text());
await updateLauncher(); // again: nothing changes
const again = (await IOUtils.readUTF8(launcher)).match(/^Icon=(.*)$/m)[1];
const ok = /\/astrelle-[0-9a-f]{12}\.svg$/.test(icon) && same && files.length === 1 && again === icon;
return { ok, icon: PathUtils.filename(icon), files, same };
