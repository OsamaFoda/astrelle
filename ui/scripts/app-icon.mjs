// Astrelle's star, everywhere: alone on its pages and their tabs, in the colour theme's colour
// (icons/star-*.png; its own rose gold, icons/star.png, is Rose's), and as itself in the address bar
// and About, and on a black rounded square as the app icon (icons/astrelle.svg), which needs something
// behind it: the window (builds carry it, from branding/), the launcher, the Flatpak. Both built by
// branding-src/icon.py. The desktop takes the icon from Astrelle's
// launcher (aether.desktop in ~/.local/share/applications), so this keeps a copy of the icon beside
// it and points the launcher at the copy: a launcher that showed an icon chosen before (there were
// several, once) shows this one. In the Flatpak, the icon is its package's (from branding/ too).

const { AppConstants } = ChromeUtils.importESModule("resource://gre/modules/AppConstants.sys.mjs");
import { DEFAULT_PALETTE, PALETTES } from "./palette.mjs";

export const ICON_URL = "chrome://aether/content/icons/astrelle.svg";
export const STAR_URL = "chrome://aether/content/icons/star.png";

export function iconURL() {
  return ICON_URL;
}

// The star in the colour theme's colour.
export function starURL() {
  const palette = Services.prefs.getStringPref("aether.palette", DEFAULT_PALETTE);
  return PALETTES.includes(palette) && palette !== "rose" ? `chrome://aether/content/icons/star-${palette}.png` : STAR_URL;
}

export function inFlatpak() {
  return !!Services.env.get("FLATPAK_ID");
}

function dataHome() {
  return Services.env.get("XDG_DATA_HOME") ||
    PathUtils.join(Services.dirsvc.get("Home", Ci.nsIFile).path, ".local", "share");
}

// The copy is named after what's in it (astrelle-<hash>.svg): the desktop remembers an icon by its
// file name, so a new icon under the old name kept showing the old one until the next login.
// Older copies, and the icons once offered to choose from, are removed.
export async function updateLauncher() {
  const launcher = PathUtils.join(dataHome(), "applications", "aether.desktop");
  if (!(await IOUtils.exists(launcher))) return;
  const source = Cc["@mozilla.org/chrome/chrome-registry;1"].getService(Ci.nsIChromeRegistry)
    .convertChromeURL(Services.io.newURI(ICON_URL)).QueryInterface(Ci.nsIFileURL).file.path;
  const bytes = await IOUtils.read(source);
  const hash = Cc["@mozilla.org/security/hash;1"].createInstance(Ci.nsICryptoHash);
  hash.init(Ci.nsICryptoHash.SHA256);
  hash.update(bytes, bytes.length);
  const name = `astrelle-${[...hash.finish(false)].slice(0, 6).map(c => c.charCodeAt(0).toString(16).padStart(2, "0")).join("")}.svg`;
  const folder = PathUtils.join(dataHome(), "aether", "icons");
  const copy = PathUtils.join(folder, name);
  await IOUtils.makeDirectory(folder);
  if (!(await IOUtils.exists(copy))) await IOUtils.write(copy, bytes);
  const text = await IOUtils.readUTF8(launcher);
  const updated = text.replace(/^Icon=.*$/m, `Icon=${copy}`);
  if (updated !== text) await IOUtils.writeUTF8(launcher, updated);
  for (const file of await IOUtils.getChildren(folder)) {
    if (file !== copy && file.endsWith(".svg")) await IOUtils.remove(file);
  }
}

let started = false;

// Once per run, not per window.
export function init() {
  if (started || AppConstants.platform !== "linux") return;
  started = true;
  Services.prefs.clearUserPref("aether.appIcon"); // the icon once chosen, of several
  updateLauncher().catch(e => console.error("Astrelle: app icon", e));
}
