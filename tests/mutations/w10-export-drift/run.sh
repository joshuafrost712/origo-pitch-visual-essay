# W-10 mutation w10-export-drift (contract origo-site/W-10/c1). Run: bash tools/mutate.sh w10-export-drift
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --check
