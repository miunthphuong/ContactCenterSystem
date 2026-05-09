ALTER TABLE bot_data_sources
    ADD COLUMN IF NOT EXISTS remote_key_content TEXT;
