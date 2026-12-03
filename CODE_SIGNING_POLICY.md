# Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

## What is signed

Astrelle's Windows builds: the program and its libraries (`aether.exe` and the `.dll` files beside
it). They are built from this repository's source by GitHub Actions
([build-desktop.yml](.github/workflows/build-desktop.yml)), never on a personal computer, and only
from the `main` branch. Nothing built elsewhere, and nothing that isn't Astrelle's own build, is
signed.

## Team roles

- Committers and reviewers: [Osama Foda](https://github.com/OsamaFoda) (the maintainer)
- Approvers: [Osama Foda](https://github.com/OsamaFoda)

Every release is approved by hand before it is signed. The maintainer's GitHub and SignPath
accounts use two-factor authentication.

## Privacy

Astrelle is a web browser: it connects to the sites you visit. Beyond that, it connects only:

- once a day, to GitHub, to see whether a newer Astrelle is out (no personal data is sent; this can
  be turned off in Astrelle Settings);
- to Mozilla's add-on site, when you turn on protection (Veil, which is uBlock Origin) or download a
  language;
- to the services Firefox itself uses, such as Safe Browsing's lists of dangerous sites.

Sip, the data saver it comes with, keeps everything on your device and sends nothing anywhere.
