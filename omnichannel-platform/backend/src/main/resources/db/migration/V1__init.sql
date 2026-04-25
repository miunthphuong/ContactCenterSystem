-- ============================================================
-- Omnichannel CRM Platform - Initial Schema
-- ============================================================

-- Users (Agents/Admins)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    avatar VARCHAR(500),
    role VARCHAR(20) NOT NULL DEFAULT 'AGENT',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    department VARCHAR(100),
    extension VARCHAR(50),
    last_login_at TIMESTAMP,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_users_email ON users(email) WHERE deleted = FALSE;
CREATE INDEX idx_users_role ON users(role) WHERE deleted = FALSE;

-- Customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20),
    email VARCHAR(150),
    full_name VARCHAR(150) NOT NULL,
    avatar VARCHAR(500),
    gender VARCHAR(10) DEFAULT 'UNKNOWN',
    birthday DATE,
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(10) DEFAULT 'VN',
    member_rank VARCHAR(20) NOT NULL DEFAULT 'NONE',
    stage VARCHAR(20) NOT NULL DEFAULT 'NEW',
    total_points BIGINT NOT NULL DEFAULT 0,
    lifetime_value DECIMAL(18,2) NOT NULL DEFAULT 0,
    notes TEXT,
    source VARCHAR(50),
    external_id VARCHAR(100),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_customers_phone ON customers(phone) WHERE deleted = FALSE;
CREATE INDEX idx_customers_email ON customers(email) WHERE deleted = FALSE;
CREATE INDEX idx_customers_stage ON customers(stage) WHERE deleted = FALSE;
CREATE INDEX idx_customers_rank ON customers(member_rank) WHERE deleted = FALSE;

-- Customer Tags
CREATE TABLE customer_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    color VARCHAR(10) DEFAULT '#6366f1',
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Channels
CREATE TABLE channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    type VARCHAR(30) NOT NULL,
    page_id VARCHAR(200),
    access_token TEXT,
    webhook_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    config TEXT,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Conversations
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    channel_id UUID REFERENCES channels(id),
    assigned_agent_id UUID REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(10) NOT NULL DEFAULT 'MEDIUM',
    subject VARCHAR(255),
    last_message_content TEXT,
    last_message_at TIMESTAMP,
    unread_count INT NOT NULL DEFAULT 0,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_conversations_customer ON conversations(customer_id) WHERE deleted = FALSE;
CREATE INDEX idx_conversations_agent ON conversations(assigned_agent_id) WHERE deleted = FALSE;
CREATE INDEX idx_conversations_status ON conversations(status) WHERE deleted = FALSE;
CREATE INDEX idx_conversations_last_msg ON conversations(last_message_at DESC) WHERE deleted = FALSE;

-- Messages
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type VARCHAR(10) NOT NULL,
    sender_id UUID,
    sender_name VARCHAR(100),
    sender_avatar VARCHAR(500),
    message_type VARCHAR(20) NOT NULL DEFAULT 'TEXT',
    content TEXT,
    file_url VARCHAR(500),
    file_name VARCHAR(255),
    file_size BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    metadata TEXT,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at) WHERE deleted = FALSE;

-- Tickets
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(30) NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES customers(id),
    assigned_agent_id UUID REFERENCES users(id),
    channel_id UUID REFERENCES channels(id),
    conversation_id UUID,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(10) NOT NULL DEFAULT 'MEDIUM',
    category VARCHAR(100),
    sub_category VARCHAR(100),
    sla_due_at TIMESTAMP,
    resolved_at TIMESTAMP,
    closed_at TIMESTAMP,
    reopen_count INT NOT NULL DEFAULT 0,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_tickets_customer ON tickets(customer_id) WHERE deleted = FALSE;
CREATE INDEX idx_tickets_agent ON tickets(assigned_agent_id) WHERE deleted = FALSE;
CREATE INDEX idx_tickets_status ON tickets(status) WHERE deleted = FALSE;
CREATE INDEX idx_tickets_priority ON tickets(priority) WHERE deleted = FALSE;

-- Ticket Comments
CREATE TABLE ticket_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    internal BOOLEAN NOT NULL DEFAULT FALSE,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

CREATE TABLE ticket_comment_attachments (
    ticket_comment_id UUID NOT NULL REFERENCES ticket_comments(id) ON DELETE CASCADE,
    attachment VARCHAR(500)
);

