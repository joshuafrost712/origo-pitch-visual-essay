#!/usr/bin/env bash
# W-01 mutation w01-two-screens (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
pad="$(printf 'word %.0s' $(seq 1 320))"
sed -i.bak "s/A gift buys a fixture./$pad/" "$FX_PAGES/home.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
