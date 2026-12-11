#!/usr/bin/env bash
# W-03 Part B (P4.4): checks that read the old essay at bc23193 (tag legacy-essay) through git. P4.4
# places them in this hook, not in the deploy (the deploy's checkout does fetch full history, so a later
# round could move them into Site checks):
#  - check-legacy-map.mjs: every old node has a new block or a stated reason to go;
#  - check-old-routes.mjs --static: every old tab route is in public/old-routes.js with its D4 target.
# Runs on every push that publishes something. Exit 1 on any failure.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
ZERO=0000000000000000000000000000000000000000
pushing=0
while read -r _lref lsha _rref _rsha; do
  [ -n "${lsha:-}" ] && [ "$lsha" != "$ZERO" ] && pushing=1
done
[ "$pushing" = 1 ] || exit 0
status=0
(cd "$root" && node tools/check-legacy-map.mjs) || { echo "legacy-map: refused"; status=1; }
(cd "$root" && node tools/check-old-routes.mjs --static) || { echo "old-routes: refused"; status=1; }
exit $status
