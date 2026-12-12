# W-10 mutation w10-no-original-pin (contract origo-site/W-10/c1; Part B). The study stops listing its
# one text with no original (Mesha), so an unlisted no-original text must fail the page check.
# Run: bash tools/mutate.sh w10-no-original-pin
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-research.mjs --data-only
