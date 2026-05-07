#!/usr/bin/env bash
set -euo pipefail
# Test Telegram webhook (simulate Telegram Bot API update)

BACKEND_BASE_URL="${BACKEND_BASE_URL:-http://localhost:8081/api}"
BOT_TOKEN="${BOT_TOKEN:-${TELEGRAM_BOT_TOKEN:-test-bot-token}}"
CHAT_ID="${CHAT_ID:-123456789}"
USER_ID="${USER_ID:-${CHAT_ID}}"
FIRST_NAME="${FIRST_NAME:-Telegram}"
LAST_NAME="${LAST_NAME:-Test User}"
MESSAGE="${MESSAGE:-Xin chao, toi can tu van san pham.}"

WEBHOOK_URL="${BACKEND_BASE_URL}/v1/webhook/telegram/${BOT_TOKEN}"

echo "[1/1] Send inbound Telegram message update..."
PAYLOAD='{"update_id":'"$(date +%s)"',"message":{"message_id":1,"from":{"id":'"${USER_ID}"',"is_bot":false,"first_name":"'"${FIRST_NAME}"'","last_name":"'"${LAST_NAME}"'","username":"testuser"},"chat":{"id":'"${CHAT_ID}"',"type":"private","first_name":"'"${FIRST_NAME}"'","last_name":"'"${LAST_NAME}"'"},"date":'"$(date +%s)"',"text":"'"${MESSAGE}"'"}}'

EVENT_RES="$(curl -s -X POST "${WEBHOOK_URL}" -H 'Content-Type: application/json' -d "${PAYLOAD}")"
echo "Response: ${EVENT_RES}"
echo "Done. Check backend logs."
