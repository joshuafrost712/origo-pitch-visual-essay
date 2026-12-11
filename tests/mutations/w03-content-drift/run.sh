#!/usr/bin/env bash
# W-03 Part A mutation w03-content-drift (A5 item 10). Runs in the mutant worktree: bash tools/mutate.sh w03-content-drift
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/deck-to-content.mjs --check
