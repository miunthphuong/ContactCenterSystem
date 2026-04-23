# API Testing Guide - Authentication Module

Quick reference for testing the authentication endpoints using cURL, Postman, or HTTP clients.

## Base URL
```
http://localhost:8080/api
```

## Test Data

### Test User 1 (Agent)
```
Username: agent_john
Email: john@example.com
Password: AgentPass123
First Name: John
Last Name: Doe
Phone: +1-555-0100
Role: AGENT
```

### Test User 2 (Admin)
```
Username: admin_sarah
Email: sarah@example.com
Password: AdminPass123
First Name: Sarah
Last Name: Smith
Phone: +1-555-0101
Role: ADMIN (Manual DB update needed)
```

## Testing Scenarios

### 1. Health Check
Test if the auth service is running.

**Request:**
```bash
curl -X GET http://localhost:8080/api/auth/health
```

**Expected Response (200 OK):**
```json
{
  "message": "Auth service is healthy"
}
```

---

### 2. Register New User

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "agent_john",
    "email": "john@example.com",
    "password": "AgentPass123",
    "confirmPassword": "AgentPass123",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1-555-0100"
  }'
```

**Expected Response (201 Created):**
```json
{
  "accessToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": 1,
    "username": "agent_john",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "AGENT",
    "phone": "+1-555-0100",
    "status": "ACTIVE",
    "createdAt": "2026-04-24 10:30:00"
  }
}
```

**Save the tokens for next steps:**
```
ACCESS_TOKEN="eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9..."
REFRESH_TOKEN="eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9..."
```

**Test Invalid Cases:**

*Password mismatch:*
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "agent_jane",
    "email": "jane@example.com",
    "password": "Pass123",
    "confirmPassword": "Pass456",
    "firstName": "Jane",
    "lastName": "Smith"
  }'
```
Expected: 400 Bad Request - "Passwords do not match"

*Duplicate username:*
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "agent_john",
    "email": "another@example.com",
    "password": "Pass123",
    "confirmPassword": "Pass123",
    "firstName": "Another",
    "lastName": "User"
  }'
```
Expected: 409 Conflict - "Username already exists"

---

### 3. Login

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "agent_john",
    "password": "AgentPass123",
    "rememberMe": false
  }'
```

**Expected Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": 1,
    "username": "agent_john",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "AGENT",
    "phone": "+1-555-0100",
    "status": "ACTIVE",
    "createdAt": "2026-04-24 10:30:00"
  }
}
```

**Test Invalid Cases:**

*Invalid password:*
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "agent_john",
    "password": "WrongPassword"
  }'
```
Expected: 401 Unauthorized - "Invalid username or password"

*Non-existent user:*
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "nonexistent",
    "password": "SomePass123"
  }'
```
Expected: 401 Unauthorized - "Invalid username or password"

---

### 4. Get Current User

**Request:**
```bash
curl -X GET http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response (200 OK):**
```json
{
  "id": 1,
  "username": "agent_john",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "role": "AGENT",
  "phone": "+1-555-0100",
  "status": "ACTIVE",
  "createdAt": "2026-04-24 10:30:00"
}
```

**Test Invalid Cases:**

*Missing token:*
```bash
curl -X GET http://localhost:8080/api/auth/me
```
Expected: 401 Unauthorized

*Invalid token:*
```bash
curl -X GET http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer invalid-token"
```
Expected: 401 Unauthorized - "Invalid JWT token"

---

### 5. Update User Profile

**Request:**
```bash
curl -X PUT http://localhost:8080/api/auth/profile \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Smith",
    "phone": "+1-555-0200",
    "email": "john.smith@example.com"
  }'
```

**Expected Response (200 OK):**
```json
{
  "id": 1,
  "username": "agent_john",
  "email": "john.smith@example.com",
  "firstName": "John",
  "lastName": "Smith",
  "role": "AGENT",
  "phone": "+1-555-0200",
  "status": "ACTIVE",
  "createdAt": "2026-04-24 10:30:00"
}
```

---

