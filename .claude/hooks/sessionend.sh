#!/usr/bin/env bash
# .claude/hooks/sessionend.sh
# Runs at end of every Claude Code session. Updates project state.
set -euo pipefail

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
LOG_FILE=".claude/memory/session-log.md"

echo "" >> "$LOG_FILE"
echo "## Session Ended: $TIMESTAMP" >> "$LOG_FILE"

# Count changes this session
if git rev-parse --git-dir > /dev/null 2>&1; then
  CHANGED=$(git diff --name-only HEAD 2>/dev/null | wc -l | tr -d ' ')
  echo "   Files changed this session: $CHANGED" >> "$LOG_FILE"
fi

echo "" >> "$LOG_FILE"
echo "---" >> "$LOG_FILE"

# Auto-compact if log exceeds 600 lines
LOG_LINES=$(wc -l < "$LOG_FILE" 2>/dev/null || echo "0")
if [[ "$LOG_LINES" -gt 600 ]]; then
  # Keep last 200 lines, archive the rest
  ARCHIVE=".claude/memory/archive/session-log-$(date -u +%Y%m%d-%H%M%S).md"
  mkdir -p ".claude/memory/archive"
  head -n $((LOG_LINES - 200)) "$LOG_FILE" >> "$ARCHIVE"
  tail -n 200 "$LOG_FILE" > /tmp/log_tail.txt
  mv /tmp/log_tail.txt "$LOG_FILE"
  echo "[Archived $(( LOG_LINES - 200 )) lines to $ARCHIVE]" >> "$LOG_FILE"
fi

exit 0
