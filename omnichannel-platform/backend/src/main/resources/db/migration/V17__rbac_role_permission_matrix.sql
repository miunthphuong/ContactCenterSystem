-- Normalize legacy user roles into the new 5-role model.
UPDATE users
SET role = CASE role
    WHEN 'SUPER_ADMIN' THEN 'SYSTEM_ADMIN'
    WHEN 'ADMIN' THEN 'SYSTEM_ADMIN'
    WHEN 'SUPERVISOR' THEN 'AGENT_MANAGER'
    WHEN 'MANAGER' THEN 'MARKETING_MANAGER'
    WHEN 'READONLY' THEN 'MARKETER'
    ELSE role
END
WHERE role IN ('SUPER_ADMIN', 'ADMIN', 'SUPERVISOR', 'MANAGER', 'READONLY');

CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(30) NOT NULL,
    feature_key VARCHAR(50) NOT NULL,
    can_view BOOLEAN NOT NULL DEFAULT FALSE,
    can_create BOOLEAN NOT NULL DEFAULT FALSE,
    can_update BOOLEAN NOT NULL DEFAULT FALSE,
    can_delete BOOLEAN NOT NULL DEFAULT FALSE,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    CONSTRAINT uk_role_permissions_role_feature UNIQUE(role, feature_key)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role
    ON role_permissions(role)
    WHERE deleted = FALSE;

INSERT INTO role_permissions (role, feature_key, can_view, can_create, can_update, can_delete, created_by, updated_by)
VALUES
    -- SYSTEM_ADMIN: full control
    ('SYSTEM_ADMIN','DASHBOARD',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','CUSTOMERS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','CONVERSATIONS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','TICKETS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','CAMPAIGNS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','LOYALTY',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','KNOWLEDGE',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','CHATBOT_DATA',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','REPORTS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','AI_ANALYSES',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','SETTINGS',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','SYSTEM_HEALTH',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','ROLE_MANAGEMENT',true,true,true,true,'system','system'),
    ('SYSTEM_ADMIN','USER_MANAGEMENT',true,true,true,true,'system','system'),

    -- AGENT_MANAGER
    ('AGENT_MANAGER','DASHBOARD',true,false,false,false,'system','system'),
    ('AGENT_MANAGER','CUSTOMERS',true,false,true,false,'system','system'),
    ('AGENT_MANAGER','CONVERSATIONS',true,true,true,false,'system','system'),
    ('AGENT_MANAGER','TICKETS',true,true,true,false,'system','system'),
    ('AGENT_MANAGER','CAMPAIGNS',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','LOYALTY',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','KNOWLEDGE',true,true,true,false,'system','system'),
    ('AGENT_MANAGER','CHATBOT_DATA',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','REPORTS',true,false,false,false,'system','system'),
    ('AGENT_MANAGER','AI_ANALYSES',true,false,false,false,'system','system'),
    ('AGENT_MANAGER','SETTINGS',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','SYSTEM_HEALTH',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','ROLE_MANAGEMENT',false,false,false,false,'system','system'),
    ('AGENT_MANAGER','USER_MANAGEMENT',true,false,true,false,'system','system'),

    -- AGENT
    ('AGENT','DASHBOARD',true,false,false,false,'system','system'),
    ('AGENT','CUSTOMERS',true,false,true,false,'system','system'),
    ('AGENT','CONVERSATIONS',true,true,true,false,'system','system'),
    ('AGENT','TICKETS',true,true,true,false,'system','system'),
    ('AGENT','CAMPAIGNS',false,false,false,false,'system','system'),
    ('AGENT','LOYALTY',false,false,false,false,'system','system'),
    ('AGENT','KNOWLEDGE',true,false,false,false,'system','system'),
    ('AGENT','CHATBOT_DATA',false,false,false,false,'system','system'),
    ('AGENT','REPORTS',false,false,false,false,'system','system'),
    ('AGENT','AI_ANALYSES',false,false,false,false,'system','system'),
    ('AGENT','SETTINGS',false,false,false,false,'system','system'),
    ('AGENT','SYSTEM_HEALTH',false,false,false,false,'system','system'),
    ('AGENT','ROLE_MANAGEMENT',false,false,false,false,'system','system'),
    ('AGENT','USER_MANAGEMENT',false,false,false,false,'system','system'),

    -- MARKETING_MANAGER
    ('MARKETING_MANAGER','DASHBOARD',true,false,false,false,'system','system'),
    ('MARKETING_MANAGER','CUSTOMERS',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','CONVERSATIONS',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','TICKETS',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','CAMPAIGNS',true,true,true,true,'system','system'),
    ('MARKETING_MANAGER','LOYALTY',true,false,true,false,'system','system'),
    ('MARKETING_MANAGER','KNOWLEDGE',true,true,true,false,'system','system'),
    ('MARKETING_MANAGER','CHATBOT_DATA',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','REPORTS',true,false,false,false,'system','system'),
    ('MARKETING_MANAGER','AI_ANALYSES',true,false,false,false,'system','system'),
    ('MARKETING_MANAGER','SETTINGS',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','SYSTEM_HEALTH',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','ROLE_MANAGEMENT',false,false,false,false,'system','system'),
    ('MARKETING_MANAGER','USER_MANAGEMENT',false,false,false,false,'system','system'),

    -- MARKETER
    ('MARKETER','DASHBOARD',true,false,false,false,'system','system'),
    ('MARKETER','CUSTOMERS',false,false,false,false,'system','system'),
    ('MARKETER','CONVERSATIONS',false,false,false,false,'system','system'),
    ('MARKETER','TICKETS',false,false,false,false,'system','system'),
    ('MARKETER','CAMPAIGNS',true,true,true,false,'system','system'),
    ('MARKETER','LOYALTY',false,false,false,false,'system','system'),
    ('MARKETER','KNOWLEDGE',true,false,false,false,'system','system'),
    ('MARKETER','CHATBOT_DATA',false,false,false,false,'system','system'),
    ('MARKETER','REPORTS',true,false,false,false,'system','system'),
    ('MARKETER','AI_ANALYSES',false,false,false,false,'system','system'),
    ('MARKETER','SETTINGS',false,false,false,false,'system','system'),
    ('MARKETER','SYSTEM_HEALTH',false,false,false,false,'system','system'),
    ('MARKETER','ROLE_MANAGEMENT',false,false,false,false,'system','system'),
    ('MARKETER','USER_MANAGEMENT',false,false,false,false,'system','system')
ON CONFLICT (role, feature_key)
DO UPDATE SET
    can_view = EXCLUDED.can_view,
    can_create = EXCLUDED.can_create,
    can_update = EXCLUDED.can_update,
    can_delete = EXCLUDED.can_delete,
    deleted = FALSE,
    updated_at = NOW(),
    updated_by = 'system';
