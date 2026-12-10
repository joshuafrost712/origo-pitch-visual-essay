#!/usr/bin/env bash
# Origo site W-10 D7 (the same file W-11 names; whichever merges first owns it): the shared lock on
# the local Apache. tests/apache-local.sh uses fixed ports (18080, 18443) and one runtime folder, and
# its start stops whatever server its pid file names, so two pushes from two worktrees must never
# share or kill one Apache. Source this file, then call apache_lock_take.
#
#   - The lock is the directory "$APACHE_RT.lock", made by mkdir (atomic); the holder's pid is inside.
#   - Only the outermost caller takes it: the holder exports ORIGO_APACHE_LOCK_PID, and a caller that
#     finds it set to a live process runs inside that lock without taking it again or setting a trap
#     (otherwise a hook would wait on its own lock).
#   - A waiter waits up to 10 minutes, then fails "apache busy: <lock> held by pid <n>" and prints
#     the removal command.
#   - A lock whose pid is dead (or whose pid file is still empty a minute after the folder was made,
#     because its maker died between mkdir and writing the pid) is reaped only while holding a second
#     lock, "$APACHE_RT.lock.reap" (mkdir again). Inside it the waiter reads the pid once more and
#     removes the lock only if it is still the same dead holder. A fresh lock can appear only by mkdir
#     after a removal, and only the reaper removes, so no waiter can remove a live holder's lock.
#     mkdir of "$APACHE_RT.lock" stays the only success test.
#   - The trap that stops Apache and removes the lock is set only after mkdir succeeds, so a caller
#     that times out never stops another holder's Apache or removes its lock.
# APACHE_RT must be an absolute path outside ~/Documents (macOS privacy rules stop /usr/sbin/httpd
# reading there), written literally in the env file: .githooks/pre-push never expands $HOME.

# A lock is stale when its pid is dead, or when its pid file is still empty a minute after mkdir.
_apache_lock_stale() {
  local lock="$1" pid="$2"
  [ -d "$lock" ] || return 1
  if [ -n "$pid" ]; then ! kill -0 "$pid" 2>/dev/null; return; fi
  [ -n "$(find "$lock" -maxdepth 0 -mmin +1 2>/dev/null)" ]
}

apache_lock_take() {
  local rt="${APACHE_RT:-}"
  case "$rt" in
    /*) ;;
    *) echo "apache lock: APACHE_RT must be an absolute path (got '${rt}')"; return 1 ;;
  esac
  local lock="$rt.lock" waited=0 holder again
  if [ -n "${ORIGO_APACHE_LOCK_PID:-}" ] && kill -0 "$ORIGO_APACHE_LOCK_PID" 2>/dev/null \
     && [ "$(cat "$lock/pid" 2>/dev/null || true)" = "$ORIGO_APACHE_LOCK_PID" ]; then
    return 0
  fi
  mkdir -p "$(dirname "$lock")"
  while ! mkdir "$lock" 2>/dev/null; do
    holder="$(cat "$lock/pid" 2>/dev/null || true)"
    if _apache_lock_stale "$lock" "$holder" && mkdir "$lock.reap" 2>/dev/null; then
      again="$(cat "$lock/pid" 2>/dev/null || true)"
      if [ "$again" = "$holder" ] && _apache_lock_stale "$lock" "$again"; then
        echo "apache lock: taking over a stale lock from pid ${holder:-none (empty pid file)}"
        rm -rf "$lock"
      fi
      rmdir "$lock.reap"
      continue
    fi
    if [ "$waited" -ge 600 ]; then
      echo "apache busy: $lock held by pid ${holder:-unknown}"
      echo "if no push or check is running, remove it with: rm -rf '$lock' '$lock.reap'"
      return 1
    fi
    sleep 2; waited=$((waited + 2))
  done
  echo "$$" > "$lock/pid"
  export ORIGO_APACHE_LOCK_PID="$$"
  local root; root="$(git rev-parse --show-toplevel)"
  # shellcheck disable=SC2064
  trap "bash '$root/tests/apache-local.sh' stop >/dev/null 2>&1; rm -rf '$lock'" EXIT
}
