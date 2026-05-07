# Facebook Messenger AI Auto-Reply Setup and Testing

This guide configures Facebook Messenger on the existing backend and helps you test AI chat end-to-end, similar to the WhatsApp integration.

## 1) Prepare environment variables

Set these values before running Docker:

```bash
export FACEBOOK_PAGE_ID="<your_facebook_page_id>"
export FACEBOOK_ACCESS_TOKEN="<your_facebook_page_access_token>"
export FACEBOOK_WEBHOOK_URL="https://<your-public-domain>/api/v1/webhook/facebook"
```

Optional:

```bash
export FACEBOOK_VERIFY_TOKEN="omnichannel-verify-token"
export FACEBOOK_CHANNEL_NAME="Facebook Messenger"
export FACEBOOK_AUTO_PROVISION="true"
```

Notes:
- `FACEBOOK_PAGE_ID` and `FACEBOOK_ACCESS_TOKEN` are required for auto-provision.
- Backend endpoint for Meta webhook is `/api/v1/webhook/facebook`.
- `FACEBOOK_PAGE_ID` is the Page ID from your Facebook App dashboard.
- `FACEBOOK_ACCESS_TOKEN` is a long-lived page access token.

## 2) Start backend

From project root:

```bash
docker-compose up -d --build backend
```

When backend starts successfully, it will auto-create or auto-update an active `FACEBOOK_MESSENGER` channel using env values (if `FACEBOOK_AUTO_PROVISION=true`).

## 3) Configure Meta Facebook Cloud API

In Meta app webhook settings:
- Callback URL: `https://<your-public-domain>/api/v1/webhook/facebook`
- Verify token: same value as `FACEBOOK_VERIFY_TOKEN`
- Subscribe to `messages` field for your Facebook Page.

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

You can simulate inbound Facebook events without Meta:

```bash
BACKEND_BASE_URL="http://localhost:8081/api" \
PAGE_ID="$FACEBOOK_PAGE_ID" \
VERIFY_TOKEN="${FACEBOOK_VERIFY_TOKEN:-omnichannel-verify-token}" \
MESSAGE="Xin chao, toi can AI tu van" \
./backend/scripts/test_facebook_webhook.sh
```

Expected result:
- Script prints `Verify success` and `EVENT_RECEIVED`.
- Backend logs show message persisted and chatbot auto-reply attempted.

## 6) Real channel test on Facebook

1. Send message from a real Facebook user to your business page.
2. Verify in backend logs:
   - inbound webhook received
   - conversation/message saved
   - outbound send API called successfully
3. Open frontend Conversations page and check the new Facebook Messenger conversation.

## 7) Troubleshooting

- `No active Facebook channel found for pageId=...`
  - Check that `FACEBOOK_PAGE_ID` environment variable is set correctly
  - Check that auto-provision is enabled and ran successfully on startup
  - Manually create a channel via API: `POST /api/v1/channels`

- Webhook verification fails (403)
  - Ensure `FACEBOOK_VERIFY_TOKEN` matches the verify token in Meta dashboard
  - Check that the verify token is not empty

- Messages not sent to Facebook
  - Check that access token is valid and hasn't expired
  - Verify that the PSID (Facebook user ID) is correct
  - Check backend logs for API errors

- AI auto-reply not triggered
  - Enable chatbot in settings (see step 4)
  - Check that chatbot provider API key is configured
  - Check backend logs for chatbot service errors

## 8) Manual Channel Creation

If auto-provision doesn't work, create channel manually:

```bash
TOKEN=$(curl -s -X POST http://localhost:8081/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@omnichannel.com","password":"Admin@123"}' \
  | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')

curl -s -X POST http://localhost:8081/api/v1/channels \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Facebook Messenger",
    "type": "FACEBOOK_MESSENGER",
    "pageId": "'$FACEBOOK_PAGE_ID'",
    "accessToken": "'$FACEBOOK_ACCESS_TOKEN'",
    "webhookUrl": "'$FACEBOOK_WEBHOOK_URL'"
  }'
```

## Implementation Details

### Architecture

- **FacebookMessengerService**: Handles incoming webhook events, message persistence, customer management, and outbound replies
- **FacebookChannelBootstrapService**: Auto-provisions channel on startup if env vars are configured
- **FacebookWebhookController**: Exposes webhook endpoints for Meta to call

### Message Flow

1. Facebook user sends message → Meta sends webhook to `/api/v1/webhook/facebook`
2. FacebookWebhookController receives and forwards to FacebookMessengerService
3. FacebookMessengerService:
   - Finds or creates Customer with PSID as externalId
   - Finds or creates Conversation
   - Saves Message
   - Broadcasts to agents via WebSocket
   - Triggers AI chatbot if enabled
4. ChatbotService generates AI reply
5. FacebookMessengerService sends reply back to Facebook via Graph API

### Database Schema

- **channels**: Stores page_id, access_token, webhook_url
- **conversations**: Links customer + channel + messages
- **messages**: Stores sender type, content, creation timestamp
- **customers**: Stores PSID in external_id field

## Support for Multiple Channels

The system supports multiple Facebook pages simultaneously:
- Each page gets its own Channel record with unique pageId
- Webhook routes messages to correct channel by pageId
- Each channel has independent configuration
