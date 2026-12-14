# W-10 mutation w10-window-config (Part C4): akris.json loses its windows entry, so a fresh export would show the Josephus War 4.536 panel without §529. The export check must report drift against the committed export. Run: bash tools/mutate.sh w10-window-config
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --check
