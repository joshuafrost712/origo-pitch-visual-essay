#!/usr/bin/env bash
# W-03 Part B mutation w03-density-ci (P4.5, retargeted 2026-12-11 when Joshua moved the density gate
# from the deploy's Site checks step to a pre-push hook): a 1,800 px block on For translation teams must
# stop a push through .githooks/pre-push.d/50-figure-density.sh.
# Runs in the mutant worktree: bash tools/mutate.sh w03-density-ci
set -uo pipefail
echo "refs/heads/site-v2 $(git rev-parse HEAD) refs/heads/site-v2 0000000000000000000000000000000000000001" | bash .githooks/pre-push.d/50-figure-density.sh
