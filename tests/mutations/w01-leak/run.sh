#!/usr/bin/env bash
# W-01 mutation w01-leak (spec criterion 8). Runs in the mutant worktree.
set -uo pipefail
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
eval "$(node tests/lib/copy-fixture.mjs "$OUT")"
export GIT_AUTHOR_NAME=fx GIT_AUTHOR_EMAIL=fx@example.invalid GIT_COMMITTER_NAME=fx GIT_COMMITTER_EMAIL=fx@example.invalid
mkdir -p tools && printf 'const z = "zzblocked"\n' > tools/w01-leak-probe.mjs
git add tools/w01-leak-probe.mjs && git commit -qm 'add a probe'
node tools/copy-scan.mjs --diff HEAD~1..HEAD
