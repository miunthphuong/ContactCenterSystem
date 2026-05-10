-- Add flag and comment columns to data_backup_records
-- flag: short label for categorizing backups (e.g. STABLE, DEMO, TESTING)
-- comment: free-text annotation added/edited after backup creation
-- Also allow status to reflect multiple reverts (ACTIVE / REVERTED, not locked)

ALTER TABLE data_backup_records
    ADD COLUMN IF NOT EXISTS flag    VARCHAR(50)  NULL,
    ADD COLUMN IF NOT EXISTS comment TEXT         NULL;
