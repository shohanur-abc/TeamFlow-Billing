#!/usr/bin/env bash
set -euo pipefail

SPEC_URL="${API_DOCS_URL:-http://localhost:5000/api/docs-json}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ROOT_DIR="$(cd "$PACKAGE_DIR/../.." && pwd)"

dev_pid=""

docs_are_reachable() {
  curl -fsS --max-time 2 "$SPEC_URL" >/dev/null 2>&1
}

cleanup() {
  if [ -n "$dev_pid" ]; then
    kill -TERM "-$dev_pid" 2>/dev/null || true
    wait "$dev_pid" 2>/dev/null || true
  fi
}

trap cleanup EXIT

if ! docs_are_reachable; then
  echo "OpenAPI docs are not running. Starting server dev for up to 20s..."
  setsid timeout 20s pnpm --dir "$ROOT_DIR" --filter server dev >/tmp/teamflow-api-client-generate-dev.log 2>&1 &
  dev_pid="$!"

  for _ in $(seq 1 20); do
    if docs_are_reachable; then
      break
    fi

    if ! kill -0 "$dev_pid" 2>/dev/null; then
      echo "Server dev exited before OpenAPI docs were reachable."
      cat /tmp/teamflow-api-client-generate-dev.log
      exit 1
    fi

    sleep 1
  done

  if ! docs_are_reachable; then
    echo "Timed out waiting for OpenAPI docs at $SPEC_URL."
    cat /tmp/teamflow-api-client-generate-dev.log
    exit 1
  fi
fi

pnpm exec orval --config orval.config.ts
