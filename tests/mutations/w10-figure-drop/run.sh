#!/usr/bin/env bash
# W-10 Part B mutation w10-figure-drop (added 2026-12-14 with W-03 Part B's removal of the /research/
# report-only exemption): the /research/ cards render no study-word figure, so the index's opening text
# run returns to about 2,204 px and the density gate must fail it, not report it.
# Runs in the mutant worktree: bash tools/mutate.sh w10-figure-drop
set -uo pipefail
node tools/check-figure-density.mjs
