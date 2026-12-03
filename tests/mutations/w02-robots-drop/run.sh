#!/usr/bin/env bash
# W-02 mutation w02-robots-drop (criterion 10): the robots meta removed from the Astro layout must
# fail the preview dist check. Runs in the mutant worktree.
set -uo pipefail
VITE_BASE=/preview/ VITE_NOINDEX=1 bash tests/lib/build.sh preview preview
