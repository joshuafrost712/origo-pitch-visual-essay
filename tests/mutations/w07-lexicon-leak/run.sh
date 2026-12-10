#!/usr/bin/env bash
# W-07 mutation: the export's lexicon rewrite is skipped (the private rewrites map is emptied at
# runtime; this script holds no term). Two guards must refuse:
#  1. the export itself, with "lexicon remains" (nothing is written);
#  2. if the unrewritten report did reach a commit, W-01's leak check over the pushed range
#     (20-copy-scan.sh runs copy-scan --diff), with "rule term in pushed diff".
# Needs the 8077 app up and the env file. Runs in the throwaway mutant worktree only.
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
d="$(mktemp -d)"
node -e '
const fs = require("fs")
const r = JSON.parse(fs.readFileSync(process.env.ORIGO_WITNESS_REWRITES, "utf8"))
r.rewrites = []
fs.writeFileSync(process.argv[1], JSON.stringify(r))
' "$d/empty.json"
ORIGO_WITNESS_REWRITES="$d/empty.json" node tools/export-study.mjs --slug martyreo; rc1=$?
curl -s http://127.0.0.1:8077/api/research/report/martyreo | node -e 'let s="";process.stdin.on("data",(c)=>s+=c).on("end",()=>process.stdout.write(JSON.parse(s).markdown))' > src/content/generated/research/martyreo/leak.md
git add src/content/generated/research/martyreo/leak.md && git -c user.name=mutant -c user.email=mutant@invalid commit -q --no-verify -m "mutant: unrewritten report"
node tools/copy-scan.mjs --diff HEAD~1..HEAD; rc2=$?
[ $rc1 -ne 0 ] && [ $rc2 -ne 0 ] && exit 1
exit 0
