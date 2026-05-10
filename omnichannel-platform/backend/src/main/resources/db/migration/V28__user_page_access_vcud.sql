-- Replace canAccess boolean with full VCUD on user_page_access
ALTER TABLE user_page_access DROP COLUMN IF EXISTS can_access;
ALTER TABLE user_page_access ADD COLUMN can_view   BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE user_page_access ADD COLUMN can_create BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE user_page_access ADD COLUMN can_update BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE user_page_access ADD COLUMN can_delete BOOLEAN NOT NULL DEFAULT FALSE;
