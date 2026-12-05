#!/usr/bin/env bash
# W-07 mutation: one verse in passages.json edited by hand; export --check must report drift.
# Needs the 8077 app up and the env file.
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-witness.mjs --check
