#!/usr/bin/env bash
# W-07 mutation: a path key added to a passage; the build-time validation must refuse it.
set -uo pipefail
npx astro build 2>&1 | grep -E "field not allowed|error" | head -5
exit ${PIPESTATUS[0]}
