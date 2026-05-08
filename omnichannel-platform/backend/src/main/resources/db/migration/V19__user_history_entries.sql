CREATE TABLE IF NOT EXISTS user_history_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    change_type VARCHAR(20) NOT NULL,
    previous_value VARCHAR(100),
    new_value VARCHAR(100) NOT NULL,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    CONSTRAINT fk_user_history_entries_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_user_history_entries_user ON user_history_entries(user_id) WHERE deleted = FALSE;
CREATE INDEX idx_user_history_entries_type ON user_history_entries(change_type) WHERE deleted = FALSE;
CREATE INDEX idx_user_history_entries_created ON user_history_entries(created_at) WHERE deleted = FALSE;

INSERT INTO user_history_entries (
    id,
    user_id,
    change_type,
    previous_value,
    new_value,
    deleted,
    created_at,
    updated_at,
    created_by,
    updated_by
)
SELECT
    gen_random_uuid(),
    u.id,
    'ROLE',
    NULL,
    u.role,
    FALSE,
    u.created_at,
    u.created_at,
    COALESCE(u.created_by, 'system'),
    COALESCE(u.updated_by, 'system')
FROM users u
WHERE u.deleted = FALSE;

INSERT INTO user_history_entries (
    id,
    user_id,
    change_type,
    previous_value,
    new_value,
    deleted,
    created_at,
    updated_at,
    created_by,
    updated_by
)
SELECT
    gen_random_uuid(),
    u.id,
    'STATUS',
    NULL,
    u.status,
    FALSE,
    u.created_at,
    u.created_at,
    COALESCE(u.created_by, 'system'),
    COALESCE(u.updated_by, 'system')
FROM users u
WHERE u.deleted = FALSE;