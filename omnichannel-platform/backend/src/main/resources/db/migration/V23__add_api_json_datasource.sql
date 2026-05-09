-- Add API_JSON data source support columns to bot_data_sources
ALTER TABLE bot_data_sources
    ADD COLUMN IF NOT EXISTS api_url        TEXT,
    ADD COLUMN IF NOT EXISTS api_method     VARCHAR(10),
    ADD COLUMN IF NOT EXISTS api_headers    TEXT,
    ADD COLUMN IF NOT EXISTS api_body       TEXT,
    ADD COLUMN IF NOT EXISTS api_json_path  VARCHAR(500);

-- Update type comment to include new type
COMMENT ON COLUMN bot_data_sources.type IS 'URL | TEXT | FILE | API_JSON';
