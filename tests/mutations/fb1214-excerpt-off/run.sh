# Feedback 2026-12-14 C mutation fb1214-excerpt-off: long cited rows open whole, not on the excerpt. Run: bash tools/mutate.sh fb1214-excerpt-off
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5304 node tools/check-research.mjs
