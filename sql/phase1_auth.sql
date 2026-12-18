BEGIN;

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modules (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    module_key VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    module_id BIGINT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    action VARCHAR(30) NOT NULL,
    description TEXT,
    UNIQUE (module_id, action)
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS warehouses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id),
    phone VARCHAR(30),
    employee_code VARCHAR(50) UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_first_admin BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS user_warehouse_access (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, warehouse_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_sessions_user_id_idx
ON user_sessions(user_id);

CREATE INDEX IF NOT EXISTS user_sessions_expires_at_idx
ON user_sessions(expires_at);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100),
    entity_id VARCHAR(100),
    details JSONB NOT NULL DEFAULT '{}'::JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_logs_user_id_idx
ON audit_logs(user_id);

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
ON audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS audit_logs_action_idx
ON audit_logs(action);

-- Default system roles
INSERT INTO roles (name, description, is_system)
VALUES
    ('ADMIN', 'Full system administrator access', TRUE),
    ('MANAGER', 'Manager with assigned operational permissions', TRUE),
    ('EMPLOYEE', 'Employee with restricted access', TRUE)
ON CONFLICT (name) DO NOTHING;

-- ERP modules
INSERT INTO modules (module_key, name, description)
VALUES
    ('dashboard', 'Dashboard', 'ERP overview and KPIs'),
    ('inventory', 'Inventory', 'Products and stock management'),
    ('warehouses', 'Warehouses', 'Warehouse and rack management'),
    ('barcode', 'Barcode', 'QR and barcode operations'),
    ('fitment', 'Vehicle Fitment', 'Tyre and vehicle compatibility'),
    ('purchasing', 'Purchasing', 'Suppliers and purchase orders'),
    ('sales', 'Sales', 'Sales and distributor management'),
    ('woocommerce', 'WooCommerce', 'Online store integration'),
    ('accounts', 'Accounts', 'Financial management'),
    ('hr', 'Human Resources', 'Employees and payroll'),
    ('reports', 'Reports', 'Business reports'),
    ('users', 'User Management', 'Users, roles and permissions'),
    ('settings', 'Settings', 'System configuration')
ON CONFLICT (module_key) DO NOTHING;

-- Available actions for each module
INSERT INTO permissions (module_id, action, description)
SELECT
    m.id,
    a.action,
    a.description
FROM modules m
CROSS JOIN (
    VALUES
        ('view', 'View module data'),
        ('create', 'Create records'),
        ('update', 'Update records'),
        ('delete', 'Delete records'),
        ('approve', 'Approve transactions'),
        ('export', 'Export data'),
        ('manage', 'Manage module settings')
) AS a(action, description)
ON CONFLICT (module_id, action) DO NOTHING;

-- Admin receives every seeded permission
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'ADMIN'
ON CONFLICT DO NOTHING;

COMMIT;
