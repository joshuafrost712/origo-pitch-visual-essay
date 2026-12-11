#!/usr/bin/env bash
# W-03 Part B mutation w03-route-drop (P4.5): removes #/engine from the redirect map
# Runs in the mutant worktree: bash tools/mutate.sh w03-route-drop
set -uo pipefail
node tools/check-old-routes.mjs --static
