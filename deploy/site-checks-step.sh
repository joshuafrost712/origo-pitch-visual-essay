#!/usr/bin/env bash
# Origo site W-03 Part B (D6, P4.4): the deploy's "Site checks" step, as one script so its mutations can
# run it without a deploy. Runs against the dist/ the Build step made, served under the base its HTML
# was built for ("/" or "/preview/"); it never rebuilds (every check gets --no-build or never builds).
#   ORIGO_COPY_RULES=<rules file> bash deploy/site-checks-step.sh
# Runs every check, then exits 1 if any failed. check-demos exits 2 without the rules file.
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
[ -f dist/index.html ] || { echo "site-checks: no dist/ (the Build step makes it)"; exit 2; }
status=0
run() {
  echo "== $*"
  "$@" || { echo "site-checks: failed: $*"; status=1; }
}
run node tools/check-island-copy.mjs
run node tools/check-demos.mjs --no-build
run node tools/check-screens.mjs --no-build
run node tools/check-tells.mjs --no-build --only 10
run node tools/check-overlap.mjs   # feedback 2026-12-15b: no text covered by other text or boxes, 1360 and 390
run node tools/check-enhance.mjs   # plan 2026-12-17: church tabs and story chapter rail, with and without JS
# check-figure-density.mjs is not here: its caps were set on macOS and Linux Chromium sets the same
# fonts taller (Story 1,808 px in CI against 1,671 locally), so it runs from the pre-push hook
# .githooks/pre-push.d/50-figure-density.sh instead (Joshua, 2026-12-11; W-03 Part B build record).
[ "$status" = 0 ] && echo "site checks: ok"
exit $status
