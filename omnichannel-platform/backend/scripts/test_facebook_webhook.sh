#!/usr/bin/env bash
set -euo pipefail

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
VERIFY_TOKEN="${VERIFY_TOKEN:-omnichannel-verify-token}"
PAGE_ID="${PAGE_ID:-${FACEBOOK_PAGE_ID:-123456789}}"
PSID="${PSID:-${FACEBOOK_USER_ID:-987654321}}"
USER_NAME="${USER_NAME:-Facebook Test User}"
MESSAGE="${MESSAGE:-Xin chao, toi muon duoc AI tu van san pham.}"

VERIFY_URL="${BACKEND_BASE_URL}/v1/webhook/facebook"

echo "[1/2] Verify webhook token..."
VERIFY_RES="$(curl -s --retry 10 --retry-connrefused --retry-delay 1 -G "${VERIFY_URL}" \
  --data-urlencode "hub.mode=subscribe" \
  --data-urlencode "hub.verify_token=${VERIFY_TOKEN}" \
  --data-urlencode "hub.challenge=challenge-ok")"

if [[ "${VERIFY_RES}" != "challenge-ok" ]]; then
  echo "Verify failed. Response: ${VERIFY_RES}"
  exit 1
fi

echo "Verify success"

echo "[2/2] Send inbound Facebook message event..."
read -r -d '' PAYLOAD <<JSON || true
{
  "object": "page",
  "entry": [
    {
      "id": "${PAGE_ID}",
      "time": $(date +%s)000,
      "messaging": [
        {
          "sender": {
            "id": "${PSID}"
          },
          "recipient": {
            "id": "${PAGE_ID}"
          },
          "timestamp": $(date +%s)000,
          "message": {
            "mid": "mid.\$(date +%s)",
            "text": "${MESSAGE}"
          }
        }
      ]
    }
  ]
}
JSON

EVENT_RES="$(curl -s -X POST "${VERIFY_URL}" \
  -H 'Content-Type: application/json' \
  -d "${PAYLOAD}")"

echo "Inbound event response: ${EVENT_RES}"
echo "Done. Check backend logs for conversation save and AI auto-reply status."
