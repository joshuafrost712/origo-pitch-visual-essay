#!/usr/bin/env bash
# Origo site W-03 Part B (D6, P4.4): the deploy's "Copy scan" step, as a script so its rules can be
# tested without a deploy (mutation w03-empty-rules).
#   ORIGO_COPY_RULES_JSON='<rules json>' bash deploy/copy-scan-step.sh [dist]
# Refuses an unset or empty ORIGO_COPY_RULES_JSON ("rules file not found", exit 2). Writes the rules to a
# file under $RUNNER_TEMP (a fresh temp dir locally), exports ORIGO_COPY_RULES and appends it to
# $GITHUB_ENV so the "Site checks" step has the list for demo a, then runs the dist scan. The scan
# prints block ids and list names only, never a term: this repo's Actions logs are public.
set -uo pipefail
dist="${1:-dist}"
if [ -z "${ORIGO_COPY_RULES_JSON:-}" ] || [ -z "$(printf '%s' "$ORIGO_COPY_RULES_JSON" | tr -d '[:space:]')" ]; then
  echo "rules file not found"
  exit 2
fi
dir="${RUNNER_TEMP:-}"
[ -n "$dir" ] || dir="$(mktemp -d)"
rules="$dir/origo-copy-rules.json"
( umask 077; printf '%s' "$ORIGO_COPY_RULES_JSON" > "$rules" )
export ORIGO_COPY_RULES="$rules"
[ -n "${GITHUB_ENV:-}" ] && echo "ORIGO_COPY_RULES=$rules" >> "$GITHUB_ENV"
node tools/copy-scan.mjs --dist "$dist" --require
