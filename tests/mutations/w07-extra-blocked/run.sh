#!/usr/bin/env bash
# W-07 mutation: a blocklisted name is added to the page's words (a temp copy of
# W/Copy/outcomes/martyreo.md, never the vault file). The term is read from the private rules at
# runtime, so neither this script nor the patch holds it. copy-scan --extra must report the hit.
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
tmp="$(mktemp -d)/martyreo.md"
cp "$W/Copy/outcomes/martyreo.md" "$tmp"
node -e '
const fs = require("fs")
const r = JSON.parse(fs.readFileSync(process.env.ORIGO_COPY_RULES, "utf8"))
const e = r.blocklist.find((x) => !x.allowed && !x.human_check && x.term)
fs.appendFileSync(process.argv[1], `\n<!-- id: martyreo.mutant.line -->\nA line naming ${e.term}.\n`)
' "$tmp"
node tools/copy-scan.mjs --extra "$tmp"
