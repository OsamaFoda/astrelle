#!/bin/bash
# Astrelle's test kit for a Mac: puts Astrelle's interface (ui/) into Firefox ESR, the Firefox that
# Astrelle is built on. It still says Firefox, with Firefox's icon; the rest is Astrelle.
# Run from the downloaded Astrelle folder, in Terminal:    bash kit/install-mac.sh
# Firefox ESR somewhere other than /Applications/Firefox.app:   bash kit/install-mac.sh /path/to/Firefox.app
# Undo:   bash kit/install-mac.sh --remove
set -euo pipefail
remove=false
[ "${1:-}" = "--remove" ] && { remove=true; shift; }
APP="${1:-/Applications/Firefox.app}"
if [ ! -d "$APP/Contents/Resources" ]; then
  echo "Firefox ESR isn't at $APP. Install it first (mozilla.org/firefox/enterprise), or give its place." >&2
  exit 1
fi
HERE="$(cd "$(dirname "$0")/.." && pwd)"
RES="$APP/Contents/Resources"
rm -rf "$RES/aether-ui" "$RES/aether.cfg" "$RES/defaults/pref/autoconfig.js" "$RES/distribution/policies.json"
rm -f "$RES"/distribution/extensions/sip@*.xpi
if ! $remove; then
  # As Astrelle's own builds have them (scripts/install_ui.sh): its interface, its settings
  # (Veil's among them) and Sip, built in.
  cp -R "$HERE/ui" "$RES/aether-ui"
  cp "$HERE/ui/aether.cfg" "$RES/aether.cfg"
  mkdir -p "$RES/defaults/pref" "$RES/distribution/extensions"
  cp "$HERE/ui/autoconfig.js" "$RES/defaults/pref/autoconfig.js"
  cp "$HERE/ui/policies.json" "$RES/distribution/policies.json"
  cp "$HERE"/ui/extensions/*.xpi "$RES/distribution/extensions/"
fi
# Its files changed, macOS won't open it as Mozilla signed it: signed again, by this Mac.
codesign --force --deep --sign - "$APP"
xattr -dr com.apple.quarantine "$APP" 2>/dev/null || true
if $remove; then echo "Astrelle's interface removed: it's plain Firefox again."; else echo "Done: open Firefox (quit it first if it's open)."; fi
