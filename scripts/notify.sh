#!/bin/bash
# Claude Code Notification Hook - Bash (Git Bash / WSL)
# Sends notification to Discord via Firebase Cloud Function

# Configuration
FUNCTION_URL="https://asia-northeast1-discord-bot-cc-notification.cloudfunctions.net/notifyClaudeComplete"
API_SECRET="${CLAUDE_NOTIFY_SECRET:-}"

# Exit silently if no API secret configured
if [ -z "$API_SECRET" ]; then
    exit 0
fi

# Read JSON from stdin
INPUT=$(cat)

# Exit silently if no input
if [ -z "$INPUT" ]; then
    exit 0
fi

# Parse JSON (requires jq)
NOTIFICATION_TYPE=$(echo "$INPUT" | jq -r '.notification_type // "unknown"')
MESSAGE=$(echo "$INPUT" | jq -r '.message // "Claude Code 任務完成"')
SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // "N/A"')
CWD=$(echo "$INPUT" | jq -r '.cwd // "N/A"')

# Build POST body
PAYLOAD=$(jq -n \
  --arg type "$NOTIFICATION_TYPE" \
  --arg msg "$MESSAGE" \
  --arg sid "$SESSION_ID" \
  --arg path "$CWD" \
  '{
    notification_type: $type,
    message: $msg,
    session_id: $sid,
    project_path: $path
  }')

# Send to Cloud Function (fail silently)
curl -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_SECRET" \
  --data "$PAYLOAD" \
  "$FUNCTION_URL" \
  --max-time 5 \
  --silent \
  --output /dev/null \
  2>/dev/null

exit 0
