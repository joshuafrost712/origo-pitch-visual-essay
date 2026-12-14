# W-10 mutation w10-en-notice (Part C3): the no-English notice is pushed out of view (re-cut in Part C5: since the feedback batch's excerpt (c31c744) a reader lands on a short excerpt of Quintus' whole-book row, so losing sticky alone no longer hides the notice on landing and the C3 patch stayed green; this patch moves the notice 3000px down inside the open panel), so a reader who lands on Quintus no longer sees it. check-research must refuse at 1360 and at 390. Run: bash tools/mutate.sh w10-en-notice
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5308 node tools/check-research.mjs
