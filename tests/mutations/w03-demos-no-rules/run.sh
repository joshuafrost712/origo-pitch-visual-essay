#!/usr/bin/env bash
# W-03 Part B mutation w03-demos-no-rules (P4.5): runs check-demos.mjs with ORIGO_COPY_RULES unset
# Runs in the mutant worktree: bash tools/mutate.sh w03-demos-no-rules
set -uo pipefail
env -u ORIGO_COPY_RULES node tools/check-demos.mjs --no-build
