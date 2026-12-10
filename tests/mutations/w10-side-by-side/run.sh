# W-10 mutation w10-side-by-side (contract origo-site/W-10/c1). Run: bash tools/mutate.sh w10-side-by-side
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5303 node tools/check-research.mjs
