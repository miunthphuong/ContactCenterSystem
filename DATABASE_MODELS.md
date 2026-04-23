# Database Models Documentation

## Overview

This document describes all database entities for the Contact Center System, their relationships, and key properties.

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       DATABASE RELATIONSHIPS                    │
└─────────────────────────────────────────────────────────────────┘

                              User (Agents/Admins)
                                    ↑
                    ┌───────────────┼───────────────┐
                    │               │               │
              (assigned_agent)  (sender)        (receiver)
                    ↓               │               │
                 Ticket ←───────── Message ────────┘
                    ↑
              (customer_id)
                    │
                 Customer

    Product ◄──────┴──────► Promotion (through business logic)
```

## Entities

### 1. User Entity (Already Created)

**Table Name:** `users`

**Purpose:** Represents system users (agents, admins, supervisors, analysts)

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `username` (VARCHAR 50, UNIQUE, NOT NULL)
- `email` (VARCHAR 100, UNIQUE, NOT NULL)
- `password` (VARCHAR 255, NOT NULL) - BCrypt hashed
- `first_name` (VARCHAR 100)
- `last_name` (VARCHAR 100)
- `phone` (VARCHAR 20)
- `role` (ENUM: ADMIN, AGENT, SUPERVISOR, ANALYST)
- `status` (ENUM: ACTIVE, INACTIVE, SUSPENDED, DELETED)
- `created_at` (TIMESTAMP, NOT NULL)
- `updated_at` (TIMESTAMP, NOT NULL)
- `version` (BIGINT) - For optimistic locking

**Relationships:**
- One-to-Many with Ticket (as assigned_agent)
- One-to-Many with Message (as sender)

**Indexes:**
- idx_username (UNIQUE)
- idx_email (UNIQUE)

---

### 2. Customer Entity

**Table Name:** `customers`

**Purpose:** Represents external customers/clients

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `name` (VARCHAR 100, NOT NULL)
- `phone` (VARCHAR 20, UNIQUE, NOT NULL)
- `email` (VARCHAR 100, NOT NULL)
- `address` (VARCHAR 500)
- `city` (VARCHAR 100)
- `state` (VARCHAR 100)
- `zip_code` (VARCHAR 10)
- `notes` (TEXT)
- `status` (ENUM: ACTIVE, INACTIVE, BANNED, DELETED)
- `created_at` (TIMESTAMP, NOT NULL)
- `updated_at` (TIMESTAMP, NOT NULL)
- `version` (BIGINT)

**Relationships:**
- One-to-Many with Ticket

**Indexes:**
- idx_phone (UNIQUE)
- idx_email
- idx_created_at

**CustomerStatus Enum:**
```
ACTIVE      - Customer is active
INACTIVE    - Customer is inactive
BANNED      - Customer is banned
DELETED     - Customer is soft-deleted
```

---

### 3. Ticket Entity

**Table Name:** `tickets`

**Purpose:** Represents support tickets created by customers

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `title` (VARCHAR 200, NOT NULL)
- `description` (TEXT, NOT NULL)
- `status` (ENUM: OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED, REOPENED, ESCALATED)
- `priority` (ENUM: LOW, MEDIUM, HIGH, CRITICAL)
- `category` (VARCHAR 100)
- `resolution_notes` (TEXT)
- `customer_id` (BIGINT, FK, NOT NULL)
- `assigned_agent_id` (BIGINT, FK) - Nullable for unassigned tickets
- `created_at` (TIMESTAMP, NOT NULL)
- `updated_at` (TIMESTAMP, NOT NULL)
- `resolved_at` (TIMESTAMP)
- `closed_at` (TIMESTAMP)
- `version` (BIGINT)

**Relationships:**
- Many-to-One with Customer (customer_id)
- Many-to-One with User (assigned_agent_id)
- One-to-Many with Message

**Indexes:**
- idx_customer_id
- idx_assigned_agent_id
- idx_status
- idx_created_at
- idx_customer_status

**TicketStatus Enum:**
```
OPEN        - New ticket, unassigned
IN_PROGRESS - Being handled by agent
ON_HOLD     - Waiting for customer response
RESOLVED    - Issue resolved, pending closure
CLOSED      - Ticket closed
REOPENED    - Previously closed, reopened
ESCALATED   - Escalated to higher level
```

**TicketPriority Enum:**
```
LOW         - Non-urgent
MEDIUM      - Normal priority
HIGH        - Urgent
CRITICAL    - System down, immediate action needed
```

---

### 4. Message Entity

**Table Name:** `messages`

**Purpose:** Represents messages/conversation history in tickets

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `ticket_id` (BIGINT, FK, NOT NULL)
- `sender_id` (BIGINT, FK, NOT NULL) - User who sent message
- `content` (TEXT, NOT NULL)
- `message_type` (ENUM: TEXT, IMAGE, FILE, SYSTEM, NOTE)
- `attachment_url` (VARCHAR 500) - For file/image attachments
- `sender_type` (VARCHAR 50) - "AGENT" or "CUSTOMER"
- `sender_name` (VARCHAR 100) - For external customers
- `is_read` (BOOLEAN, DEFAULT FALSE)
- `created_at` (TIMESTAMP, NOT NULL)
- `read_at` (TIMESTAMP)
- `version` (BIGINT)

**Relationships:**
- Many-to-One with Ticket
- Many-to-One with User (sender)

**Indexes:**
- idx_ticket_id
- idx_sender_id
- idx_created_at
- idx_ticket_sender

**MessageType Enum:**
```
TEXT        - Text message
IMAGE       - Image attachment
FILE        - File attachment
SYSTEM      - System-generated message
NOTE        - Internal note (not visible to customer)
```

---

### 5. Product Entity

**Table Name:** `products`

**Purpose:** Represents products/services offered

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `name` (VARCHAR 100, NOT NULL)
- `sku` (VARCHAR 50, UNIQUE)
- `price` (DECIMAL 10,2, NOT NULL)
- `description` (TEXT)
- `image_url` (VARCHAR 500)
- `category` (VARCHAR 100)
- `stock_quantity` (INT, DEFAULT 0)
- `status` (ENUM: ACTIVE, INACTIVE, DISCONTINUED, OUT_OF_STOCK)
- `created_at` (TIMESTAMP, NOT NULL)
- `updated_at` (TIMESTAMP, NOT NULL)
- `version` (BIGINT)

**Relationships:**
- Referenced in ERP integration and dashboards

**Indexes:**
- idx_sku (UNIQUE)
- idx_status
- idx_created_at

**ProductStatus Enum:**
```
ACTIVE          - Available for sale
INACTIVE        - Not available
DISCONTINUED    - No longer sold
OUT_OF_STOCK    - Temporarily unavailable
```

---

### 6. Promotion Entity

**Table Name:** `promotions`

**Purpose:** Represents promotional offers/discounts

**Primary Fields:**
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `name` (VARCHAR 100, NOT NULL)
- `code` (VARCHAR 50, UNIQUE, NOT NULL)
- `description` (TEXT)
- `discount_amount` (DECIMAL 10,2, NOT NULL)
- `discount_percentage` (DECIMAL 10,2, DEFAULT 0)
- `maximum_discount` (DECIMAL 10,2, DEFAULT 0)
- `minimum_order_amount` (DECIMAL 10,2, DEFAULT 0)
- `valid_from` (DATE, NOT NULL)
- `valid_to` (DATE, NOT NULL)
- `max_usage_count` (INT, DEFAULT 0) - 0 = unlimited
- `usage_count` (INT, DEFAULT 0)
- `status` (ENUM: ACTIVE, SCHEDULED, PAUSED, EXPIRED, ENDED, CANCELLED)
- `is_active` (BOOLEAN, DEFAULT TRUE)
- `created_at` (TIMESTAMP, NOT NULL)
- `updated_at` (TIMESTAMP, NOT NULL)
- `version` (BIGINT)

**Relationships:**
- Used in ticket context (ERP integration)

**Indexes:**
- idx_code (UNIQUE)
- idx_status
- idx_valid_from
- idx_valid_to
- idx_created_at

**PromotionStatus Enum:**
```
ACTIVE      - Currently active
SCHEDULED   - Scheduled for future
PAUSED      - Temporarily paused
EXPIRED     - Date has passed
ENDED       - Usage limit reached
CANCELLED   - Manually cancelled
```

---

## Key Features

### 1. Auditing
All entities include automatic timestamp tracking:
- `created_at` - Set at creation
- `updated_at` - Updated on every modification
- Managed by `@CreatedDate` and `@LastModifiedDate`

### 2. Optimistic Locking
All entities include `@Version` field for:
- Preventing lost updates in concurrent scenarios
- Automatic increment on modifications
- Exception thrown on version mismatch

### 3. Performance Indexing
Strategic indexes on:
- Primary and foreign keys
- Status columns (frequently filtered)
- Date columns (for range queries)
- Composite indexes for common query patterns

### 4. Relationships
**Cascading Rules:**
- DELETE on parent cascades to children (Ticket → Messages)
- LAZY loading for performance on large collections
- Proper foreign key constraints

### 5. Soft Deletes
Status field allows logical deletion:
- Records retained for audit trail
- Active records filtered by status queries

---

## Data Validation

### Entity-Level Validation

**User:**
- Username: 3-50 chars, unique
- Email: Valid format, unique
- Password: 6-100 chars (hashed)

**Customer:**
- Name: Required, 2-100 chars
- Phone: Required, unique, 10-20 chars
- Email: Valid format

**Ticket:**
- Title: Required, 2-200 chars
- Description: Required, max 5000 chars
- Customer: Required (FK)

**Message:**
- Content: Required, max 5000 chars
- Ticket: Required (FK)
- Sender: Required (FK)

**Product:**
- Name: Required, 1-100 chars
- Price: Positive decimal
- SKU: Unique if provided

**Promotion:**
- Code: Required, unique
- Valid dates: valid_from ≤ valid_to
- Discount: Either amount or percentage

---

## Query Performance Tips

### High-Traffic Queries

**1. Find Tickets by Customer:**
```
Use index: idx_customer_id
```

**2. Find Agent's Open Tickets:**
```
Use index: idx_assigned_agent_id, idx_status
Filter: status NOT IN ('CLOSED', 'RESOLVED')
```

**3. Find Unread Messages:**
```
Use index: idx_ticket_id
Filter: is_read = FALSE
```

**4. Search Customers:**
```
Use index: idx_phone or full-text search on name
```

### Pagination

All list endpoints should support pagination:
- Page size: 10-100 items (configurable)
- Sort by: created_at DESC (default)
- Use LIMIT/OFFSET for large result sets

---

## Relationships Summary

| From | To | Type | FK Field | Cascade |
|------|----|----|----------|---------|
| User | Ticket | 1:M | assigned_agent_id | - |
| User | Message | 1:M | sender_id | - |
| Customer | Ticket | 1:M | customer_id | ALL |
| Ticket | Message | 1:M | ticket_id | ALL |

---

## Database Schema SQL

### Create Tables

```sql
-- Customers Table
CREATE TABLE customers (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL,
    address VARCHAR(500),
    city VARCHAR(100),
    state VARCHAR(100),
    zip_code VARCHAR(10),
    notes TEXT,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    version BIGINT DEFAULT 0,
    INDEX idx_phone (phone),
    INDEX idx_email (email),
    INDEX idx_created_at (created_at)
);

