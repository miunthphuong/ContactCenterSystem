-- Create agent_manager_assignments table
CREATE TABLE IF NOT EXISTS agent_manager_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL,
    manager_id UUID NOT NULL,
    assigned_from TIMESTAMP NOT NULL DEFAULT NOW(),
    assigned_to TIMESTAMP,
    reason VARCHAR(500),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    CONSTRAINT fk_agent_manager_assignments_agent FOREIGN KEY (agent_id) REFERENCES users(id),
    CONSTRAINT fk_agent_manager_assignments_manager FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE INDEX idx_agent_manager_assignments_agent ON agent_manager_assignments(agent_id) WHERE deleted = FALSE;
CREATE INDEX idx_agent_manager_assignments_manager ON agent_manager_assignments(manager_id) WHERE deleted = FALSE;
CREATE INDEX idx_agent_manager_assignments_period ON agent_manager_assignments(assigned_from, assigned_to) WHERE deleted = FALSE;

-- Create marketer_manager_assignments table
CREATE TABLE IF NOT EXISTS marketer_manager_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    marketer_id UUID NOT NULL,
    manager_id UUID NOT NULL,
    assigned_from TIMESTAMP NOT NULL DEFAULT NOW(),
    assigned_to TIMESTAMP,
    reason VARCHAR(500),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    CONSTRAINT fk_marketer_manager_assignments_marketer FOREIGN KEY (marketer_id) REFERENCES users(id),
    CONSTRAINT fk_marketer_manager_assignments_manager FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE INDEX idx_marketer_manager_assignments_marketer ON marketer_manager_assignments(marketer_id) WHERE deleted = FALSE;
CREATE INDEX idx_marketer_manager_assignments_manager ON marketer_manager_assignments(manager_id) WHERE deleted = FALSE;
CREATE INDEX idx_marketer_manager_assignments_period ON marketer_manager_assignments(assigned_from, assigned_to) WHERE deleted = FALSE;
