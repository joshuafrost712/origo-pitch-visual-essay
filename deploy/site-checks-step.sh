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
run node tools/check-figure-density.mjs --no-build
[ "$status" = 0 ] && echo "site checks: ok"
exit $status
