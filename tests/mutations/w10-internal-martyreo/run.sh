# W-10 mutation w10-internal-martyreo (Part C3): martureo's omit no longer removes "Track A ", so the report's internal project name comes back. The export must refuse. Run: bash tools/mutate.sh w10-internal-martyreo
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --slug martyreo
