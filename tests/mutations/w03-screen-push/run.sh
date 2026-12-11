#!/usr/bin/env bash
# W-03 Part B mutation w03-screen-push (P4.5): moves the hero (three screen 1 blocks) below the stages on Home
# Runs in the mutant worktree: bash tools/mutate.sh w03-screen-push
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-screens.mjs --no-build
