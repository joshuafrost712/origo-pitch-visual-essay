# Feedback 2026-12-14 C mutation fb1214-term-drop: Strabo 16.4.12 loses its English term mark. Run: bash tools/mutate.sh fb1214-term-drop
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
node tools/check-research.mjs --data-only
