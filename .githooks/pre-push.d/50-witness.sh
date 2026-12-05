#!/usr/bin/env bash
# W-07 D6: the witness page's checks on every push.
#  - copy-scan --extra over the page's words (W/Copy/outcomes/witness.md, in the vault);
#  - export-witness --check when the Origo app is up (a stale export stops the push); when it is
#    down this prints "export check skipped: app down" and the push proceeds (spec Operability);
#  - a fresh build, then check-witness.mjs over it.
# The runner (.githooks/pre-push) has already exported $HOME/.config/origo-site/env (W,
# ORIGO_COPY_RULES, ORIGO_CORPUS, ORIGO_WITNESS_REWRITES). Fails closed when W is unset.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root" || exit 1
status=0
if [ -z "${W:-}" ]; then echo "witness: W is not set in the env file (fail closed)"; exit 1; fi
node tools/copy-scan.mjs --extra "$W/Copy/outcomes/witness.md" || { echo "witness: words scan refused the push"; status=1; }
if curl -s -m 5 http://127.0.0.1:8077/api/research/report/martyreo 2>/dev/null | grep -q '"slug": *"martyreo"'; then
  node tools/export-witness.mjs --check || { echo "witness: export drift refused the push"; status=1; }
else
  echo "export check skipped: app down"
fi
if npx astro build --silent >/dev/null 2>&1; then
  node tools/check-witness.mjs || { echo "witness: page checks refused the push"; status=1; }
else
  echo "witness: build failed"; status=1
fi
exit $status
