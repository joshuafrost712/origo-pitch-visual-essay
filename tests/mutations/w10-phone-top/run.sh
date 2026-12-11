# W-10 mutation w10-phone-top (Part C, the phone fix; Part C2, both widths): citations link to the panel, not its cited row. It must go red at 1360 and at 390 for every study. Run: bash tools/mutate.sh w10-phone-top
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
out="$(PORT=5304 node tools/check-research.mjs 2>&1)"; rc=$?
printf '%s\n' "$out"
# Per study: "study: <slug>" opens each block; record the widths whose cited-row line failed.
printf '%s\n' "$out" | awk '/^study: /{s=$2} /^FAIL cited row at top: / && s{for(i=1;i<=NF;i++) if($i=="at" && $(i+1)~/^[0-9]+$/) w=$(i+1); red[s]=red[s] " " w} END{n=0; for(k in red) n++; print "red studies: " n; for(k in red) print "red widths " k ":" red[k]}' | sort
exit $rc
