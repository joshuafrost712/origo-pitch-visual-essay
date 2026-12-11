# W-10 mutation w10-phone-top (Part C, the phone fix): citations link to the panel, not its cited row. Run: bash tools/mutate.sh w10-phone-top
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5304 node tools/check-research.mjs
