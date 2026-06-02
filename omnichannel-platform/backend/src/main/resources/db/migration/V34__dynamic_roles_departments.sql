-- V34__dynamic_roles_departments.sql
-- 1. Create departments table
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 2. Create roles table
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(name, department_id)
);

-- 3. Alter users table: add role_id, department_id, drop role/department columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES roles(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES departments(id) ON DELETE SET NULL;

-- Data migration: create default departments/roles for existing users
INSERT INTO departments (id, name, description)
SELECT gen_random_uuid(), department, department FROM users WHERE department IS NOT NULL AND department <> ''
ON CONFLICT (name) DO NOTHING;

INSERT INTO roles (id, name, description, department_id)
SELECT gen_random_uuid(), role, role, d.id
FROM users u
JOIN departments d ON u.department = d.name
WHERE u.role IS NOT NULL AND u.role <> ''
ON CONFLICT (name, department_id) DO NOTHING;

-- Update users to set role_id, department_id
UPDATE users u
SET department_id = d.id
FROM departments d
WHERE u.department = d.name;

UPDATE users u
SET role_id = r.id
FROM roles r, departments d
WHERE u.role = r.name AND u.department = d.name AND r.department_id = d.id;

-- Optionally: drop old columns after migration
-- ALTER TABLE users DROP COLUMN role;
-- ALTER TABLE users DROP COLUMN department;

-- 4. (Optional) Add created_by, updated_by if needed
-- ALTER TABLE roles ADD COLUMN created_by VARCHAR(150);
-- ALTER TABLE roles ADD COLUMN updated_by VARCHAR(150);
-- ALTER TABLE departments ADD COLUMN created_by VARCHAR(150);
-- ALTER TABLE departments ADD COLUMN updated_by VARCHAR(150);
