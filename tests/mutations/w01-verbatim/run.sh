#!/usr/bin/env bash
# W-01 mutation w01-verbatim (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
sed -i.bak 's/quoted exactly as written/quoted nearly as written/' "$FX_PAGES/voices.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
