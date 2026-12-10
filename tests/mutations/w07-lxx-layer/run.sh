#!/usr/bin/env bash
# W-07 mutation: the Septuagint layer of Isaiah 43 is dropped from the app payload; the export must
# refuse with a layer mismatch. Needs the 8077 app up and the env file.
set -uo pipefail
set -a; . "$HOME/.config/origo-site/env"; set +a
node tools/export-study.mjs --slug martyreo
