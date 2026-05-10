-- Drop the duplicate nullable `program_id` column from membership_tiers.
-- The authoritative FK column is `loyalty_program_id` (NOT NULL, from V1).
-- The `program_id` column was incorrectly created by Hibernate due to a
-- mismatched @JoinColumn(name = "program_id") annotation (now fixed to
-- "loyalty_program_id"). This column is safe to drop as it has no data.

ALTER TABLE membership_tiers DROP COLUMN IF EXISTS program_id;
