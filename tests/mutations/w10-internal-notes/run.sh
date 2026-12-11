# W-10 mutation w10-internal-notes (Part C2): the reviewer-note callouts are no longer omitted, so "Track A" and research/akris.md come back. The export must refuse. Run: bash tools/mutate.sh w10-internal-notes
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --slug akris
