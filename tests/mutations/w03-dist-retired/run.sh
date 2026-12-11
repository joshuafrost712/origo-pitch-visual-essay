#!/usr/bin/env bash
# W-03 Part B mutation w03-dist-retired (P4.5): adds the fixture's invented retired term to a built page and runs the Copy scan step with the fixture rules
# Runs in the mutant worktree: bash tools/mutate.sh w03-dist-retired
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
sed -i.bak 's|</main>|<p>Origo will zzstay zzfree.</p></main>|' dist/story/index.html && rm dist/story/index.html.bak
ORIGO_COPY_RULES_JSON="$(cat tests/fixtures/copy-rules.fixture.json)" bash deploy/copy-scan-step.sh dist
