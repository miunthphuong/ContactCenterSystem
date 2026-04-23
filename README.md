# Contact Center System - Backend

A comprehensive Spring Boot-based contact center system with real-time messaging, ticket management, and ERP integration.

## Project Structure

```
src/main/java/com/contactcenter/
├── config/              # Configuration classes (Security, Redis, WebSocket, JPA)
├── controller/          # REST API controllers
├── service/             # Business logic services
├── repository/          # JPA repository interfaces
├── entity/              # JPA entity models
├── dto/                 # Data Transfer Objects
└── exception/           # Custom exceptions and global exception handler
```

## Technology Stack

- **Framework**: Spring Boot 3.1.5
- **Java Version**: 17
- **Database**: PostgreSQL
- **Cache**: Redis
- **Authentication**: Spring Security + JWT
- **Real-time Communication**: WebSocket (STOMP)
- **Build Tool**: Maven

## Dependencies

### Core Dependencies
- Spring Boot Starter Web - REST API support
- Spring Boot Starter Security - Security framework
- Spring Boot Starter Data JPA - ORM and database access
- Spring Boot Starter WebSocket - Real-time communication
- Spring Boot Starter Data Redis - Redis integration

### Database & Cache
- PostgreSQL Driver - Database driver
- Jedis - Redis client

### Authentication
- JJWT 0.12.3 - JWT token generation and validation

### Utilities
- Lombok - Reduce boilerplate code
- Spring Boot Starter Validation - Input validation

## Setup & Installation

### Prerequisites
- Java 17 or higher
- Maven 3.8.1 or higher
- PostgreSQL 12 or higher
- Redis 6 or higher

### Configuration

1. **Update `application.properties`**:
   - PostgreSQL connection details
   - Redis connection details
   - JWT secret key (change in production)
   - WebSocket allowed origins

2. **Create PostgreSQL Database**:
   ```sql
   CREATE DATABASE contact_center_db;
   ```

3. **Start Redis**:
   ```bash
   redis-server
   ```

### Build & Run

```bash
# Build the project
mvn clean package

# Run the application
mvn spring-boot:run

# Or run the JAR directly
java -jar target/contact-center-system-1.0.0.jar
```

The application will be available at `http://localhost:8080/api`

## API Configuration

### Base URL
```
http://localhost:8080/api
```

### CORS Configuration
Allowed origins (configurable in application.properties):
- http://localhost:3000 (React dev server)
- http://localhost:5173 (Vite dev server)

### WebSocket
- Endpoint: `/api/ws`
- Broker destinations: `/user`, `/queue`, `/topic`
- Application destination prefix: `/app`

## Security

### Default Security Rules
- All `/auth/**` endpoints are public
- All `/ws/**` endpoints are public
- All other endpoints require authentication
- JWT token required in `Authorization` header: `Bearer <token>`

### Password Encryption
- Algorithm: BCrypt
- Strength: 10 rounds (configurable)

## Redis Configuration

### Cache Keys Format
```
# Customer cache
customer:{id}
customer:phone:{phone}

# Product cache
product:{id}
product:all

# Promotion cache
promotion:{id}
promotion:all

# Session cache
session:{sessionId}

# Agent status cache
agent:status:{agentId}
```

### TTL Configuration
- Customer data: 5 minutes
- Product data: 30 minutes
- Session data: 24 hours
- Agent status: Real-time updates

## Database Schema

### Entity Relationships
- User (1) → Many (Ticket) - Agent assigned to tickets
- Customer (1) → Many (Ticket)
- Ticket (1) → Many (Message)
- Message (Many) ← User (Many) - Sender/Receiver relationship

### Auditing Fields
All entities include:
- `createdAt` - Timestamp of creation
- `updatedAt` - Timestamp of last update
- `createdBy` - User who created the record
- `updatedBy` - User who updated the record

## Modules Overview

### Phase 1: Backend Foundation
- ✅ Project Setup
- ✅ Authentication Module (User registration, login, JWT tokens, role-based access control)
- ✅ Database Models (Customer, Ticket, Message, Product, Promotion entities with relationships)
- ⏳ Ticket Management
- ⏳ Chat & Messaging
- ⏳ WebSocket Configuration
- ⏳ ERP Integration
- ⏳ Routing & Assignment
- ⏳ Dashboard/Analytics

## Next Steps

1. **Authentication Module**: User entity, JWT provider, login endpoints
2. **Database Models**: Define all entities and relationships
3. **Ticket Management**: REST endpoints for ticket operations
4. **Chat & Messaging**: Real-time messaging with WebSocket
5. **ERP Integration**: Connect with external systems

## Development

### Running Tests
```bash
mvn test
```

### Build Docker Image
```bash
docker build -t contact-center-system:1.0.0 .
```

## Logging

### Default Log Levels
- Root level: INFO
- Application level (com.contactcenter): DEBUG

### Configure in application.properties
```properties
logging.level.com.contactcenter=DEBUG
logging.level.org.springframework.security=DEBUG
```

## Troubleshooting

### Issue: PostgreSQL Connection Failed
- Verify PostgreSQL is running
- Check connection string in application.properties
- Ensure database exists

### Issue: Redis Connection Failed
- Verify Redis is running on localhost:6379
- Check Redis configuration in application.properties
- Run: `redis-cli ping`

### Issue: Port 8080 Already in Use
- Change port in application.properties: `server.port=8081`
- Or kill process: `lsof -i :8080 | kill -9 <PID>`

## License

This project is part of the Contact Center System initiative.

## Support

For issues or questions, please refer to the project documentation or contact the development team.
