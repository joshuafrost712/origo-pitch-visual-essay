#!/usr/bin/env bash
# W-01 mutation w01-verbatim-untagged (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
sed -i.bak "s/ verbatim: essay-content.json@$FX_SHA#fx-para-1.text//" "$FX_PAGES/story.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
