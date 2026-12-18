BEGIN;

-- Create racks within each warehouse.
CREATE TABLE IF NOT EXISTS warehouse_racks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    warehouse_id BIGINT NOT NULL
        REFERENCES warehouses(id) ON DELETE RESTRICT,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT warehouse_racks_warehouse_code_unique
        UNIQUE (warehouse_id, code),
    CONSTRAINT warehouse_racks_id_warehouse_unique
        UNIQUE (id, warehouse_id)
);

-- Create bins inside racks.
CREATE TABLE IF NOT EXISTS warehouse_bins (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    rack_id BIGINT NOT NULL
        REFERENCES warehouse_racks(id) ON DELETE RESTRICT,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT warehouse_bins_rack_code_unique
        UNIQUE (rack_id, code)
);

CREATE INDEX IF NOT EXISTS idx_warehouse_racks_warehouse
    ON warehouse_racks(warehouse_id);

CREATE INDEX IF NOT EXISTS idx_warehouse_bins_rack
    ON warehouse_bins(rack_id);

-- Create the three initial warehouses.
INSERT INTO warehouses (name, code, address)
VALUES
    ('Main Warehouse', 'MAIN', NULL),
    ('Branch Warehouse 1', 'BR001', NULL),
    ('Branch Warehouse 2', 'BR002', NULL)
ON CONFLICT (code) DO NOTHING;

COMMIT;