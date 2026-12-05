#!/usr/bin/env bash
# W-07 mutation: a secondary-literature passage given text; the build-time validation must refuse it.
set -uo pipefail
npx astro build 2>&1 | grep -E "secondary text|error" | head -5
exit ${PIPESTATUS[0]}
