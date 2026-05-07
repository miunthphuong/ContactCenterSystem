#!/usr/bin/env bash
set -euo pipefail
# Test Instagram webhook - same format as Facebook (object=instagram)

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
VERIFY_TOKEN="${VERIFY_TOKEN:-omnichannel-verify-token}"
PAGE_ID="${PAGE_ID:-${INSTAGRAM_PAGE_ID:-ig-page-123}}"
IG_USER_ID="${IG_USER_ID:-ig-user-456}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham.}"

VERIFY_URL="${BACKEND_BASE_URL}/v1/webhook/instagram"

echo "[1/2] Verify webhook token..."
VERIFY_RES="$(curl -s --retry 5 --retry-connrefused --retry-delay 1 -G "${VERIFY_URL}" \
  --data-urlencode "hub.mode=subscribe" \
  --data-urlencode "hub.verify_token=${VERIFY_TOKEN}" \
  --data-urlencode "hub.challenge=challenge-ok")"

if [[ "${VERIFY_RES}" != "challenge-ok" ]]; then
  echo "Verify failed. Response: ${VERIFY_RES}"
  exit 1
fi
echo "Verify success"

echo "[2/2] Send inbound Instagram DM event..."
PAYLOAD='{"object":"instagram","entry":[{"id":"'"${PAGE_ID}"'","time":'"$(date +%s)"'000,"messaging":[{"sender":{"id":"'"${IG_USER_ID}"'"},"recipient":{"id":"'"${PAGE_ID}"'"},"timestamp":'"$(date +%s)"'000,"message":{"mid":"ig-mid-'"$(date +%s)"'","text":"'"${MESSAGE}"'"}}]}]}'

EVENT_RES="$(curl -s -X POST "${VERIFY_URL}" -H 'Content-Type: application/json' -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
