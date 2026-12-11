#!/usr/bin/env bash
# W-03 Part A (A4; D6's content-drift hook): on every push, whatever it touches,
#  - deck-to-content --check: the page JSON must match the vault copy deck at the approved deck sha
#    (the "approved deck: <sha>" line in W/Human Verification/copy-approval.md), or, until that line
#    exists, at the vault's HEAD (it prints "no approved deck sha: checking against HEAD"). So this
#    proves the JSON matches the committed deck, not that Joshua approved it (A5, the contract note);
#  - check-island-copy: no hardcoded copy in src/site/ or src/pages/, and no legacy import under
#    src/site/ (its second pass).
# The runner has exported $HOME/.config/origo-site/env, which names W. Fails closed without it.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
ZERO=0000000000000000000000000000000000000000
pushing=0
while read -r _lref lsha _rref _rsha; do
  [ -n "${lsha:-}" ] && [ "$lsha" != "$ZERO" ] && pushing=1
done
[ "$pushing" = 1 ] || exit 0                       # deletes publish nothing
status=0
if [ -z "${W:-}" ]; then echo "content-drift: W is not set in the env file; cannot find the copy deck (fail closed)"; status=1
else
  (cd "$root" && node tools/deck-to-content.mjs --check) || { echo "content-drift: page JSON differs from the deck"; status=1; }
fi
(cd "$root" && node tools/check-island-copy.mjs) || { echo "content-drift: island copy check refused"; status=1; }
exit $status
