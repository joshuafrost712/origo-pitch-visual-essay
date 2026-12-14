#!/usr/bin/env bash
# W-03 Part A mutation w03-page-cap (A5 item 10): 1,700 invented words added to the fixture's story
# page (20 words), so it passes the real cap (1,600 since 2026-12-14; was 1,400 words over 1,300). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
pad="$(printf 'zzpad %.0s' $(seq 1 1700))"
printf '\n<!-- id: story.pad -->\n%s\n' "$pad" >> "$FX_PAGES/story.md"
node tools/copy-scan.mjs --deck "$FX_PAGES" --figures "$FX_FIGURES"
