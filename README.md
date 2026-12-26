<p align="center"><img src="media/new-tab.webp" width="100%" alt="Astrelle's New Tab page: lightning runs from a rose glass star across folds of dark silk, beside tabs down the side"></p>

<h1 align="center">Astrelle</h1>

<p align="center"><b>A calm, smooth browser that's light on your data.</b><br>
Built on Firefox, for people whose internet is capped, slow or expensive.</p>

<p align="center">
<a href="#install"><b>Install on Linux</b></a> &nbsp;·&nbsp;
<a href="https://github.com/OsamaFoda/astrelle/releases/latest">What's new</a> &nbsp;·&nbsp;
<a href="https://github.com/OsamaFoda/astrelle/issues">Report a problem</a>
</p>

---

In much of the world, internet comes in gigabytes you pay for: a bundle that runs out, a phone shared
as a hotspot, a connection that slows down when the month is nearly over. Most browsers weren't made
with that in mind. Astrelle was, by someone who lives with it.

| | |
| --- | --- |
| **See where your data goes** | Sip, the built-in data saver, counts what every site uses and warns you before your bundle runs out. |
| **Use less of it** | Videos wait for you to play them, YouTube stays at the quality you choose, and uBlock Origin is built in to block the ads and trackers that make pages heavy. |
| **Keep it to yourself** | No account and no tracking. The one thing Astrelle asks about itself is whether there's a new version, once a day, and you can switch that off. |

## Smooth, all of it

The highlight glides from tab to tab, workspaces slide into each other, and pages dissolve in. It's
drawn by the graphics card, and nothing is drawn again while nothing moves.

<p align="center"><img src="media/astrelle-motion.avif" width="100%" alt="Astrelle in motion: the highlight gliding between tabs, music controls in the sidebar, switching workspaces, a page loading, and a tab closing"></p>

## Up to four pages at once

Side by side, stacked, or in a grid, and still one tab in your list. Drag tabs in and out, drag the
gaps to resize, and pin the whole split to keep it. `Ctrl` `Alt` `S` splits the tab you're on.

<p align="center"><img src="media/split-view.webp" width="100%" alt="A recipe and a document side by side in a split view, shown as one tab in the sidebar"></p>

## Made yours

Tabs down the side or on top, six colour themes, light and dark, frosted glass or a plain look that's
easy on older computers. **Supernova** is a living wallpaper for the New Tab page: a glass star that
charges with lightning and bursts, in your theme's colour.

<table>
<tr>
<td width="50%"><img src="media/supernova-burst.webp" alt="Supernova bursting: the star flares and a wave of light crosses the page"></td>
<td width="50%"><img src="media/settings.webp" alt="Astrelle Settings, where you choose tabs down the side or on top"></td>
</tr>
</table>

## And the small things

- **Workspaces** keep work, study and everything else apart, each with its own tabs.
- **Compact mode** (`Ctrl` `Alt` `C`) hides the bars until your mouse reaches the edge.
- **Peek** (`Shift` + click a link) opens a link over the page without leaving it.
- **Clear distractions** (`Ctrl` `Alt` `D`) blows cookie banners and pop-ups away as dust.

<details>
<summary><b>Everything else it does</b></summary>
<br>

- **One search, floating:** start typing in the address bar and it glides to the middle of the
  window, over the page. `Esc` or a click outside sends it back.
- **A command list** (`F2` or `Ctrl` `Alt` `K`): type what you want to do, and see its shortcut.
- **Media controls in the sidebar** for whatever is playing in another tab. A video keeps playing in
  the sidebar, or the page's corner, when you leave its tab.
- **Hide anything:** right-click part of a page to hide just that, on that site, for good.
- **Back to your search results** (`Ctrl` `Alt` `L`) from wherever a search took you.
- **Mistyped site endings are fixed:** type `wikipedia.ogr` and you get to wikipedia.org.
- **Data warnings** at 75%, 90% and 100% of your bundle, and when you're on pace to run out early.
- **Stronger blocking lists**, including the ones for your language and country.
- **A tour** when you first open it, and another of its settings.

</details>

**In your language:** English, Arabic (right to left throughout), French, German, Spanish,
Portuguese, Italian, Turkish, Russian, Chinese and Japanese.

## Install

For Linux, 64-bit Intel or AMD. No administrator password needed:

```bash
curl -fsSL https://raw.githubusercontent.com/OsamaFoda/astrelle/main/install.sh | bash
```

Astrelle then appears in your app list, tells you when there's a newer version, and updates itself.

<details>
<summary>Where it goes, installing from a file, and uninstalling</summary>
<br>

- It goes in `~/.local/share/astrelle/app`, for you alone, and gives you the `astrelle` command if
  `~/.local/bin` is on your PATH.
- **From a file:** download a release from the
  [Releases page](https://github.com/OsamaFoda/astrelle/releases) and [install.sh](install.sh) from
  here, then run `bash install.sh astrelle-…-linux-x86_64.tar.xz`.
- **Uninstall:** `bash install.sh --uninstall` removes Astrelle and keeps your bookmarks and settings.

</details>

Windows and macOS versions may come later.

## Is it really Firefox underneath?

Yes: Firefox ESR, Mozilla's long-term release. Websites work as they do in Firefox, and so do your
Firefox add-ons. Every day, Astrelle checks for a new Firefox ESR release and builds it, so Mozilla's
security fixes reach you quickly.

## Thanks

To everyone at Mozilla for [Firefox](https://www.mozilla.org/firefox/), and to Raymond Hill and
contributors for [uBlock Origin](https://github.com/gorhill/uBlock). Sip is also
[an add-on of its own for Firefox](https://addons.mozilla.org/firefox/addon/sip-data-saver/).
Astrelle's star was made with Google's Gemini, and much of its code was written with Claude,
Anthropic's AI.

Astrelle is free and open source, under the [Mozilla Public License 2.0](LICENSE), as Firefox is.
Want to change or build it? See [Working on Astrelle](CONTRIBUTING.md). Windows builds, when they
come, are to be signed through SignPath Foundation: [code signing policy](CODE_SIGNING_POLICY.md).
