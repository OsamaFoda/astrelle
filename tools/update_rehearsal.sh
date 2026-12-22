#!/usr/bin/env bash
# An update rehearsal, offline: what Astrelle's Update does, from one release to the next, with the
# real install.sh. Two stand-in releases are made from an installed build (the same build, named
# "-1" and "-2"); release 1 is installed into a throwaway home, started, and while it runs release 2
# is installed over it as Update does it (install.sh --while-open). Then: the running browser is
# still running, release 2 is in place, and it starts. Nothing of yours is touched (HOME and the
# data folder are throwaway), nothing is downloaded.
#
#   tools/update_rehearsal.sh [installed build]     (default ~/Applications/astrelle)
set -euo pipefail
build="${1:-$HOME/Applications/astrelle}"
here="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
pid=""
ok=false
step() { printf '%s  %s\n' "$(date +%T)" "$*"; }
# Each browser runs in a process group of its own, so stopping it stops all of its processes.
stop() { if [ -n "$pid" ]; then kill -- "-$pid" 2>/dev/null || true; sleep 2; kill -9 -- "-$pid" 2>/dev/null || true; fi; pid=""; }
cleanup() { stop; if $ok; then rm -rf "$work"; else echo "logs kept in $work"; fi; }
trap cleanup EXIT
trap 'exit 1' INT TERM

base="$(cat "$build/astrelle-release")"
step "making two stand-in releases of $base"
for n in 1 2; do
  mkdir -p "$work/r$n"
  cp -a "$build" "$work/r$n/aether"
  printf '%s\n' "${base%-*}-$n" > "$work/r$n/aether/astrelle-release"
  tar -C "$work/r$n" -cf - aether | xz -T0 -1 > "$work/astrelle-${base%-*}-$n-linux-x86_64.tar.xz"
  rm -rf "$work/r$n"
done
one="$work/astrelle-${base%-*}-1-linux-x86_64.tar.xz"
two="$work/astrelle-${base%-*}-2-linux-x86_64.tar.xz"

export HOME="$work/home" XDG_DATA_HOME="$work/home/.local/share"
mkdir -p "$HOME"
app="$XDG_DATA_HOME/astrelle/app"
step "installing release 1"
timeout 300 bash "$here/install.sh" "$one" > "$work/install-1.log" 2>&1
[ "$(cat "$app/astrelle-release")" = "${base%-*}-1" ] || { echo "FAIL release 1 didn't install"; exit 1; }

# Release 1, running.
step "starting release 1"
mkdir -p "$work/profile"
setsid "$app/aether" --headless --no-remote --profile "$work/profile" about:blank > "$work/run-1.log" 2>&1 &
pid=$!
sleep 8
kill -0 "$pid" || { echo "FAIL release 1 didn't start"; exit 1; }

# Update while it runs, with the copy of install.sh that release carries, as the Update button does.
step "updating to release 2 while it runs"
timeout 300 bash "$app/install.sh" --while-open "$two" > "$work/install-2.log" 2>&1 || { echo "FAIL install.sh --while-open:"; cat "$work/install-2.log"; exit 1; }
sleep 3
kill -0 "$pid" || { echo "FAIL the running browser went away during the update"; exit 1; }
[ "$(cat "$app/astrelle-release")" = "${base%-*}-2" ] || { echo "FAIL release 2 isn't in place"; exit 1; }
[ ! -e "$XDG_DATA_HOME/astrelle/app.old" ] && [ ! -e "$XDG_DATA_HOME/astrelle/app.new" ] || { echo "FAIL leftovers of the swap"; exit 1; }
stop

# The restart: release 2 starts, on the same profile.
step "starting release 2"
setsid "$app/aether" --headless --no-remote --profile "$work/profile" about:blank > "$work/run-2.log" 2>&1 &
pid=$!
sleep 8
kill -0 "$pid" || { echo "FAIL release 2 didn't start"; tail -5 "$work/run-2.log"; exit 1; }
grep -q "^LastPlatformDir=$app$" "$work/profile/compatibility.ini" || { echo "FAIL the profile wasn't opened by release 2"; exit 1; }
stop
ok=true
echo "ok: ${base%-*}-1 → ${base%-*}-2 while open; the running one kept running; the new one starts"
