#!/usr/bin/env bash
# W-03 Part B mutation-style test w03-preview-base (P4.4, P4.5): the Site checks step serves a /preview/
# build as the deploy made it. Phase 1 builds with VITE_BASE=/preview/ and runs deploy/site-checks-step.sh
# with the fixture rules: it must pass and leave every dist/ modification time unchanged, then prints
# "preview base: step ok, dist unchanged". Otherwise it exits non-zero before phase 2. Phase 2 applies
# w03-demo-return to that tree, rebuilds for /preview/, and runs the step again: expected "demo present".
# Runs in the mutant worktree: bash tools/mutate.sh w03-preview-base
set -uo pipefail
FIX="$PWD/tests/fixtures/copy-rules.fixture.json"
export VITE_BASE=/preview/
snap() { node -e "const fs=require('fs'),p=require('path');const o=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())w(f);else o.push(f+' '+fs.statSync(f).mtimeMs)}})('dist');console.log(o.sort().join('\n'))"; }
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
grep -q 'href="/preview/assets/' dist/index.html || { echo "preview base: the build is not a /preview/ build"; exit 1; }
before="$(snap)"
ORIGO_COPY_RULES="$FIX" bash deploy/site-checks-step.sh; rc=$?
after="$(snap)"
[ "$rc" = 0 ] || { echo "preview base: the step failed on the /preview/ build (exit $rc)"; exit 1; }
[ "$before" = "$after" ] || { echo "preview base: dist/ changed during the step"; exit 1; }
echo "preview base: step ok, dist unchanged"
git apply "$MUTATION_DIR/../w03-demo-return/patch.diff" || { echo "w03-demo-return did not apply"; exit 1; }
npx astro build --silent >/dev/null 2>&1 || { echo "build failed"; exit 3; }
ORIGO_COPY_RULES="$FIX" bash deploy/site-checks-step.sh
