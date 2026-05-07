#!/usr/bin/env bash
set -euo pipefail
# Test SMS webhook (JSON format - maps Twilio/other provider to generic format)

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
FROM_PHONE="${FROM_PHONE:-+84901234567}"
TO_PHONE="${TO_PHONE:-+84800000001}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham.}"

echo "[1/1] Send inbound SMS webhook (JSON)..."
PAYLOAD='{"from":"'"${FROM_PHONE}"'","to":"'"${TO_PHONE}"'","body":"'"${MESSAGE}"'","messageSid":"SM-test-'"$(date +%s)"'"}'

EVENT_RES="$(curl -s -X POST "${BACKEND_BASE_URL}/v1/webhook/sms" \
  -H 'Content-Type: application/json' \
  -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
