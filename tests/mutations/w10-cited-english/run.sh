# W-10 mutation w10-cited-english (Part C5): the akris export loses §536's English (and its term mark), as it would if the corpus filed Whiston's sentence under an earlier heading again (the bundled §529 block the C5 split removed). check-research must refuse at 1360 and at 390. Run: bash tools/mutate.sh w10-cited-english
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
PORT=5309 node tools/check-research.mjs
