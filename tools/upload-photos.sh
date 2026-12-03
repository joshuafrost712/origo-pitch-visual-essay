#!/usr/bin/env bash
# W-02 D3: copies the runtime photographs (R/.origo-site-runtime/photos/, never in git) to the
# preview's photos/ folder on origohub.org, over the fenced deploy key (paths relative to ~/origohub).
# /photos/ is in deploy/protected-preview.txt, so the deploy's --delete never removes them.
# Private inputs come from $HOME/.config/origo-site/env, never from this public file:
#   ORIGO_DEPLOY_KEY (key path), ORIGO_SSH_TARGET (user@host), ORIGO_KNOWN_HOSTS (pinned host keys)
# Refuses when any is absent. Runs check-photo-meta.py over every file first; any metadata refuses.
#   bash tools/upload-photos.sh [--dry-run]
set -euo pipefail
env_file="$HOME/.config/origo-site/env"
[ -f "$env_file" ] && { set -a; . "$env_file"; set +a; }
for v in ORIGO_DEPLOY_KEY ORIGO_SSH_TARGET ORIGO_KNOWN_HOSTS; do
  [ -n "${!v:-}" ] || { echo "$v is not set; refusing (it lives in $env_file)"; exit 2; }
done
R="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
src="$R/.origo-site-runtime/photos"
[ -d "$src" ] && [ -n "$(ls -A "$src")" ] || { echo "no photographs in $src"; exit 2; }
python3 "$(dirname "$0")/check-photo-meta.py" "$src"/* || { echo "upload refused: metadata found"; exit 1; }
RSYNC="$(command -v /opt/homebrew/bin/rsync || command -v rsync)"   # macOS openrsync sends options rrsync rejects
dry=(); [ "${1:-}" = "--dry-run" ] && dry=(--dry-run --itemize-changes)
"$RSYNC" -az ${dry[@]+"${dry[@]}"} -e "ssh -i $ORIGO_DEPLOY_KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$ORIGO_KNOWN_HOSTS" \
  "$src/" "$ORIGO_SSH_TARGET:public/preview/photos/"
[ -n "${dry[*]+x}" ] && echo "dry run only: nothing written" || echo "photos uploaded: $(ls "$src" | wc -l | tr -d ' ') files to public/preview/photos/"
