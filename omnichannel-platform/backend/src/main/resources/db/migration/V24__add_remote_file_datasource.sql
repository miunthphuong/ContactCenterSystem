-- Add REMOTE_FILE data source support (SFTP / FTP / FTPS)
ALTER TABLE bot_data_sources
    ADD COLUMN IF NOT EXISTS remote_protocol             VARCHAR(10),
    ADD COLUMN IF NOT EXISTS remote_host                 VARCHAR(255),
    ADD COLUMN IF NOT EXISTS remote_port                 INTEGER,
    ADD COLUMN IF NOT EXISTS remote_user                 VARCHAR(255),
    ADD COLUMN IF NOT EXISTS remote_password             TEXT,
    ADD COLUMN IF NOT EXISTS remote_path                 TEXT,
    ADD COLUMN IF NOT EXISTS remote_connection_status    VARCHAR(20) DEFAULT 'UNKNOWN',
    ADD COLUMN IF NOT EXISTS remote_connection_tested_at TIMESTAMP;

-- Update type comment
COMMENT ON COLUMN bot_data_sources.type IS 'URL | TEXT | FILE | API_JSON | REMOTE_FILE';
