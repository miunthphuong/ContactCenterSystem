#!/usr/bin/env bash
set -euo pipefail

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
VERIFY_TOKEN="${VERIFY_TOKEN:-omnichannel-whatsapp-token}"
PHONE_NUMBER_ID="${PHONE_NUMBER_ID:-${WHATSAPP_PHONE_NUMBER_ID:-123456789012345}}"
WA_ID="${WA_ID:-84901234567}"
WA_NAME="${WA_NAME:-WhatsApp Test User}"
MESSAGE="${MESSAGE:-Xin chao, toi muon duoc AI tu van san pham.}"

VERIFY_URL="${BACKEND_BASE_URL}/v1/webhook/whatsapp"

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

echo "[2/2] Send inbound WhatsApp message event..."
read -r -d '' PAYLOAD <<JSON || true
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "WABA_TEST",
      "changes": [
        {
          "field": "messages",
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "${WA_ID}",
              "phone_number_id": "${PHONE_NUMBER_ID}"
            },
            "contacts": [
              {
                "profile": { "name": "${WA_NAME}" },
                "wa_id": "${WA_ID}"
              }
            ],
            "messages": [
              {
                "from": "${WA_ID}",
                "id": "wamid.TEST.$(date +%s)",
                "timestamp": "$(date +%s)",
                "type": "text",
                "text": { "body": "${MESSAGE}" }
              }
            ]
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
