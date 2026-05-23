#!/usr/bin/env bash
# .claude/hooks/posttooluse.sh
# Runs AFTER every tool call. Used for tracking and auto-validation.
set -euo pipefail

TOOL="${TOOL_NAME:-}"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
LOG_FILE=".claude/memory/session-log.md"

log() {
  echo "  [$TIMESTAMP] [posttooluse] $1" >> "$LOG_FILE" 2>/dev/null || true
}

# Auto-track file writes for cost tracking
if [[ "$TOOL" == "Write" ]]; then
  FILE_PATH="${TOOL_INPUT_PATH:-unknown}"
  log "Written: $FILE_PATH"
fi

# After a bash command that looks like a test run, note the result
if [[ "$TOOL" == "Bash" ]]; then
  CMD="${TOOL_INPUT_COMMAND:-}"
  if echo "$CMD" | grep -qE "pnpm test|vitest|playwright" 2>/dev/null; then
    EXIT_CODE="${TOOL_EXIT_CODE:-0}"
    if [[ "$EXIT_CODE" == "0" ]]; then
      log "Tests PASSED: ${CMD:0:60}"
    else
      log "Tests FAILED: ${CMD:0:60}"
    fi
  fi
fi

exit 0
