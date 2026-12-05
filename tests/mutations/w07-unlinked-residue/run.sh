#!/usr/bin/env bash
# W-07 mutation: a bare chapter:verse reference appears in the report body with no link and no
# row in witness-unlinked.json (what the parser gap left before the fix); check-witness must fail.
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5286 node tools/check-witness.mjs
