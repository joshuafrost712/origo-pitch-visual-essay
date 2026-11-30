#!/usr/bin/env bash
# W-01 mutation w01-blocklist (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
printf '\n<!-- id: about.leak -->\nA zzblocked name.\n' >> "$FX_PAGES/about.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
