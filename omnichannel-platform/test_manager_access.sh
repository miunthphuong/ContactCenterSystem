#!/bin/bash

API_URL="http://localhost:8081/api/v1"

# Login with admin first to get a token
echo "=== Logging in with admin ==="
ADMIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@omnichannel.com",
    "password": "password"
  }')

ADMIN_TOKEN=$(echo "$ADMIN_RESPONSE" | jq -r '.data.accessToken')

if [ -z "$ADMIN_TOKEN" ] || [ "$ADMIN_TOKEN" = "null" ]; then
  echo "Failed to login with admin"
  echo "$ADMIN_RESPONSE" | jq '.'
  exit 1
fi

echo "Admin token: ${ADMIN_TOKEN:0:20}..."

# List all users (admin should see all)
echo -e "\n=== Admin listing all users ==="
curl -s -X GET "$API_URL/auth/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.data.content[] | {id, fullName, email, role}'

echo -e "\n=== Test Complete ==="
