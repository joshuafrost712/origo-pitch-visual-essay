#!/usr/bin/env bash
# W-03 Part B mutation w03-screen-stamp-drop (P4.5): stops Home stamping data-screen (the Txt renderer drops the field)
# Runs in the mutant worktree: bash tools/mutate.sh w03-screen-stamp-drop
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-screens.mjs --no-build
