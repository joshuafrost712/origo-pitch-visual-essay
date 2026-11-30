#!/usr/bin/env bash
# W-01 mutation w01-leak-msg (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
export GIT_AUTHOR_NAME=fx GIT_AUTHOR_EMAIL=fx@example.invalid GIT_COMMITTER_NAME=fx GIT_COMMITTER_EMAIL=fx@example.invalid
git commit -q --allow-empty -m 'mention zzblocked in a message'
node tools/copy-scan.mjs --diff HEAD~1..HEAD
