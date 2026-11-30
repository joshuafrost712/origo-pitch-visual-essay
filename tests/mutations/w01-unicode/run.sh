#!/usr/bin/env bash
# W-01 mutation w01-unicode (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
printf '\n<!-- id: home.term -->\nA zzte\xcc\x81rm here.\n' >> "$FX_PAGES/home.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
