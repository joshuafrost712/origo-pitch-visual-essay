#!/usr/bin/env bash
# W-03 Part B mutation w03-overlay-return (P4.5): gives the workspace screenshot a data-enlarge trigger; the Site checks step must fail
# Runs in the mutant worktree: bash tools/mutate.sh w03-overlay-return
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
ORIGO_COPY_RULES="$PWD/tests/fixtures/copy-rules.fixture.json" bash deploy/site-checks-step.sh
