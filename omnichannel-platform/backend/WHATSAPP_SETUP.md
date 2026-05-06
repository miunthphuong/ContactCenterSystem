# WhatsApp AI Auto-Reply Setup and Testing

This guide configures WhatsApp on the existing backend and helps you test AI chat end-to-end.

## 1) Prepare environment variables

Set these values before running Docker:

```bash
export WHATSAPP_PHONE_NUMBER_ID="<meta_phone_number_id>"
export WHATSAPP_ACCESS_TOKEN="<meta_permanent_access_token>"
export WHATSAPP_WEBHOOK_URL="https://<your-public-domain>/api/v1/webhook/whatsapp"
```

Optional:

```bash
export WHATSAPP_VERIFY_TOKEN="omnichannel-whatsapp-token"
export WHATSAPP_CHANNEL_NAME="WhatsApp Business Cloud"
export WHATSAPP_AUTO_PROVISION="true"
```

Notes:
- `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN` are required for auto-provision.
- Backend endpoint for Meta webhook is `/api/v1/webhook/whatsapp`.

## 2) Start backend

From project root:

```bash
docker-compose up -d --build backend
```

When backend starts successfully, it will auto-create or auto-update an active `WHATSAPP` channel using env values.

## 3) Configure Meta WhatsApp Cloud API

In Meta app webhook settings:
- Callback URL: `https://<your-public-domain>/api/v1/webhook/whatsapp`
- Verify token: same value as `WHATSAPP_VERIFY_TOKEN`
- Subscribe to `messages` field for your WhatsApp Business Account.

## 4) Enable AI auto-reply

By default chatbot config may be disabled. Enable it once:

1. Login and get JWT:

```bash
TOKEN=$(curl -s -X POST http://localhost:8081/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@omnichannel.com","password":"Admin@123"}' \
  | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
```

2. Turn on chatbot and choose provider:

```bash
curl -s -X PUT http://localhost:8081/api/v1/chatbot/settings \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "enabled": true,
    "provider": "AZURE",
    "botName": "Omnichannel AI",
    "systemPrompt": "Ban la tro ly cham soc khach hang. Tra loi ngan gon, lich su va huu ich."
  }'
```

If you use Anthropic, set provider to `ANTHROPIC` and ensure API key exists in env or DB config.

## 5) Quick local webhook simulation

You can simulate inbound WhatsApp events without Meta:

```bash
BACKEND_BASE_URL="http://localhost:8081/api" \
PHONE_NUMBER_ID="$WHATSAPP_PHONE_NUMBER_ID" \
VERIFY_TOKEN="${WHATSAPP_VERIFY_TOKEN:-omnichannel-whatsapp-token}" \
MESSAGE="Xin chao, toi can AI tu van" \
./backend/scripts/test_whatsapp_webhook.sh
```

Expected result:
- Script prints `Verify success` and `EVENT_RECEIVED`.
- Backend logs show message persisted and chatbot auto-reply attempted.

## 6) Real channel test on WhatsApp

1. Send message from a real WhatsApp user to your business number.
2. Verify in backend logs:
- inbound webhook received
- conversation/message saved
- outbound send API called successfully
3. Open frontend Conversations page and check the new WhatsApp conversation.

## 7) Troubleshooting

- `No active WhatsApp channel found for phoneNumberId=...`
  - `WHATSAPP_PHONE_NUMBER_ID` is missing or does not match Meta payload.
- `Failed to send WhatsApp message ...`
  - Check `WHATSAPP_ACCESS_TOKEN` validity and app permissions.
- No AI response
  - Ensure chatbot is enabled and provider API key is configured.
