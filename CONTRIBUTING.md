# Working on Astrelle

Builds happen on GitHub's servers, not on a home connection: Mozilla's source is about 800 MB per
version. Every day a GitHub Action checks for a new Firefox ESR security release and, when there is
one, builds it with Astrelle's changes into a draft release, published once it's been checked. To
build your own changes, start the Build workflow by hand: `gh workflow run build.yml`. One build
takes about two hours; the interface checks run first, so a broken change stops within minutes.

Astrelle's interface (`ui/`) is loaded by Firefox's autoconfig, so it can be linked into an
installed build (`scripts/install_ui.sh <install-dir> --link`) and changes show on a restart,
without a rebuild. Its checks, nearly 250 of them, each run in a real browser with a throwaway
profile: `python3 tools/test.py`.

| Path | What it is |
| --- | --- |
| `ui/` | Astrelle's interface: scripts, styles, pages (Settings, welcome, New Tab), translations, and the bundled Sip |
| `tests/` | The checks, each run in a browser of its own (`tools/test.py`) |
| `tools/` | The test runner, and tools for screenshots, the film, translations, and rehearsing installs and updates |
| `install.sh` | The installer, which also updates and uninstalls |
| `release.env` | Which ESR line Astrelle follows, and the program's names |
| `mozconfig` | Firefox build options |
| `overlay/` | Astrelle's own files, copied into Firefox at the same paths |
| `patches/` | Changes to Firefox's own files, applied in name order |
| `scripts/` | `prepare.sh` downloads and verifies the source and applies overlay and patches; `install_ui.sh` puts `ui/` into a build |
| `branding/`, `branding-src/` | The icon and its sources |
| `media/` | The README's pictures, and the film of Astrelle in motion |
| `flatpak/` | A Flatpak of a release, built by `flatpak.yml` (not on Flathub) |
| `kit/` | A test kit for Mac and Windows: Astrelle's interface in Firefox ESR |
| `.github/workflows/` | `build.yml`: the daily check, the checks and the Linux build; `build-desktop.yml`: Windows and macOS test builds; `flatpak.yml`; `gather-release.yml` |

Once a year Mozilla starts a new ESR line: change `ESR_MAJOR` in `release.env` and re-check every
patch.
