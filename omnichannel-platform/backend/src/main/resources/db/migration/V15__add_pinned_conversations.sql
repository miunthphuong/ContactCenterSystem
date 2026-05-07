-- Add is_pinned column to conversations table
ALTER TABLE conversations ADD COLUMN is_pinned BOOLEAN NOT NULL DEFAULT FALSE;

-- Create index for faster filtering of pinned conversations
CREATE INDEX idx_conv_is_pinned ON conversations(is_pinned, created_at DESC);
