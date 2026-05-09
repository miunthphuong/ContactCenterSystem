ALTER TABLE bot_data_sources
    ADD COLUMN IF NOT EXISTS storage_key TEXT;
