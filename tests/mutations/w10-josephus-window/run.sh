# W-10 mutation w10-josephus-window (Part C4): the Reader ignores the citation's window_from, so the Josephus War 4.536 panel loses §529 (where the corpus files Whiston's English for the cited sentence) and opens at §533 again. check-research must refuse at 1360 and at 390. Run: bash tools/mutate.sh w10-josephus-window
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5309 node tools/check-research.mjs
