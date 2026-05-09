#!/usr/bin/env bash
set -euo pipefail

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
FROM_ID="${FROM_ID:-29:user-test-id-1234}"
FROM_NAME="${FROM_NAME:-Teams Test User}"
CONVERSATION_ID="${CONVERSATION_ID:-a:test-conversation-$(date +%s)}"
BOT_ID="${BOT_ID:-28:${MSTEAMS_APP_ID:-test-bot-app-id}}"
MESSAGE="${MESSAGE:-Xin chao, toi can duoc ho tro qua Microsoft Teams.}"

WEBHOOK_URL="${BACKEND_BASE_URL}/v1/webhook/msteams"

echo "[1/1] Sending MS Teams message activity..."
read -r -d '' PAYLOAD <<JSON || true
{
  "type": "message",
  "id": "test-activity-$(date +%s)",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "serviceUrl": "${BACKEND_BASE_URL}",
  "channelId": "msteams",
  "from": {
    "id": "${FROM_ID}",
    "name": "${FROM_NAME}",
    "aadObjectId": "aad-test-$(date +%s)"
  },
  "conversation": {
    "isGroup": false,
    "id": "${CONVERSATION_ID}",
    "tenantId": "test-tenant-id"
  },
  "recipient": {
    "id": "${BOT_ID}",
    "name": "Omnichannel Bot"
  },
  "text": "${MESSAGE}",
  "locale": "vi-VN"
}
JSON

EVENT_RES="$(curl -s -o /dev/null -w "%{http_code}" -X POST "${WEBHOOK_URL}" \
  -H 'Content-Type: application/json' \
  -d "${PAYLOAD}")"

if [[ "${EVENT_RES}" == "200" ]]; then
  echo "Activity sent successfully (HTTP 200)."
  echo "Check backend logs for conversation save and AI auto-reply status."
else
  echo "Unexpected response: HTTP ${EVENT_RES}"
  exit 1
fi

echo "Done."
