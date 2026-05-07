-- Store original HTML content for TEXT sources (for rich-editor re-editing)
ALTER TABLE bot_data_sources ADD COLUMN original_content TEXT;
