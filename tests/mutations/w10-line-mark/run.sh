# W-10 mutation w10-line-mark (contract origo-site/W-10/c1; Part B). The reader renders an ANE 'line'
# mark as a 'verse' mark, so the line legend and its count disagree. Run: bash tools/mutate.sh w10-line-mark
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-research.mjs --data-only