-- Tickets Table
CREATE TABLE tickets (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'OPEN',
    priority VARCHAR(20) DEFAULT 'MEDIUM',
    category VARCHAR(100),
    resolution_notes TEXT,
    customer_id BIGINT NOT NULL,
    assigned_agent_id BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    closed_at TIMESTAMP,
    version BIGINT DEFAULT 0,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_agent_id) REFERENCES users(id),
    INDEX idx_customer_id (customer_id),
    INDEX idx_assigned_agent_id (assigned_agent_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Messages Table
CREATE TABLE messages (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    ticket_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'TEXT',
    attachment_url VARCHAR(500),
    sender_type VARCHAR(50),
    sender_name VARCHAR(100),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP,
    version BIGINT DEFAULT 0,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    INDEX idx_ticket_id (ticket_id),
    INDEX idx_sender_id (sender_id),
    INDEX idx_created_at (created_at)
);

-- Products Table
CREATE TABLE products (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    sku VARCHAR(50) UNIQUE,
    price DECIMAL(10, 2) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    category VARCHAR(100),
    stock_quantity INT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    version BIGINT DEFAULT 0,
    INDEX idx_sku (sku),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Promotions Table
CREATE TABLE promotions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    discount_amount DECIMAL(10, 2) NOT NULL,
    discount_percentage DECIMAL(10, 2) DEFAULT 0,
    maximum_discount DECIMAL(10, 2) DEFAULT 0,
    minimum_order_amount DECIMAL(10, 2) DEFAULT 0,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    max_usage_count INT DEFAULT 0,
    usage_count INT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    version BIGINT DEFAULT 0,
    INDEX idx_code (code),
    INDEX idx_status (status),
    INDEX idx_valid_from (valid_from),
    INDEX idx_valid_to (valid_to)
);
```

---

## Persistence Configuration

All entities are configured with:
- **Auditing**: Automatic timestamp management
- **Versioning**: Optimistic locking support
- **Cascading**: Proper cascade rules for data consistency
- **Lazy Loading**: Reduced memory footprint
- **Indexing**: Performance optimization

---

## Next Steps

1. **Ticket Management Module**: CRUD operations with auto-assignment
2. **Messaging Module**: Message creation and conversation history
3. **ERP Integration**: Product and promotion data retrieval
4. **Reporting**: Analytics queries on these entities

## Related Documentation

- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) - User entity details
- [API_TESTING_GUIDE.md](API_TESTING_GUIDE.md) - Testing endpoints
