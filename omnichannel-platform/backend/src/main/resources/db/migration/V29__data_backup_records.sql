CREATE TABLE data_backup_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_at TIMESTAMP NOT NULL DEFAULT now(),
    deleted     BOOLEAN   NOT NULL DEFAULT false,
    created_by_email VARCHAR(200),
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    deleted_at TIMESTAMP,
    reverted_at TIMESTAMP,
    domains_data JSONB NOT NULL DEFAULT '[]'::jsonb
);
