CREATE TABLE IF NOT EXISTS vehicle_manufacturers (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    country VARCHAR(100) NULL,
    description TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_vehicle_manufacturer_name (name),
    KEY idx_vehicle_manufacturer_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vehicle_models (
    id BIGINT NOT NULL AUTO_INCREMENT,
    manufacturer_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_vehicle_model_name (manufacturer_id, name),
    KEY idx_vehicle_model_active (is_active),
    CONSTRAINT fk_vehicle_model_manufacturer
        FOREIGN KEY (manufacturer_id)
        REFERENCES vehicle_manufacturers(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vehicle_variants (
    id BIGINT NOT NULL AUTO_INCREMENT,
    model_id BIGINT NOT NULL,
    variant_name VARCHAR(150) NOT NULL,
    year_start SMALLINT UNSIGNED NOT NULL,
    year_end SMALLINT UNSIGNED NULL,
    engine VARCHAR(100) NULL,
    body_type VARCHAR(80) NULL,
    description TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_vehicle_variant (
        model_id, variant_name, year_start
    ),
    KEY idx_vehicle_variant_years (year_start, year_end),
    KEY idx_vehicle_variant_active (is_active),
    CONSTRAINT fk_vehicle_variant_model
        FOREIGN KEY (model_id)
        REFERENCES vehicle_models(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vehicle_fitments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    variant_id BIGINT NOT NULL,
    tyre_size VARCHAR(30) NOT NULL,
    width SMALLINT UNSIGNED NOT NULL,
    aspect_ratio SMALLINT UNSIGNED NOT NULL,
    rim_diameter DECIMAL(4,1) NOT NULL,
    fitment_type ENUM('OE', 'ALTERNATIVE') NOT NULL DEFAULT 'OE',
    is_approved TINYINT(1) NOT NULL DEFAULT 0,
    product_id BIGINT NULL,
    notes TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_vehicle_fitment (
        variant_id, tyre_size, fitment_type
    ),
    KEY idx_vehicle_fitment_size (
        tyre_size, is_active, is_approved
    ),
    KEY idx_vehicle_fitment_variant (variant_id),
    KEY idx_vehicle_fitment_product (product_id),
    CONSTRAINT fk_vehicle_fitment_variant
        FOREIGN KEY (variant_id)
        REFERENCES vehicle_variants(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_vehicle_fitment_product
        FOREIGN KEY (product_id)
        REFERENCES inventory_products(id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
