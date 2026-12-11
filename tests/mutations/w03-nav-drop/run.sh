#!/usr/bin/env bash
# W-03 Part B mutation w03-nav-drop (P4.5): removes the Research link from the header menu
# Runs in the mutant worktree: bash tools/mutate.sh w03-nav-drop
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-tells.mjs --no-build --only 10
