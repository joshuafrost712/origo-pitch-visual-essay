#!/usr/bin/env bash
# W-02 D3: no photograph from the login-gated Wycliffe Global Alliance repository (or Joshua's
# bracelet photograph, until decision W-02/6 says "repo") enters this public repo.
# Refuses, printing "photo path in push", when the pushed range:
#   1. adds or changes any path under public/photos/ or .origo-site-runtime/;
#   2. adds, at ANY path, an image blob whose sha-256 equals a file in the photo store
#      (R/.origo-site-runtime/photos/) or the candidates folder (R/tools/photo-candidates/),
#      R being the MAIN clone (from git's common dir), never a worktree;
#   3. adds a new image file outside the existing image folders (src/assets/manuscripts/,
#      src/assets/shots/, public/recommendations/, public/fonts/) unless that commit's message
#      has a line "photo-cleared: <path>" (a crop or re-encode has a new hash; this is layer two).
# Once tools/upload-photos.sh is in the pushed tree, a missing store prints "photo store missing"
# and refuses (fail closed). Population: every commit in the pushed range (past the remote sha, or
# past the merge-base with origin/site-v2 for a new branch), merges diffed against first parent.
# CLIENT-SIDE ONLY: `git push --no-verify` skips this (planning defect class 13).
set -uo pipefail
ZERO=0000000000000000000000000000000000000000
common="$(git rev-parse --path-format=absolute --git-common-dir)"
R="$(dirname "$common")"
store="$R/.origo-site-runtime/photos"
cands="$R/tools/photo-candidates"
img_re='\.(jpe?g|png|webp|gif|avif|heic|heif|tiff?|bmp)$'
allowed_re='^(src/assets/manuscripts/|src/assets/shots/|public/recommendations/|public/fonts/)'

hashes="$(mktemp)"; trap 'rm -f "$hashes"' EXIT
for d in "$store" "$cands"; do
  [ -d "$d" ] && find "$d" -type f -print0 | xargs -0 -r shasum -a 256 | awk '{print $1}' >> "$hashes"
done

status=0
refuse() { echo "photo path in push: $1"; status=1; }
while read -r local_ref local_sha remote_ref remote_sha; do
  [ -n "${local_sha:-}" ] || continue
  [ "$local_sha" = "$ZERO" ] && continue
  if [ "$remote_sha" = "$ZERO" ]; then
    base="$(git merge-base "$local_sha" origin/site-v2 2>/dev/null)" || base=""
    if [ -z "$base" ]; then echo "no-photos: no merge-base with origin/site-v2 for $local_ref; refusing (fail closed)"; status=1; continue; fi
  else
    base="$remote_sha"
  fi
  [ "$base" = "$local_sha" ] && continue
  if git cat-file -e "$local_sha:tools/upload-photos.sh" 2>/dev/null && [ ! -d "$store" ]; then
    echo "photo store missing: $store"; status=1; continue
  fi
  for c in $(git rev-list "$base..$local_sha"); do
    msg="$(git log -1 --format=%B "$c")"
    while IFS=$'\t' read -r meta path path2; do
      [ -n "${meta:-}" ] || continue
      p="${path2:-$path}"
      newsha="$(echo "$meta" | awk '{print $4}')"
      case "$p" in public/photos/*|public/photos|.origo-site-runtime/*) refuse "$p (protected folder) in $c"; continue ;; esac
      echo "$p" | grep -qiE "$img_re" || continue
      h="$(git cat-file blob "$newsha" | shasum -a 256 | awk '{print $1}')"
      if grep -qx "$h" "$hashes"; then refuse "$p (matches a runtime photograph) in $c"; continue; fi
      st="$(echo "$meta" | awk '{print $5}')"
      case "$st" in A*|C*|R*)
        if ! echo "$p" | grep -qE "$allowed_re" && ! printf '%s\n' "$msg" | grep -qxF "photo-cleared: $p"; then
          refuse "$p (new image outside the image folders, not named photo-cleared) in $c"
        fi ;;
      esac
    done < <(git diff-tree -r -m --first-parent --no-commit-id --diff-filter=ACMRT "$c")
  done
done
exit $status
