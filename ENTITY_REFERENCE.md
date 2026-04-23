# Database Entities Quick Reference

## Entity Classes Summary

| Entity | Purpose | Key Fields | Relationships |
|--------|---------|-----------|----------------|
| **User** | System users (agents, admins) | id, username, email, password, role, status | 1:M Ticket, 1:M Message |
| **Customer** | External customers | id, name, phone, email, address | 1:M Ticket |
| **Ticket** | Support tickets | id, title, description, status, priority, customer_id, assigned_agent_id | M:1 Customer, M:1 User, 1:M Message |
| **Message** | Ticket messages | id, content, message_type, ticket_id, sender_id, is_read | M:1 Ticket, M:1 User |
| **Product** | Products/Services | id, name, sku, price, description, category, stock_quantity | Referenced in ERP |
| **Promotion** | Promotional offers | id, name, code, discount_amount, valid_from, valid_to | Referenced in ERP |

---

## Enums Reference

### UserRole
```java
public enum UserRole {
    ADMIN("Administrator - Full system access"),
    AGENT("Agent - Handle customer tickets and messages"),
    SUPERVISOR("Supervisor - Agent management and monitoring"),
    ANALYST("Analyst - Reporting and analytics")
}
```

### UserStatus
```java
public enum UserStatus {
    ACTIVE("User account is active"),
    INACTIVE("User account is inactive"),
    SUSPENDED("User account is suspended"),
    DELETED("User account is deleted")
}
```

### CustomerStatus
```java
public enum CustomerStatus {
    ACTIVE("Customer account is active"),
    INACTIVE("Customer account is inactive"),
    BANNED("Customer account is banned"),
    DELETED("Customer account is deleted")
}
```

### TicketStatus
```java
public enum TicketStatus {
    OPEN("Ticket is open and waiting for assignment"),
    IN_PROGRESS("Ticket is being handled by an agent"),
    ON_HOLD("Ticket is on hold waiting for customer response"),
    RESOLVED("Ticket has been resolved"),
    CLOSED("Ticket has been closed"),
    REOPENED("Ticket has been reopened"),
    ESCALATED("Ticket has been escalated")
}
```

### TicketPriority
```java
public enum TicketPriority {
    LOW("Low priority"),
    MEDIUM("Medium priority"),
    HIGH("High priority"),
    CRITICAL("Critical priority")
}
```

### MessageType
```java
public enum MessageType {
    TEXT("Text message"),
    IMAGE("Image attachment"),
    FILE("File attachment"),
    SYSTEM("System message"),
    NOTE("Internal note")
}
```

### ProductStatus
```java
public enum ProductStatus {
    ACTIVE("Product is active and available"),
    INACTIVE("Product is inactive"),
    DISCONTINUED("Product has been discontinued"),
    OUT_OF_STOCK("Product is out of stock")
}
```

### PromotionStatus
```java
public enum PromotionStatus {
    ACTIVE("Promotion is active"),
    SCHEDULED("Promotion is scheduled for future"),
    PAUSED("Promotion is paused"),
    EXPIRED("Promotion has expired"),
    ENDED("Promotion has ended"),
    CANCELLED("Promotion has been cancelled")
}
```

---

## Entity Files Location

### Entities
- [User.java](src/main/java/com/contactcenter/entity/User.java)
- [Customer.java](src/main/java/com/contactcenter/entity/Customer.java)
- [Ticket.java](src/main/java/com/contactcenter/entity/Ticket.java)
- [Message.java](src/main/java/com/contactcenter/entity/Message.java)
- [Product.java](src/main/java/com/contactcenter/entity/Product.java)
- [Promotion.java](src/main/java/com/contactcenter/entity/Promotion.java)

