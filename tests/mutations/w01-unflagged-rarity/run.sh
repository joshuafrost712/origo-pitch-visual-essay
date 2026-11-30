#!/usr/bin/env bash
# W-01 mutation w01-unflagged-rarity (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
printf '\n<!-- id: about.fig -->\nScored 4.2zz\xcf\x83 here.\n' >> "$FX_PAGES/about.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
