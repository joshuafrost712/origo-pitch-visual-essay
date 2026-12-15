#!/usr/bin/env bash
# W-10 D7 (replaces W-07's 50-witness.sh): the research pages' checks on every push, in order:
#  1b. check-research-parity.mjs: research.json matches W/Copy/outcomes/research.md at the vault's HEAD.
#  1. copy-scan --extra over an explicit list generated from tools/studies/*.json: each study's
#     English W/Copy/outcomes/<slug>.md, plus research.md. Never a glob, so witness-dictation.md (no
#     blocks) and W-11's search.md are not swept in. The copy rules are English and Latin-script.
#  2. export-study --check when the Origo app is up (a stale export stops the push); when it is down
#     this prints "export check skipped: app down" and the push proceeds (W-07's known gap).
#  3. a fresh build, then check-research.mjs over it.
#  4. holding the shared Apache lock (.githooks/lib/apache-lock.sh, beside this folder once
#     installed): check-redirects.mjs (starts the local Apache from this checkout), then check-csp.mjs
#     over the live and preview targets, whose route list includes every study route. The lock's trap
#     stops Apache and frees the lock when this step ends, pass or fail.
# The runner (.githooks/pre-push) has already exported $HOME/.config/origo-site/env (W,
# ORIGO_COPY_RULES, ORIGO_CORPUS, ORIGO_WITNESS_REWRITES, APACHE_RT, VITE_SIGNUP_URL). Fails closed
# when W or APACHE_RT is unset.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(git rev-parse --show-toplevel)"
cd "$root" || exit 1
status=0
if [ -z "${W:-}" ]; then echo "research: W is not set in the env file (fail closed)"; exit 1; fi
if [ -z "${APACHE_RT:-}" ]; then echo "research: APACHE_RT is not set in the env file (fail closed)"; exit 1; fi

slugs="$(node -e 'const fs=require("fs");for(const f of fs.readdirSync("tools/studies").filter((f)=>f.endsWith(".json")).sort())console.log(JSON.parse(fs.readFileSync("tools/studies/"+f,"utf8")).slug)')"
[ -n "$slugs" ] || { echo "research: no study configs found in tools/studies (fail closed)"; exit 1; }
for f in $(printf '%s\n' $slugs | sed 's/$/.md/') research.md; do
  node tools/copy-scan.mjs --extra "$W/Copy/outcomes/$f" || { echo "research: words scan refused the push ($f)"; status=1; }
done

# Feedback plan 2026-12-15b: research.json is hand-edited from research.md, outside deck-to-content.
node tools/check-research-parity.mjs || { echo "research: research.json differs from research.md"; status=1; }

if curl -s -m 5 http://127.0.0.1:8077/api/research/report/martyreo 2>/dev/null | grep -q '"slug": *"martyreo"'; then
  node tools/export-study.mjs --check || { echo "research: export drift refused the push"; status=1; }
else
  echo "export check skipped: app down"
fi

if npx astro build --silent >/dev/null 2>&1; then
  node tools/check-research.mjs || { echo "research: page checks refused the push"; status=1; }
else
  echo "research: build failed"; status=1
fi

lib="$here/../lib/apache-lock.sh"
[ -f "$lib" ] || lib="$root/.githooks/lib/apache-lock.sh"
(
  # shellcheck disable=SC1090
  source "$lib" && apache_lock_take || exit 1
  ORIGO_APACHE_FRESH=1 node tools/check-redirects.mjs || { echo "research: redirect check refused the push"; exit 1; }
  node tools/check-csp.mjs https://127.0.0.1:18443/ || { echo "research: csp check (live target) refused the push"; exit 1; }
  node tools/check-csp.mjs https://127.0.0.1:18443/preview/ --auth test:test || { echo "research: csp check (preview target) refused the push"; exit 1; }
) || status=1
exit $status
