# W-10 mutation w10-licence-drop (contract origo-site/W-10/c1). Run: bash tools/mutate.sh w10-licence-drop
set -uo pipefail
npx astro build 2>&1 | grep -E "licence missing|error" | head -5
exit ${PIPESTATUS[0]}
