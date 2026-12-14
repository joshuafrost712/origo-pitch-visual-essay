# W-10 mutation w10-references-omit (Part C4): martureo's omit no longer removes the second paragraph's "so it can be read in the app's reader" and "and are listed as such in the References" (the page has no References). The export must refuse. Run: bash tools/mutate.sh w10-references-omit
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --slug martyreo
