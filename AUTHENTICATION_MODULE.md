# Authentication Module Documentation

## Overview

The Authentication Module provides comprehensive user authentication and authorization for the Contact Center System. It includes user registration, login, JWT token management, and role-based access control.

## Features

- ✅ User registration with validation
- ✅ Secure login with username/password
- ✅ JWT access and refresh tokens
- ✅ Role-based access control (ADMIN, AGENT, SUPERVISOR, ANALYST)
- ✅ User account status management
- ✅ Password hashing with BCrypt
- ✅ Token refresh mechanism
- ✅ User profile management
- ✅ Password change functionality
- ✅ Account locking/unlocking
- ✅ Comprehensive error handling

## User Roles

| Role | Description | Permissions |
|------|-------------|-------------|
| ADMIN | Administrator | Full system access, user management, system configuration |
| AGENT | Contact Center Agent | Ticket handling, messaging, basic reporting |
| SUPERVISOR | Team Supervisor | Agent monitoring, team management, reporting |
| ANALYST | Business Analyst | Advanced reporting, analytics, data access |

## User Status

| Status | Description |
|--------|-------------|
| ACTIVE | User account is active and can login |
| INACTIVE | User account is inactive, cannot login |
| SUSPENDED | User account is suspended, cannot login |
| DELETED | User account is deleted (soft delete) |

## API Endpoints

### Public Endpoints (No Authentication Required)

#### 1. Register New User
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_agent",
  "email": "john@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}

Response (201 Created):
{
  "accessToken": "eyJhbGciOiJIUzUxMiJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": 1,
    "username": "john_agent",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "AGENT",
    "phone": "+1234567890",
    "status": "ACTIVE",
    "createdAt": "2026-04-24 10:00:00"
  }
}
```

#### 2. Login
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "john_agent",
  "password": "SecurePass123",
  "rememberMe": false
}

Response (200 OK):
{
  "accessToken": "eyJhbGciOiJIUzUxMiJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": 1,
    "username": "john_agent",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "AGENT",
    "phone": "+1234567890",
    "status": "ACTIVE",
    "createdAt": "2026-04-24 10:00:00"
  }
}
```

#### 3. Refresh Token
```
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzUxMiJ9..."
}

Response (200 OK):
{
  "accessToken": "eyJhbGciOiJIUzUxMiJ9...",
  "refreshToken": "eyJhbGciOiJIUzUxMiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": { ... }
}
```

#### 4. Health Check
```
GET /api/auth/health

Response (200 OK):
{
  "message": "Auth service is healthy"
}
```

### Protected Endpoints (Authentication Required)

All protected endpoints require the `Authorization` header with a valid JWT token:
```
Authorization: Bearer eyJhbGciOiJIUzUxMiJ9...
```

#### 5. Get Current User
```
GET /api/auth/me
Authorization: Bearer <accessToken>

Response (200 OK):
{
  "id": 1,
  "username": "john_agent",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "role": "AGENT",
  "phone": "+1234567890",
  "status": "ACTIVE",
  "createdAt": "2026-04-24 10:00:00"
}
```

#### 6. Update User Profile
```
PUT /api/auth/profile
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Smith",
  "phone": "+1987654321",
  "email": "john.smith@example.com"
}

Response (200 OK):
{
  "id": 1,
  "username": "john_agent",
  "email": "john.smith@example.com",
  "firstName": "John",
  "lastName": "Smith",
  "role": "AGENT",
  "phone": "+1987654321",
  "status": "ACTIVE",
  "createdAt": "2026-04-24 10:00:00"
}
```

#### 7. Change Password
```
POST /api/auth/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "currentPassword": "SecurePass123",
  "newPassword": "NewSecurePass456",
  "confirmPassword": "NewSecurePass456"
}

Response (200 OK):
{
  "message": "Password changed successfully"
}
```

#### 8. Logout
```
POST /api/auth/logout
Authorization: Bearer <accessToken>

Response (200 OK):
{
  "message": "User logged out successfully"
}
```

## Error Responses

All error responses follow this format:

```json
{
  "message": "Error message",
  "errorCode": "ERROR_CODE",
  "statusCode": 400,
  "path": "/api/auth/login",
  "timestamp": "2026-04-24 10:00:00",
  "details": null
}
```

### Common Error Codes

| Error Code | Status | Description |
|-----------|--------|-------------|
| INVALID_CREDENTIALS | 401 | Invalid username or password |
| USERNAME_EXISTS | 409 | Username already registered |
| EMAIL_EXISTS | 409 | Email already registered |
| INVALID_REFRESH_TOKEN | 401 | Refresh token is invalid or expired |
| PASSWORD_MISMATCH | 400 | Passwords do not match |
| INVALID_PASSWORD | 401 | Current password is incorrect |
| USER_NOT_FOUND | 404 | User not found |
| UNAUTHORIZED | 401 | Missing or invalid authentication |
| VALIDATION_ERROR | 400 | Request validation failed |

## Security Features

### Password Security
- BCrypt hashing with 10 rounds
- Minimum 6 characters, maximum 100 characters
- Never exposed in API responses
- Regular password change recommendations

