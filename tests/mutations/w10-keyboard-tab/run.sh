# W-10 mutation w10-keyboard-tab (Part C, signing-review fix): the panel loses its foot back link, so Tab from the cited row leaves the open panel. Run: bash tools/mutate.sh w10-keyboard-tab
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5305 node tools/check-research.mjs
