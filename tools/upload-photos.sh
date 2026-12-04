#!/usr/bin/env bash
# W-02 D3: copies the runtime photographs (R/.origo-site-runtime/photos/, never in git) to a
# target's photos/ folder on origohub.org, over the fenced deploy key (paths relative to ~/origohub).
#   --target preview (default) -> public/preview/photos/  (/photos/ is in deploy/protected-preview.txt)
#   --target live              -> public/photos/          (/photos/ is in deploy/protected.txt)
# Each target's protected list keeps its photos/ out of the deploy's --delete and upload plans.
# Private inputs come from $HOME/.config/origo-site/env, never from this public file:
#   ORIGO_DEPLOY_KEY (key path), ORIGO_SSH_TARGET (user@host), ORIGO_KNOWN_HOSTS (pinned host keys)
# Refuses when any is absent. Runs check-photo-meta.py over every file first; any metadata refuses.
#   bash tools/upload-photos.sh [--target preview|live] [--dry-run]
set -euo pipefail
target=preview; dry_flag=
while [ $# -gt 0 ]; do
  case "$1" in
    --target) target="${2:-}"; shift 2 ;;
    --dry-run) dry_flag=1; shift ;;
    *) echo "unknown argument: $1"; exit 2 ;;
  esac
done
case "$target" in
  preview) dest=public/preview/photos/ ;;
  live) dest=public/photos/ ;;
  *) echo "unknown target: $target (preview|live)"; exit 2 ;;
esac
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
dry=(); [ -n "$dry_flag" ] && dry=(--dry-run --itemize-changes)
"$RSYNC" -az ${dry[@]+"${dry[@]}"} -e "ssh -i $ORIGO_DEPLOY_KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$ORIGO_KNOWN_HOSTS" \
  "$src/" "$ORIGO_SSH_TARGET:$dest"
[ -n "${dry[*]+x}" ] && echo "dry run only: nothing written" || echo "photos uploaded: $(ls "$src" | wc -l | tr -d ' ') files to $dest (target=$target)"
