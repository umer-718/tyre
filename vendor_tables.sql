CREATE TABLE IF NOT EXISTS inventory_vendors (
    id BIGINT NOT NULL AUTO_INCREMENT,
    vendor_code VARCHAR(50) NULL,
    company_name VARCHAR(180) NOT NULL,
    contact_person VARCHAR(150) NULL,
    phone VARCHAR(50) NULL,
    email VARCHAR(180) NULL,
    website VARCHAR(255) NULL,
    tax_number VARCHAR(100) NULL,
    address TEXT NULL,
    city VARCHAR(100) NULL,
    country VARCHAR(100) NULL,
    notes TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_inventory_vendor_code (vendor_code),
    KEY idx_inventory_vendor_name (company_name),
    KEY idx_inventory_vendor_status (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inventory_product_vendors (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    vendor_id BIGINT NOT NULL,
    purchase_price DECIMAL(14,2) NOT NULL DEFAULT  0,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    minimum_order_quantity DECIMAL(14,3) NOT NULL DEFAULT 1.000,
    lead_time_days INT NULL,
    vendor_product_code VARCHAR(100) NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_product_vendor (product_id, vendor_id),
    KEY idx_product_vendor_product (product_id),
    KEY idx_product_vendor_vendor (vendor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
