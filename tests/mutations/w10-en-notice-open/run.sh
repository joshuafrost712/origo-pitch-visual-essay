# W-10 mutation w10-en-notice-open (Part C6, Joshua 2026-12-14): the C3 patch restored, the no-English notice loses position: sticky. On landing the feedback batch's excerpt keeps it in view anyway (w10-en-notice guards that state); with the cited row's "Show the whole section" open and the cited word scrolled to the middle, the notice is far above the viewport. check-research must refuse at 1360 and at 390. Run: bash tools/mutate.sh w10-en-notice-open
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5308 node tools/check-research.mjs
