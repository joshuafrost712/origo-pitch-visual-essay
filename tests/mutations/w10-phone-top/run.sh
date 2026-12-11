# W-10 mutation w10-phone-top (Part C, the phone fix; Part C2, both widths): citations link to the panel, not its cited row. It must go red at 1360 and at 390. Run: bash tools/mutate.sh w10-phone-top
set -uo pipefail
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
out="$(PORT=5304 node tools/check-research.mjs 2>&1)"; rc=$?
printf '%s\n' "$out"
red=""
for w in 1360 390; do printf '%s\n' "$out" | grep -qE "^FAIL cited row at top: .* at $w " && red="$red $w"; done
echo "red widths:$red"
exit $rc
