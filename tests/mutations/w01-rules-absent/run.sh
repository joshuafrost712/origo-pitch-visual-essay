#!/usr/bin/env bash
# W-01 mutation w01-rules-absent (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
export ORIGO_COPY_RULES="$OUT/absent.json"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
