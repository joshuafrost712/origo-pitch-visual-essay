#!/usr/bin/env bash
# W-07 mutation: the page drops the panel of citation 1; check-witness must report the orphan.
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5301 node tools/check-research.mjs
