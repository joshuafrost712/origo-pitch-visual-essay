#!/usr/bin/env bash
# W-01 D3: the copy scan on every push.
#  - always: the leak check (--diff) over the pushed range, so no private rule term enters the
#    public repo through added lines, commit messages or paths;
#  - when the push touches src/content/, src/pages/ or the scan itself: the deck scan (--deck)
#    over the vault copy deck.
# The runner (.githooks/pre-push) has already exported $HOME/.config/origo-site/env, which names
# ORIGO_COPY_RULES, W (the vault Website folder) and ORIGO_REPO. No vault path is written here.
# Fails closed: no rules file, or no base for a new branch, refuses the push.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
scan="$root/tools/copy-scan.mjs"
ZERO=0000000000000000000000000000000000000000
status=0
while read -r local_ref local_sha remote_ref remote_sha; do
  [ -n "${local_sha:-}" ] || continue
  [ "$local_sha" = "$ZERO" ] && continue            # a delete publishes nothing
  if [ "$remote_sha" = "$ZERO" ]; then
    base="$(git merge-base "$local_sha" origin/site-v2 2>/dev/null)" || base=""
    if [ -z "$base" ]; then echo "copy-scan: no merge-base with origin/site-v2 for $local_ref; refusing (fail closed)"; status=1; continue; fi
  else
    base="$remote_sha"
  fi
  [ "$base" = "$local_sha" ] && continue
  range="$base..$local_sha"
  node "$scan" --diff "$range" || { echo "copy-scan: leak check refused $local_ref ($range)"; status=1; }
  if git diff --name-only "$range" | grep -qE '^(src/content/|src/pages/|tools/copy-scan\.mjs$)'; then
    if [ -z "${W:-}" ]; then echo "copy-scan: W is not set in the env file; cannot find the copy deck (fail closed)"; status=1; continue; fi
    node "$scan" --deck "$W/Copy/pages" --figures "$W/Copy/figures.md" || { echo "copy-scan: deck scan refused $local_ref"; status=1; }
  fi
done
exit $status