-- Segments
CREATE TABLE segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    criteria TEXT,
    customer_count INT NOT NULL DEFAULT 0,
    dynamic BOOLEAN NOT NULL DEFAULT FALSE,
    created_by_email VARCHAR(150),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Campaigns
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    type VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    subject TEXT,
    content TEXT,
    segment_id UUID REFERENCES segments(id),
    scheduled_at TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    total_recipients INT NOT NULL DEFAULT 0,
    sent_count INT NOT NULL DEFAULT 0,
    delivered_count INT NOT NULL DEFAULT 0,
    read_count INT NOT NULL DEFAULT 0,
    click_count INT NOT NULL DEFAULT 0,
    failed_count INT NOT NULL DEFAULT 0,
    created_by_email VARCHAR(150),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Loyalty Programs
CREATE TABLE loyalty_programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    points_per_amount DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    start_date DATE,
    end_date DATE,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Membership Tiers
CREATE TABLE membership_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loyalty_program_id UUID NOT NULL REFERENCES loyalty_programs(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    min_points INT NOT NULL DEFAULT 0,
    max_points INT NOT NULL DEFAULT 9999999,
    benefits TEXT,
    badge_color VARCHAR(20) DEFAULT '#cd7f32',
    sort_order INT NOT NULL DEFAULT 0,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Customer Loyalty
CREATE TABLE customer_loyalty (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    loyalty_program_id UUID NOT NULL REFERENCES loyalty_programs(id),
    current_tier_id UUID REFERENCES membership_tiers(id),
    current_points INT NOT NULL DEFAULT 0,
    total_earned_points INT NOT NULL DEFAULT 0,
    total_redeemed_points INT NOT NULL DEFAULT 0,
    joined_at TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    UNIQUE(customer_id, loyalty_program_id)
);

-- Point Transactions
CREATE TABLE point_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL,
    type VARCHAR(20) NOT NULL,
    points INT NOT NULL,
    description VARCHAR(255),
    reference_id VARCHAR(100),
    reference_type VARCHAR(50),
    expires_at TIMESTAMP,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_point_tx_customer ON point_transactions(customer_id, created_at DESC) WHERE deleted = FALSE;

-- Vouchers
CREATE TABLE vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    type VARCHAR(20) NOT NULL DEFAULT 'PERCENT',
    discount_value DECIMAL(18,2) NOT NULL,
    min_order_amount DECIMAL(18,2),
    max_discount DECIMAL(18,2),
    usage_limit INT NOT NULL DEFAULT 1,
    used_count INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMP,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    customer_id UUID,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Knowledge Categories
CREATE TABLE knowledge_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    parent_id UUID,
    sort_order INT NOT NULL DEFAULT 0,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Knowledge Articles
CREATE TABLE knowledge_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    content TEXT,
    summary VARCHAR(500),
    category_id UUID REFERENCES knowledge_categories(id),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    view_count INT NOT NULL DEFAULT 0,
    author_id UUID REFERENCES users(id),
    published_at TIMESTAMP,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);
CREATE INDEX idx_articles_status ON knowledge_articles(status) WHERE deleted = FALSE;
CREATE INDEX idx_articles_category ON knowledge_articles(category_id) WHERE deleted = FALSE;

CREATE TABLE knowledge_article_tags (
    knowledge_article_id UUID NOT NULL REFERENCES knowledge_articles(id) ON DELETE CASCADE,
    tag VARCHAR(50)
);

-- Surveys
CREATE TABLE surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(20) NOT NULL DEFAULT 'CSAT',
    conversation_id UUID,
    ticket_id UUID,
    agent_id UUID,
    customer_id UUID,
    rating INT NOT NULL,
    feedback TEXT,
    channel VARCHAR(30),
    session_id VARCHAR(100),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150)
);

-- Seed default admin user (password: Admin@123)
INSERT INTO users (id, full_name, email, password, role, status)
VALUES (
    gen_random_uuid(),
    'System Admin',
    'admin@omnichannel.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi',
    'SUPER_ADMIN',
    'ACTIVE'
);

-- Seed default loyalty program
INSERT INTO loyalty_programs (id, name, description, status, points_per_amount)
VALUES (gen_random_uuid(), 'Standard Loyalty', 'Default loyalty program', 'ACTIVE', 0.001);