### Enums
- [UserRole.java](src/main/java/com/contactcenter/entity/UserRole.java)
- [UserStatus.java](src/main/java/com/contactcenter/entity/UserStatus.java)
- [CustomerStatus.java](src/main/java/com/contactcenter/entity/CustomerStatus.java)
- [TicketStatus.java](src/main/java/com/contactcenter/entity/TicketStatus.java)
- [TicketPriority.java](src/main/java/com/contactcenter/entity/TicketPriority.java)
- [MessageType.java](src/main/java/com/contactcenter/entity/MessageType.java)
- [ProductStatus.java](src/main/java/com/contactcenter/entity/ProductStatus.java)
- [PromotionStatus.java](src/main/java/com/contactcenter/entity/PromotionStatus.java)

### Repositories
- [UserRepository.java](src/main/java/com/contactcenter/repository/UserRepository.java)
- [CustomerRepository.java](src/main/java/com/contactcenter/repository/CustomerRepository.java)
- [TicketRepository.java](src/main/java/com/contactcenter/repository/TicketRepository.java)
- [MessageRepository.java](src/main/java/com/contactcenter/repository/MessageRepository.java)
- [ProductRepository.java](src/main/java/com/contactcenter/repository/ProductRepository.java)
- [PromotionRepository.java](src/main/java/com/contactcenter/repository/PromotionRepository.java)

### DTOs
- [CustomerRequest.java](src/main/java/com/contactcenter/dto/CustomerRequest.java)
- [CustomerResponse.java](src/main/java/com/contactcenter/dto/CustomerResponse.java)
- [TicketRequest.java](src/main/java/com/contactcenter/dto/TicketRequest.java)
- [MessageResponse.java](src/main/java/com/contactcenter/dto/MessageResponse.java)
- [SendMessageRequest.java](src/main/java/com/contactcenter/dto/SendMessageRequest.java)
- [ProductResponse.java](src/main/java/com/contactcenter/dto/ProductResponse.java)
- [PromotionResponse.java](src/main/java/com/contactcenter/dto/PromotionResponse.java)

---

## Common Repository Queries

### Customer Repository
```java
Optional<Customer> findByPhone(String phone);
Optional<Customer> findByEmail(String email);
List<Customer> findByStatus(CustomerStatus status);
List<Customer> searchByNameActive(String name);
long countActive();
```

### Ticket Repository
```java
List<Ticket> findByCustomerId(Long customerId);
List<Ticket> findOpenTicketsByAgentId(Long agentId);
List<Ticket> findByStatus(TicketStatus status);
List<Ticket> findOpenTickets();
List<Ticket> findUnassignedOpenTickets();
long countByStatus(TicketStatus status);
```

### Message Repository
```java
List<Message> findByTicketId(Long ticketId);
List<Message> findConversationHistory(Long ticketId);
List<Message> findBySenderId(Long senderId);
List<Message> findUnreadByTicketId(Long ticketId);
long countUnreadByTicketId(Long ticketId);
```

### Product Repository
```java
Optional<Product> findBySku(String sku);
List<Product> findByStatus(ProductStatus status);
List<Product> findAllActive();
List<Product> findByCategory(String category);
List<Product> searchByName(String name);
List<Product> findLowStockProducts();
```

### Promotion Repository
```java
Optional<Promotion> findByCode(String code);
List<Promotion> findByStatus(PromotionStatus status);
List<Promotion> findAllActive();
List<Promotion> findValidPromotions();
List<Promotion> findValidPromotionsByDate(LocalDate date);
```

---

## Entity Relationships

### One-to-Many Relationships

**User → Ticket (as assigned_agent)**
- One user can have many tickets assigned
- Mapped by: `assignedAgent` in Ticket
- Cascade: None (preserve tickets on user change)

**User → Message (as sender)**
- One user can send many messages
- Mapped by: `sender` in Message
- Cascade: None

**Customer → Ticket**
- One customer can have many tickets
- Mapped by: `customer` in Ticket
- Cascade: ALL (delete tickets if customer deleted)

**Ticket → Message**
- One ticket can have many messages
- Mapped by: `ticket` in Message
- Cascade: ALL (delete messages if ticket deleted)

---

## Key Annotations Explained

