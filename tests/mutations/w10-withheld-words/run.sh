# W-10 mutation w10-withheld-words (Part C2): a text with no English shows the raw reason after "Translation not shown:" instead of the deck words. check-research must refuse. Run: bash tools/mutate.sh w10-withheld-words
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5307 node tools/check-research.mjs
