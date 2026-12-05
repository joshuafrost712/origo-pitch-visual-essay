#!/usr/bin/env bash
# W-07 mutation: every link to /witness/ leaves the header routes (Home is the only one today);
# check-tells check 10 must report the secondary route unreachable.
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-tells.mjs --no-build 2>&1 | grep -E "nav secondary|tells check"
exit ${PIPESTATUS[0]}
