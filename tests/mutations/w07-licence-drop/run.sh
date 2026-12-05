#!/usr/bin/env bash
# W-07 mutation: one licence line removed from passages.json; the build-time validation must refuse it.
set -uo pipefail
npx astro build 2>&1 | grep -E "licence missing|error" | head -5
exit ${PIPESTATUS[0]}
