-- Create system_issues table for monitoring and diagnostics
CREATE TABLE system_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    severity VARCHAR(50) NOT NULL,
    component VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    occurred_at TIMESTAMP NOT NULL,
    resolved_at TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    affected_resource VARCHAR(200),
    stack_trace VARCHAR(500),
    is_notified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted BOOLEAN DEFAULT FALSE
);

-- Create indexes for common queries
CREATE INDEX idx_system_issues_status ON system_issues(status);
CREATE INDEX idx_system_issues_component ON system_issues(component);
CREATE INDEX idx_system_issues_occurred_at ON system_issues(occurred_at DESC);
CREATE INDEX idx_system_issues_severity ON system_issues(severity);
