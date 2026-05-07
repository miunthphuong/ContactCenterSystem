-- Add metadata columns to bot_data_sources for tracking and management
ALTER TABLE bot_data_sources ADD COLUMN uploaded_by VARCHAR(255);
ALTER TABLE bot_data_sources ADD COLUMN uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE bot_data_sources ADD COLUMN is_active BOOLEAN DEFAULT TRUE;

-- Create index for active/inactive filtering
CREATE INDEX idx_datasource_is_active ON bot_data_sources(is_active);
