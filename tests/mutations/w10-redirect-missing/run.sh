# W-10 mutation w10-redirect-missing (contract origo-site/W-10/c1). Run: bash tools/mutate.sh w10-redirect-missing
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/check-redirects.mjs
