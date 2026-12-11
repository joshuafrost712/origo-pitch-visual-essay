#!/usr/bin/env bash
# W-03 Part A mutation w03-page-cap (A5 item 10): 1,400 invented words added to the fixture's story
# page (20 words), so it passes the real 1,300 cap. Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
pad="$(printf 'zzpad %.0s' $(seq 1 1400))"
printf '\n<!-- id: story.pad -->\n%s\n' "$pad" >> "$FX_PAGES/story.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
