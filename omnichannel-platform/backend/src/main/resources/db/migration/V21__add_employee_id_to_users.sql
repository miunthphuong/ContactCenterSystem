-- Add employee_id column to users table (IF NOT EXISTS in case it was added manually)
ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_employee_id ON users(employee_id) WHERE employee_id IS NOT NULL AND deleted = FALSE;
