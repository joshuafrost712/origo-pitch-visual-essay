#!/usr/bin/env bash
# W-02 mutation w02-photo-push (criterion 10): a runtime photograph copied into src/assets/ and
# committed is refused when pushed through the installed hooks (core.hooksPath) to a throwaway
# bare remote. Runs in the mutant worktree.
set -uo pipefail
store="$HOME/Documents/GitHub/origo-pitch-visual-essay/.origo-site-runtime/photos"
bare="$(mktemp -d)/remote.git"; trap 'rm -rf "$(dirname "$bare")"' EXIT
git init -q --bare "$bare"
cp "$store/hero-gathering-1000.jpg" src/assets/manuscripts/w02-mutant.jpg
git add src/assets/manuscripts/w02-mutant.jpg
git -c user.name=mutant -c user.email=mutant@example.invalid commit -q -m "w02-photo-push mutant"
echo "hooksPath: $(git config core.hooksPath)"
git push "$bare" HEAD:refs/heads/site-v2-mutant 2>&1
