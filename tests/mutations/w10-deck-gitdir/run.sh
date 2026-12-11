# W-10 mutation w10-deck-gitdir (Part C2): deck-to-content's vault git calls inherit GIT_DIR again. A pre-push hook in a linked worktree exports an absolute GIT_DIR, so `git -C <vault>` reads the site repo and the drift check refuses every push. Run: bash tools/mutate.sh w10-deck-gitdir
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
GIT_DIR="$(git rev-parse --absolute-git-dir)" node tools/deck-to-content.mjs --check
