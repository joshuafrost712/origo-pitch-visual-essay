# W-10 mutation w10-internal-page (Part C2): a process word (research/akris.md) in the page words. check-research must refuse. Run: bash tools/mutate.sh w10-internal-page
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5306 node tools/check-research.mjs