### 6. Change Password

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "AgentPass123",
    "newPassword": "NewAgentPass456",
    "confirmPassword": "NewAgentPass456"
  }'
```

**Expected Response (200 OK):**
```json
{
  "message": "Password changed successfully"
}
```

**Test Invalid Cases:**

*Wrong current password:*
```bash
curl -X POST http://localhost:8080/api/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "WrongPassword",
    "newPassword": "NewAgentPass456",
    "confirmPassword": "NewAgentPass456"
  }'
```
Expected: 401 Unauthorized - "Current password is incorrect"

*New passwords don't match:*
```bash
curl -X POST http://localhost:8080/api/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "AgentPass123",
    "newPassword": "NewAgentPass456",
    "confirmPassword": "DifferentPass789"
  }'
```
Expected: 400 Bad Request - "Passwords do not match"

---

### 7. Refresh Token

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "'$REFRESH_TOKEN'"
  }'
```

**Expected Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": { ... }
}
```

**Test Invalid Cases:**

*Invalid refresh token:*
```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "invalid-token"
  }'
```
Expected: 401 Unauthorized - "Invalid or expired refresh token"

---

### 8. Logout

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/logout \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response (200 OK):**
```json
{
  "message": "User logged out successfully"
}
```

---

## Validation Testing

### Valid Inputs

**Valid Username:**
- Length: 3-50 characters
- Example: `agent_john`, `john123`, `j_doe`

**Valid Email:**
- Format: `user@domain.com`
- Example: `john@example.com`

**Valid Password:**
- Length: 6-100 characters
- Example: `SecurePass123`

**Valid Phone:**
- Any format
- Example: `+1-555-0100`, `(555) 010-0100`, `5550100100`

### Invalid Inputs

**Invalid Username (too short):**
```bash
{
  "username": "ab",  # Less than 3 characters
  ...
}
```
Expected: Validation error

**Invalid Email:**
```bash
{
  "email": "not-an-email",
  ...
}
```
Expected: Validation error

**Invalid Password (too short):**
```bash
{
  "password": "pass",  # Less than 6 characters
  ...
}
```
Expected: Validation error

---

## Performance Testing

### Test with Multiple Users

Create 10 users and measure response time:

```bash
for i in {1..10}; do
  curl -X POST http://localhost:8080/api/auth/register \
    -H "Content-Type: application/json" \
    -d "{
      \"username\": \"user_$i\",
      \"email\": \"user$i@example.com\",
      \"password\": \"Pass$i@123\",
      \"confirmPassword\": \"Pass$i@123\",
      \"firstName\": \"User\",
      \"lastName\": \"$i\"
    }"
  echo ""
done
```

### Test Concurrent Logins

Use Apache Bench or wrk:

```bash
# Using Apache Bench
ab -n 100 -c 10 -p login.json http://localhost:8080/api/auth/login

# login.json content:
# {
#   "username": "agent_john",
#   "password": "AgentPass123"
# }
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| 401 Unauthorized on protected endpoints | Ensure token is valid and not expired, use /auth/refresh |
| 400 Bad Request | Check request body format and required fields |
| 409 Conflict (Username/Email exists) | Use different username/email or clear test data |
| 500 Internal Server Error | Check application logs and database connection |
| CORS errors | Verify frontend URL is in allowed origins |

---

## Database Setup for Testing

### Clear Test Data
```sql
DELETE FROM users WHERE username LIKE 'user_%' OR username LIKE 'agent_%' OR username LIKE 'admin_%';
```

### Create Admin User (for testing role-based access)
```sql
INSERT INTO users (username, email, password, first_name, last_name, role, status, created_at, updated_at)
VALUES (
  'admin_sarah',
  'sarah@example.com',
  '$2a$10$...',  -- BCrypt hash of 'AdminPass123'
  'Sarah',
  'Smith',
  'ADMIN',
  'ACTIVE',
  NOW(),
  NOW()
);
```

---

## Next Steps

1. Test all endpoints with valid/invalid inputs
2. Verify error responses match documentation
3. Test token expiration and refresh
4. Test role-based access control (after implementing admin endpoints)
5. Load testing to ensure performance under stress
