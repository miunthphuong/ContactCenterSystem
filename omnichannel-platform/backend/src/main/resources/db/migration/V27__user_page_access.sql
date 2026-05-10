-- User-level page access overrides
-- When a user has entries here, their page access is determined by these rows (not role permissions).
-- If no entries exist for a user, role-based permissions apply as usual.
CREATE TABLE user_page_access (
    id          UUID                        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID                        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    feature_key VARCHAR(50)                 NOT NULL,
    can_access  BOOLEAN                     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    created_by  VARCHAR(255),
    updated_by  VARCHAR(255),
    deleted     BOOLEAN                     NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_user_page_access UNIQUE (user_id, feature_key)
);

CREATE INDEX idx_user_page_access_user_id ON user_page_access(user_id);
