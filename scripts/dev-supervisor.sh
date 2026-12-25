#!/usr/bin/env bash
# Keep the WEALTHOS dev server alive on the port Ideavo expects (4000).
#
# Why this exists: the sandbox has a hard ~3.8 GB cgroup limit and an external
# watchdog that terminates the highest-memory process when free memory drops.
# `next dev` normally grows past 1.3 GB RSS while compiling routes, so it
# becomes the kill target and the preview drops to "Service Not Running".
#
# Fixes applied here:
#   1. The V8 heap is capped so the server's RSS stays bounded and V8 GCs
#      under pressure instead of letting the heap balloon.
#   2. The server runs in its own session (setsid) with detached stdio so it
#      is not killed when the launching shell exits.
#   3. If the server is still terminated, it is restarted after a short
#      backoff, so a transient watchdog kill cannot take the preview down.
#
# Usage: bash scripts/dev-supervisor.sh [start|stop|status|run]

set -u

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${WEALTHOS_PORT:-4000}"
LOG_FILE="${WEALTHOS_DEV_LOG:-/tmp/wealthos-dev.log}"
PID_FILE="/tmp/wealthos-dev.pid"

# Keep the V8 heap well under the sandbox ceiling. Next's dev server plus the
# Turbopack workers then stay around 700 MB RSS instead of 1.4 GB+.
export NODE_OPTIONS="--max-old-space-size=1024"

log() { printf '%s [dev-supervisor] %s\n' "$(date +%T)" "$1"; }

# Liveness is a TCP connect, not an HTTP request.
#
# A route request means "is this page compiled yet?", which takes many seconds
# on a cold start. The supervisor read that as "the server is down" and started
# a second server, which then fought the first one for the port. The port
# being open is the only thing the supervisor needs to know.
is_up() {
  (exec 3<>"/dev/tcp/127.0.0.1/${PORT}") 2>/dev/null
}

start_server() {
  cd "$PROJECT_DIR" || return 1
  log "starting dev server on port ${PORT}"
  setsid bash -c "exec bun run dev --port ${PORT}" >"$LOG_FILE" 2>&1 </dev/null &
  disown 2>/dev/null || true
}

stop_server() {
  # Patterns avoid matching this script's own command line.
  pkill -f "next/dist/bin/next de[v]" 2>/dev/null
  pkill -f "bun run de[v]" 2>/dev/null
  rm -f "$PID_FILE"
  # Wait for the listening socket to be released, otherwise the next start
  # fails with EADDRINUSE.
  for _ in $(seq 1 30); do
    is_up || break
    sleep 1
  done
  log "stopped"
}

case "${1:-run}" in
  start)
    stop_server
    sleep 2
    start_server
    ;;
  stop)
    stop_server
    ;;
  status)
    if is_up; then
      log "up on port ${PORT}"
      exit 0
    fi
    log "down on port ${PORT}"
    exit 1
    ;;
  run | *)
    # Supervisor loop: keep the preview alive.
    log "supervising dev server on port ${PORT}"
    while true; do
      if ! is_up; then
        start_server
        # Give the server time to bind before re-checking.
        for _ in $(seq 1 40); do
          sleep 1
          is_up && break
        done
        if is_up; then
          log "dev server is up on port ${PORT}"
        else
          log "dev server failed to start; retrying in 10s"
          sleep 10
        fi
      fi
      sleep 10
    done
    ;;
esac
