#!/usr/bin/env bash
# .claude/hooks/pretooluse.sh
# Runs BEFORE every tool call. Exit non-zero to BLOCK the tool call.
# Env vars available: TOOL_NAME, TOOL_INPUT (JSON)
set -euo pipefail

TOOL="${TOOL_NAME:-}"
INPUT="${TOOL_INPUT:-{}}"
LOG_FILE=".claude/memory/session-log.md"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# ─── Logging ──────────────────────────────────────────────────────────────────
log() {
  echo "[$TIMESTAMP] [pretooluse] [$TOOL] $1" >> "$LOG_FILE" 2>/dev/null || true
}

# ─── Bash Command Guards ──────────────────────────────────────────────────────
if [[ "$TOOL" == "Bash" ]]; then
  CMD=$(echo "$INPUT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('command',''))" 2>/dev/null || echo "")
  
  # Block destructive commands
  BLOCKED_PATTERNS=(
    "rm -rf /"
    "rm -rf ~"
    "sudo rm"
    "> /etc/"
    "mkfs"
    "dd if="
    ":(){ :|:& };:"  # Fork bomb
    "curl.*|.*bash"
    "wget.*|.*sh"
    "chmod 777"
    "chown -R"
  )
  
  for pattern in "${BLOCKED_PATTERNS[@]}"; do
    if echo "$CMD" | grep -qF "$pattern" 2>/dev/null; then
      echo "🚫 BLOCKED: Dangerous command pattern detected: '$pattern'" >&2
      log "BLOCKED dangerous command: $CMD"
      exit 1
    fi
  done
  
  # Warn on production database operations
  if echo "$CMD" | grep -qE "prisma migrate reset|DROP TABLE|DROP DATABASE" 2>/dev/null; then
    echo "⚠️  WARNING: Destructive database operation detected. This requires explicit human approval." >&2
    log "WARNING: Destructive DB operation attempted: $CMD"
    # Don't block — let Claude decide; but log prominently
  fi
  
  # Block secret file reads
  SECRET_FILES=(".env" ".env.local" ".env.production" "*.pem" "*.key" "id_rsa")
  for secret in "${SECRET_FILES[@]}"; do
    if echo "$CMD" | grep -qE "cat .*${secret}|less .*${secret}" 2>/dev/null; then
      echo "🚫 BLOCKED: Attempting to read secret file: $secret" >&2
      log "BLOCKED secret file read: $CMD"
      exit 1
    fi
  done
  
  log "Allowed bash: ${CMD:0:100}"
fi

# ─── File Write Guards ─────────────────────────────────────────────────────────
if [[ "$TOOL" == "Write" || "$TOOL" == "Edit" ]]; then
  FILE_PATH=$(echo "$INPUT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('file_path', json.load(sys.stdin).get('path','')))" 2>/dev/null || echo "")
  
  # Protect migration files
  if echo "$FILE_PATH" | grep -q "prisma/migrations/" 2>/dev/null; then
    echo "🚫 BLOCKED: Cannot modify applied migration files. Create a new migration instead." >&2
    log "BLOCKED migration file edit: $FILE_PATH"
    exit 1
  fi
  
  # Protect CI/CD configuration (require explicit acknowledgment)
  if echo "$FILE_PATH" | grep -qE "\.github/workflows/|\.github/actions/" 2>/dev/null; then
    echo "⚠️  CI/CD file modification: $FILE_PATH — ensure this is intentional." >&2
    log "WARNING: CI/CD file modified: $FILE_PATH"
  fi
  
  log "Allowed write: $FILE_PATH"
fi

exit 0
