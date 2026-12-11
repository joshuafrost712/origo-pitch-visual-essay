# W-10 mutation w10-en-notice (Part C3): the no-English notice loses its sticky position, so a reader who lands mid-book (Quintus' whole-book row) no longer sees it. check-research must refuse at 1360 and at 390. Run: bash tools/mutate.sh w10-en-notice
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5308 node tools/check-research.mjs
