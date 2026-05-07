#!/usr/bin/env bash
set -euo pipefail
# Test Zalo webhook

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
VERIFY_TOKEN="${VERIFY_TOKEN:-omnichannel-zalo-token}"
APP_ID="${APP_ID:-${ZALO_APP_ID:-zalo-app-123}}"
SENDER_ID="${SENDER_ID:-zalo-user-456}"
SENDER_NAME="${SENDER_NAME:-Zalo Test User}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham.}"

VERIFY_URL="${BACKEND_BASE_URL}/v1/webhook/zalo"

echo "[1/2] Verify webhook token..."
VERIFY_RES="$(curl -s --retry 5 --retry-connrefused --retry-delay 1 -G "${VERIFY_URL}" \
  --data-urlencode "verify_token=${VERIFY_TOKEN}" \
  --data-urlencode "challenge=challenge-ok")"

if [[ "${VERIFY_RES}" != "challenge-ok" ]]; then
  echo "Verify failed. Response: ${VERIFY_RES}"
  exit 1
fi
echo "Verify success"

echo "[2/2] Send inbound Zalo message event..."
PAYLOAD='{"appId":"'"${APP_ID}"'","events":[{"type":"message","sender":{"id":"'"${SENDER_ID}"'","name":"'"${SENDER_NAME}"'"},"message":{"msgId":"msg-'"$(date +%s)"'","text":"'"${MESSAGE}"'","type":"text"},"timestamp":'"$(date +%s)"'}]}'

EVENT_RES="$(curl -s -X POST "${VERIFY_URL}" -H 'Content-Type: application/json' -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
