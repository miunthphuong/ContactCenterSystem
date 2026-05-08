#!/bin/bash

API_URL="http://localhost:8081/api/v1"

# Login with an agent manager
echo "=== Logging in with AGENT_MANAGER (minh.tran) ==="
MANAGER_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "minh.tran@omnichannel.com",
    "password": "password"
  }')

MANAGER_TOKEN=$(echo "$MANAGER_RESPONSE" | jq -r '.data.accessToken')
MANAGER_ID=$(echo "$MANAGER_RESPONSE" | jq -r '.data.user.id')

if [ -z "$MANAGER_TOKEN" ] || [ "$MANAGER_TOKEN" = "null" ]; then
  echo "Failed to login with manager"
  echo "$MANAGER_RESPONSE" | jq '.'
  exit 1
fi

echo "Manager ID: $MANAGER_ID"
echo "Manager token: ${MANAGER_TOKEN:0:20}..."

# List users as manager (should see only their assigned agents)
echo -e "\n=== Manager listing users (should see only assigned agents) ==="
curl -s -X GET "$API_URL/auth/users" \
  -H "Authorization: Bearer $MANAGER_TOKEN" | jq '.data.content[] | {id, fullName, email, role}'

echo -e "\n=== Test Complete ==="
