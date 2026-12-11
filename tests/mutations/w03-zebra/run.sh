#!/usr/bin/env bash
# W-03 Part B mutation w03-zebra (P4.5): gives Story four consecutive full-width sections alternating two backgrounds, each a different height
# Runs in the mutant worktree: bash tools/mutate.sh w03-zebra
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-tells.mjs --no-build
