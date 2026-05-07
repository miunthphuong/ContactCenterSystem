#!/usr/bin/env bash
set -euo pipefail
# Test Email webhook (inbound email simulation)

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
FROM_EMAIL="${FROM_EMAIL:-customer@example.com}"
FROM_NAME="${FROM_NAME:-Test Customer}"
TO_EMAIL="${TO_EMAIL:-support@company.com}"
SUBJECT="${SUBJECT:-Toi can ho tro}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham cua cac ban.}"

echo "[1/1] Send inbound email webhook..."
PAYLOAD='{"from":"'"${FROM_EMAIL}"'","fromName":"'"${FROM_NAME}"'","to":"'"${TO_EMAIL}"'","subject":"'"${SUBJECT}"'","bodyText":"'"${MESSAGE}"'"}'

EVENT_RES="$(curl -s -X POST "${BACKEND_BASE_URL}/v1/webhook/email" \
  -H 'Content-Type: application/json' \
  -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
