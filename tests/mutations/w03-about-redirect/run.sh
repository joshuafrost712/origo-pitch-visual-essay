#!/usr/bin/env bash
# W-03 Part A mutation w03-about-redirect (A5 item 10). Runs in the mutant worktree: bash tools/mutate.sh w03-about-redirect
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/check-redirects.mjs
