#!/usr/bin/env bash
# W-02 mutation w02-stamp-drop (criterion 10): the hero headline without its node stamp. Runs in the mutant worktree.
set -uo pipefail
node tools/check-edit-in-place.mjs
