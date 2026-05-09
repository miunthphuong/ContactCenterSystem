-- V22: Conversation routing settings and assignment history

-- Routing settings (singleton row - one per system)
CREATE TABLE routing_settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    routing_type    VARCHAR(30)  NOT NULL DEFAULT 'ROUND_ROBIN',
    enabled         BOOLEAN      NOT NULL DEFAULT true,
    last_assigned_agent_id UUID REFERENCES users(id),
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    deleted         BOOLEAN      NOT NULL DEFAULT false
);

-- Seed one default row
INSERT INTO routing_settings (routing_type, enabled)
VALUES ('ROUND_ROBIN', true);

-- Assignment history: audit trail + data for predictive routing
CREATE TABLE conversation_assignment_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id),
    agent_id        UUID NOT NULL REFERENCES users(id),
    assigned_by_id  UUID REFERENCES users(id),
    assignment_method VARCHAR(20) NOT NULL DEFAULT 'AUTO',  -- AUTO | MANUAL
    assigned_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    unassigned_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted         BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX idx_cah_conversation_id ON conversation_assignment_history(conversation_id);
CREATE INDEX idx_cah_agent_id        ON conversation_assignment_history(agent_id);
CREATE INDEX idx_cah_assigned_at     ON conversation_assignment_history(assigned_at);
