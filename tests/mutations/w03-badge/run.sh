#!/usr/bin/env bash
# W-03 Part B mutation w03-badge (P4.5): adds a "Most significant" label to a figure on Data and methods; the Site checks step must fail
# Runs in the mutant worktree: bash tools/mutate.sh w03-badge
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
ORIGO_COPY_RULES="$PWD/tests/fixtures/copy-rules.fixture.json" bash deploy/site-checks-step.sh
