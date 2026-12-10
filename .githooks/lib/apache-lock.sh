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
#   - A lock whose pid is dead is reaped by renaming it aside (atomic) and checking the renamed
#     folder still names that dead pid; if a fresh holder took the lock in between, its folder is
#     put back. mkdir stays the only success test, so two waiters cannot both hold the lock.
#   - The trap that stops Apache and removes the lock is set only after mkdir succeeds, so a caller
#     that times out never stops another holder's Apache or removes its lock.
# APACHE_RT must be an absolute path outside ~/Documents (macOS privacy rules stop /usr/sbin/httpd
# reading there), written literally in the env file: .githooks/pre-push never expands $HOME.

apache_lock_take() {
  local rt="${APACHE_RT:-}"
  case "$rt" in
    /*) ;;
    *) echo "apache lock: APACHE_RT must be an absolute path (got '${rt}')"; return 1 ;;
  esac
  if [ -n "${ORIGO_APACHE_LOCK_PID:-}" ] && kill -0 "$ORIGO_APACHE_LOCK_PID" 2>/dev/null; then
    return 0
  fi
  local lock="$rt.lock" waited=0 holder reap
  mkdir -p "$(dirname "$lock")"
  while ! mkdir "$lock" 2>/dev/null; do
    holder="$(cat "$lock/pid" 2>/dev/null || true)"
    if [ -n "$holder" ] && ! kill -0 "$holder" 2>/dev/null; then
      reap="$lock.reap.$$"
      if mv "$lock" "$reap" 2>/dev/null; then
        if [ "$(cat "$reap/pid" 2>/dev/null || true)" = "$holder" ]; then
          echo "apache lock: taking over a stale lock from pid $holder"
          rm -rf "$reap"
        else
          mv "$reap" "$lock" 2>/dev/null || rm -rf "$reap"
        fi
      fi
      continue
    fi
    if [ "$waited" -ge 600 ]; then
      echo "apache busy: $lock held by pid ${holder:-unknown}"
      echo "if no push or check is running, remove it with: rm -rf '$lock'"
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