### @Entity
Marks a class as a JPA entity that maps to a database table.

### @Table
Customizes the table name and includes indexes:
```java
@Table(name = "customers", indexes = {
    @Index(name = "idx_phone", columnList = "phone", unique = true)
})
```

### @Id & @GeneratedValue
Primary key with auto-increment:
```java
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;
```

### @CreatedDate & @LastModifiedDate
Automatic timestamp management:
```java
@CreatedDate
private LocalDateTime createdAt;

@LastModifiedDate
private LocalDateTime updatedAt;
```

### @ManyToOne
Maps many-to-one relationship:
```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "customer_id")
private Customer customer;
```

### @OneToMany
Maps one-to-many relationship:
```java
@OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL)
private List<Message> messages;
```

### @Version
Optimistic locking:
```java
@Version
private Long version;
```

---

## Data Validation Annotations

### Field-Level Validation

**@NotBlank** - String cannot be null or whitespace
**@NotNull** - Field cannot be null
**@Size** - String length constraints
**@Email** - Valid email format
**@Positive** - Positive number
**@Min/@Max** - Numeric range

### Example
```java
@NotBlank(message = "Name is required")
@Size(min = 2, max = 100, message = "Name must be 2-100 chars")
private String name;
```

---

## Performance Considerations

### Indexing Strategy

1. **Primary Keys** - Automatically indexed
2. **Foreign Keys** - Indexed for JOIN performance
3. **Status Columns** - Indexed for frequent filtering
4. **Date Columns** - Indexed for range queries
5. **Unique Columns** - Unique constraint creates index

### Query Optimization

1. Use LAZY loading for large collections
2. Use pagination for list queries
3. Use projections to fetch only needed fields
4. Add composite indexes for common query patterns

### Example Query
```java
@Query("SELECT t FROM Ticket t WHERE t.customer.id = ?1 AND t.status = 'OPEN'")
List<Ticket> findOpenTicketsByCustomer(Long customerId);
```

---

## Table Schema Overview

```
Users (User Accounts)
├── id (PK)
├── username (UNIQUE)
├── email (UNIQUE)
├── password (hashed)
├── role (ENUM)
├── status (ENUM)
└── timestamps

Customers (Customer Accounts)
├── id (PK)
├── name
├── phone (UNIQUE)
├── email
├── address
└── status (ENUM)

Tickets (Support Tickets)
├── id (PK)
├── title
├── description
├── status (ENUM)
├── priority (ENUM)
├── customer_id (FK)
├── assigned_agent_id (FK)
└── timestamps

Messages (Ticket Messages)
├── id (PK)
├── ticket_id (FK)
├── sender_id (FK)
├── content
├── message_type (ENUM)
├── is_read
└── timestamps

Products (Product Catalog)
├── id (PK)
├── name
├── sku (UNIQUE)
├── price
├── category
├── stock_quantity
└── status (ENUM)

Promotions (Marketing Promotions)
├── id (PK)
├── name
├── code (UNIQUE)
├── discount_amount/percentage
├── valid_from/to
├── max_usage_count
└── status (ENUM)
```

---

## Testing Sample Data

### Create Sample Customer
```sql
INSERT INTO customers (name, phone, email, created_at, updated_at)
VALUES ('John Doe', '+1-555-0100', 'john@example.com', NOW(), NOW());
```

### Create Sample Ticket
```sql
INSERT INTO tickets (title, description, customer_id, status, priority, created_at, updated_at)
VALUES ('Cannot login', 'Unable to access account', 1, 'OPEN', 'HIGH', NOW(), NOW());
```

### Create Sample Message
```sql
INSERT INTO messages (ticket_id, sender_id, content, message_type, created_at)
VALUES (1, 1, 'I am unable to login to the system', 'TEXT', NOW());
```

---

## Related Documentation

- [DATABASE_MODELS.md](DATABASE_MODELS.md) - Comprehensive database documentation
- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) - User entity details
- README.md - Main project documentation
