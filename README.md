<p align="center"><img src="branding-src/star-on-silk.jpg" width="720" alt="Astrelle's star: rose-gold glass on black silk"></p>

<h1 align="center">Astrelle</h1>

<p align="center"><b>A calm, smooth browser that's light on your data.</b><br>
Built on Firefox, for people whose internet is capped, slow or expensive.</p>

<p align="center"><img src="flatpak/screenshots/1-sidebar.png" width="720" alt="Astrelle with its tabs down the side, and its search floating over the New Tab page"></p>

## Why Astrelle

In much of the world, internet comes in gigabytes you pay for: a monthly bundle that runs out, a
phone you share as a hotspot, a connection that gets slow when the month is nearly over. Most browsers
were never made with that in mind. Astrelle was, by someone who lives with it.

- **It shows where your data goes.** Sip, Astrelle's built-in data saver, counts what every site
  uses, today and this month, and warns you before your bundle runs out: at 75%, 90% and 100%, and
  when you're on pace to run out early. The New Tab page shows how much you've used at a glance.
- **It uses less of it.** Videos don't play or load by themselves, YouTube stays at the quality you
  choose, and Veil blocks the ads and trackers that make pages heavy (it's uBlock Origin, with
  stronger lists).
- **Everything stays on your computer.** No account, no tracking, nothing sent anywhere. The only
  thing Astrelle asks the internet about itself is whether a new version is out, once a day, and you
  can switch that off.

## What it's like

Astrelle is meant to feel like one smooth, connected thing: the highlight glides from tab to tab,
workspaces slide into each other, panels and the media player come and go from the edges.

<p align="center"><img src="media/astrelle-motion.avif" width="800" alt="Astrelle in motion: the highlight gliding between tabs, music controls in the sidebar, switching workspaces, a page loading with the star, and a tab closing"></p>

- **Tabs down the side**, with the address bar above them, like Arc and Zen. Prefer tabs on top?
  One click in Settings.
- **Compact mode** (`Ctrl` `Alt` `C`) hides the bars until your mouse reaches the edge, so pages get
  the whole window.
- **Workspaces** keep work, study and everything else apart, each with its own tabs.
- **One search, floating:** start typing in the address bar and it glides to the middle of the
  window, over the page, with everything it finds, like Zen.
- **Split view** for up to four tabs, in the layout you pick, each page resizable and movable;
  drag tabs in and out, and pin a whole split. **Peek** (`Shift` + click a link) opens a link over
  the page without leaving it.
- **A command list** (`F2` or `Ctrl` `Alt` `K`): type what you want to do, and see every shortcut
  as you go.
- **Mistyped site endings are fixed:** type `wikipedia.ogr` and Astrelle goes to wikipedia.org, and
  tells you.
- **Media controls in the sidebar** for whatever is playing in another tab: pause, skip, and drag
  along the line to move through it. A video keeps playing in the sidebar when you leave its tab.
- **Clear distractions** (`Ctrl` `Alt` `D`): cookie banners, chat bubbles and pop-ups blow away as
  dust.
- **Frosted Glass**, over your wallpaper or a picture of your own, or a plain, calm look that's easy
  on older computers. Six colour themes, light and dark.
- **In your language:** English, Arabic (right to left throughout), French, German, Spanish,
  Portuguese, Italian, Turkish, Russian, Chinese and Japanese.

<p align="center"><img src="flatpak/screenshots/2-settings.png" width="720" alt="Astrelle Settings in dark mode"></p>

Underneath it's Firefox ESR, Mozilla's long-term release, so websites work as they do in Firefox,
your Firefox add-ons work, and security fixes arrive as soon as Mozilla ships them: Astrelle checks
for a new ESR release every day and builds it.

## Install

On Linux (64-bit Intel or AMD), for you alone, with no administrator password:

```bash
curl -fsSL https://raw.githubusercontent.com/OsamaFoda/astrelle/main/install.sh | bash
```

It puts Astrelle in `~/.local/share/astrelle/app`, adds it to your app list, and gives you the
`astrelle` command. Astrelle tells you when there's a newer version and updates itself in place;
running the command again does the same. Already downloaded a release from the Releases page?
`bash install.sh aether-…-linux-x86_64.tar.xz` installs that one. `bash install.sh --uninstall`
removes Astrelle, keeping your bookmarks and settings.

A Flatpak (for Flathub) is on its way. Windows and macOS builds may come later; to try it on
one now, see [kit/README.md](kit/README.md).

## Thanks

Astrelle stands on [Firefox](https://www.mozilla.org/firefox/) and the work of everyone at Mozilla,
and on [uBlock Origin](https://github.com/gorhill/uBlock) by Raymond Hill and its contributors. Sip,
the data saver, is its own add-on: [Sip on addons.mozilla.org](https://addons.mozilla.org/firefox/addon/sip-data-saver/).
The picture at the top (Astrelle's star on its Silk wallpaper) was made with Google's Gemini.

Astrelle is free and open source, under the [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/),
as Firefox is.

## For developers

Builds happen on GitHub's servers, not on a home connection: Mozilla's source is about 800 MB per
version. Every day a GitHub Action checks for a new Firefox ESR security release and, when there is
one, builds it with Astrelle's changes and publishes it under Releases. To build your own changes,
start the Build workflow by hand: `gh workflow run build.yml`. One build takes about three hours.

Astrelle's interface (`ui/`) is loaded by Firefox's autoconfig and can be linked into an installed
build, so changes show on a restart without a rebuild. Its checks run in real browsers with
throwaway profiles: `python3 tools/test.py`.

| Path | What it is |
| --- | --- |
| `ui/` | Astrelle's interface: scripts, styles, pages (Settings, welcome, New Tab), translations |
| `tests/` | The checks, each run in a browser of its own (`tools/test.py`) |
| `release.env` | Which ESR line Astrelle follows, and the program's names |
| `mozconfig` | Firefox build options |
| `overlay/` | Astrelle's own files, copied into Firefox at the same paths |
| `patches/` | Changes to Firefox's own files, applied in name order |
| `branding/`, `branding-src/` | The icon and its sources |
| `flatpak/` | The Flatpak package |
| `scripts/prepare.sh` | Downloads and verifies the source, applies overlay and patches |
| `.github/workflows/build.yml` | The daily check, the checks and the build |

Once a year Mozilla starts a new ESR line: change `ESR_MAJOR` in `release.env` and re-check every
patch.

## Code signing

Windows builds aren't signed yet (signing is planned through SignPath Foundation once Astrelle is better known); see the [code signing policy](CODE_SIGNING_POLICY.md).
