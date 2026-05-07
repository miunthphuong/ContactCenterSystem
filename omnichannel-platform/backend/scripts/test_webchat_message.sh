#!/usr/bin/env bash
set -euo pipefail
# Test Webchat widget message endpoint

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
SESSION_ID="${SESSION_ID:-web-session-$(date +%s)}"
VISITOR_NAME="${VISITOR_NAME:-Web Visitor Test}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham.}"

echo "[1/1] Send inbound Webchat message..."
PAYLOAD='{"sessionId":"'"${SESSION_ID}"'","visitorName":"'"${VISITOR_NAME}"'","message":"'"${MESSAGE}"'"}'

EVENT_RES="$(curl -s -X POST "${BACKEND_BASE_URL}/v1/webchat/message" \
  -H 'Content-Type: application/json' \
  -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
