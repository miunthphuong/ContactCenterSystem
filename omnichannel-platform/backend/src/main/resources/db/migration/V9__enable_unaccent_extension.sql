-- Enable unaccent extension for diacritics-insensitive search
-- This allows searching Vietnamese text without worrying about accent marks
-- Example: searching "Hoan" will match "Hoàng"

CREATE EXTENSION IF NOT EXISTS unaccent;
