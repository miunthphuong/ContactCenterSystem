-- V30: Remove the duplicate 'program_id' column from customer_loyalty.
-- This column was erroneously added by Hibernate ddl-auto=update when the entity
-- temporarily used @JoinColumn(name = "program_id"). The correct column is
-- 'loyalty_program_id' which was created by the original migration.

ALTER TABLE customer_loyalty DROP COLUMN IF EXISTS program_id;
