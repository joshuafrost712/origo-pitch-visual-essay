#!/usr/bin/env bash
# W-03 Part A mutation w03-figure-gap (A5 item 10). Runs in the mutant worktree: bash tools/mutate.sh w03-figure-gap
set -uo pipefail
node tools/check-figure-density.mjs
