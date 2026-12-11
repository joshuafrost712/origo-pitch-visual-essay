#!/usr/bin/env bash
# W-03 Part B mutation w03-empty-rules (P4.5): runs the Copy scan step with ORIGO_COPY_RULES_JSON set to an empty string
# Runs in the mutant worktree: bash tools/mutate.sh w03-empty-rules
set -uo pipefail
ORIGO_COPY_RULES_JSON="" bash deploy/copy-scan-step.sh dist
