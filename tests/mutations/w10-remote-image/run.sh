# W-10 mutation w10-remote-image (Part C, D6 step 2): the figure renders a remote src. Run: bash tools/mutate.sh w10-remote-image
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-research.mjs --data-only
