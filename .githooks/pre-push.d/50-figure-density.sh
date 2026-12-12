#!/usr/bin/env bash
# W-03 Part A gate, moved here from the deploy's Site checks step by W-03 Part B (Joshua, 2026-12-11):
# check-figure-density.mjs (a fresh build, then every page at 390 by 844: no run of text longer than
# 1,688 px between figures, per-figure word budgets). Its caps were set on macOS, and Linux Chromium in
# Actions sets the same fonts taller, so it runs on the Mac where it was calibrated. Gap: a commit that
# skips local hooks (W-05's browser editor) skips this check; W-05 must close that before it ships.
# Runs on every push that publishes something. Exit 1 on any failure.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
ZERO=0000000000000000000000000000000000000000
pushing=0
while read -r _lref lsha _rref _rsha; do
  [ -n "${lsha:-}" ] && [ "$lsha" != "$ZERO" ] && pushing=1
done
[ "$pushing" = 1 ] || exit 0
(cd "$root" && node tools/check-figure-density.mjs) || { echo "figure-density: refused"; exit 1; }