### JWT Tokens
- **Access Token**: 24 hours expiration
- **Refresh Token**: 7 days expiration
- **Algorithm**: HS512 (HMAC SHA-512)
- **Payload**: Username, issue time, expiration time
- **Signature**: Verified on each request

### Session Management
- Stateless authentication (no server-side sessions)
- Automatic token validation on each request
- Clear context on logout
- Account locking available for security

## Request Validation

### Registration Validation
- Username: 3-50 characters, must be unique
- Email: Valid email format, must be unique
- Password: 6-100 characters, must match confirm password
- First Name: 2-100 characters, required
- Last Name: 2-100 characters, required
- Phone: Optional

### Login Validation
- Username: Required
- Password: Required

### Token Refresh Validation
- Refresh Token: Required and must be valid

## CORS Configuration

Allowed origins (configured in `application.properties`):
- http://localhost:3000 (React)
- http://localhost:5173 (Vite)
- http://localhost:8080 (Backend)

## Role-Based Access Control

Use `@PreAuthorize` annotations to restrict endpoints by role:

```java
// Allow only authenticated users
@PreAuthorize("isAuthenticated()")
public ResponseEntity<?> endpoint() { ... }

// Allow only ADMIN role
@PreAuthorize("hasRole('ADMIN')")
public ResponseEntity<?> endpoint() { ... }

// Allow ADMIN or SUPERVISOR
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
public ResponseEntity<?> endpoint() { ... }

// Complex expression
@PreAuthorize("hasRole('ADMIN') or @userService.isCurrentUser(#userId)")
public ResponseEntity<?> endpoint(@PathVariable Long userId) { ... }
```

## Implementation Details

### Database Schema

**Users Table**
```sql
CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'AGENT',
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  account_non_expired BOOLEAN DEFAULT TRUE,
  account_non_locked BOOLEAN DEFAULT TRUE,
  credentials_non_expired BOOLEAN DEFAULT TRUE,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  last_login_at VARCHAR(100),
  version BIGINT DEFAULT 0,
  INDEX idx_username (username),
  INDEX idx_email (email)
);
```

### Key Classes

- **User**: JPA entity implementing Spring Security's `UserDetails`
- **UserRole**: Enum for user roles
- **UserStatus**: Enum for account status
- **JwtTokenProvider**: Token generation and validation
- **JwtAuthenticationFilter**: Intercepts requests and validates JWT
- **AuthService**: Core authentication business logic
- **UserService**: User management operations
- **UserDetailsServiceImpl**: Custom Spring Security user loader
- **AuthController**: REST endpoints for authentication
- **SecurityConfig**: Spring Security configuration

## Configuration

Required properties in `application.properties`:

```properties
# JWT Configuration
jwt.secret=your-secret-key-change-in-production-minimum-32-characters
jwt.expiration=86400000        # 24 hours in milliseconds
jwt.refresh-expiration=604800000  # 7 days in milliseconds

# CORS
websocket.allowed-origins=http://localhost:3000,http://localhost:5173
```

## Testing

### Using cURL

```bash
# Register
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "test_user",
    "email": "test@example.com",
    "password": "Test123",
    "confirmPassword": "Test123",
    "firstName": "Test",
    "lastName": "User"
  }'

# Login
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "test_user",
    "password": "Test123"
  }'

# Get Current User
curl -X GET http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Next Steps

1. **Database Models Module**: Create entity relationships with other modules
2. **Role-Based Endpoints**: Implement admin endpoints for user management
3. **Token Blacklist**: Implement token revocation for enhanced security
4. **MFA**: Add multi-factor authentication support
5. **Social Login**: Integration with OAuth providers

## Troubleshooting

### Issue: "Invalid JWT signature"
**Solution**: Verify that `jwt.secret` is the same on all instances. For production, use a strong secret (minimum 32 characters).

### Issue: "User not found"
**Solution**: Ensure the user is registered and active. Check UserStatus in the database.

### Issue: "Token expired"
**Solution**: Use the refresh endpoint to get a new access token.

### Issue: "CORS errors"
**Solution**: Verify that the frontend URL is added to the `websocket.allowed-origins` configuration.

## Security Recommendations

1. **Production Setup**:
   - Use a strong JWT secret (minimum 32 characters, use secure random generation)
   - Store JWT secret in environment variables, not in code
   - Use HTTPS for all API calls
   - Consider using a secret management service (AWS Secrets Manager, HashiCorp Vault)

2. **Token Management**:
   - Implement token revocation/blacklist for logout
   - Consider shorter access token expiration (15-30 minutes)
   - Use refresh tokens to obtain new access tokens

3. **Password Policy**:
   - Enforce strong password requirements
   - Implement password history to prevent reuse
   - Add account lockout after multiple failed attempts
   - Send password change confirmation emails

4. **API Security**:
   - Rate limit authentication endpoints
   - Log authentication attempts and failures
   - Monitor for suspicious activity
   - Use audit logs for compliance

## Related Modules

- **Database Models**: User-related entity relationships
- **Ticket Management**: User as assigned agent
- **WebSocket Configuration**: User authentication for real-time messaging
- **Dashboard/Analytics**: User activity tracking
