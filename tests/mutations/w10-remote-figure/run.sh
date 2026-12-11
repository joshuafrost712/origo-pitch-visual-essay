# W-10 mutation w10-remote-figure (Part C, D6 step 2): the export keeps the remote UBS image. The build-time validation must refuse it. Run: bash tools/mutate.sh w10-remote-figure
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --slug akris >/dev/null || exit 3
npx astro build 2>&1 | grep -o "remote image: figure [0-9]*" | head -1
exit 1
