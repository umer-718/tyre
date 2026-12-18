-- MySQL 8.4 schema for the existing PostgreSQL tyre_erp database.
-- This creates the target schema only. It does NOT migrate data.
-- Original PostgreSQL database remains unchanged.
CREATE DATABASE IF NOT EXISTS `tyre_erp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE `tyre_erp`;

CREATE TABLE IF NOT EXISTS `modules` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `module_key` VARCHAR(60) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `modules_module_key_key` (`module_key`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `roles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `description` TEXT NULL,
  `is_system` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `roles_name_key` (`name`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `warehouses` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `address` TEXT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouses_code_key` (`code`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` TEXT NOT NULL,
  `role_id` BIGINT NOT NULL,
  `phone` VARCHAR(30) NULL,
  `employee_code` VARCHAR(50) NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `is_first_admin` BOOLEAN NOT NULL DEFAULT FALSE,
  `last_login_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `requested_role_id` BIGINT NULL,
  `approved_by` BIGINT NULL,
  `approved_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_employee_code_key` (`employee_code`),
  UNIQUE KEY `users_email_lower_unique` ((LOWER(`email`))),
  KEY `idx_users_requested_role` (`requested_role_id`),
  KEY `idx_users_status` (`status`),
  CONSTRAINT `users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_requested_role_id_fkey` FOREIGN KEY (`requested_role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_approved_by_fkey` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  CONSTRAINT `users_status_check` CHECK (`status` IN ('PENDING','ACTIVE','INACTIVE','SUSPENDED','REJECTED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `permissions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `module_id` BIGINT NOT NULL,
  `action` VARCHAR(30) NOT NULL,
  `description` TEXT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permissions_module_id_action_key` (`module_id`, `action`),
  CONSTRAINT `permissions_module_id_fkey` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `role_id` BIGINT NOT NULL,
  `permission_id` BIGINT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `user_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `token_hash` VARCHAR(255) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `revoked_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_sessions_token_hash_key` (`token_hash`),
  KEY `user_sessions_expires_at_idx` (`expires_at`),
  KEY `user_sessions_user_id_idx` (`user_id`),
  CONSTRAINT `user_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `user_warehouse_access` (
  `user_id` BIGINT NOT NULL,
  `warehouse_id` BIGINT NOT NULL,
  `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`user_id`, `warehouse_id`),
  CONSTRAINT `user_warehouse_access_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `user_warehouse_access_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `inventory_products` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `sku` VARCHAR(80) NOT NULL,
  `name` VARCHAR(300) NOT NULL,
  `description` TEXT NULL,
  `regular_price` DECIMAL(14,2) NOT NULL DEFAULT 0,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `brand` VARCHAR(150) NULL,
  `category` VARCHAR(150) NULL,
  `tags` JSON NOT NULL DEFAULT (JSON_ARRAY()),
  `image_url` TEXT NULL,
  `attributes` JSON NOT NULL DEFAULT (JSON_OBJECT()),
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_by` BIGINT NULL,
  `updated_by` BIGINT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_inventory_products_sku_unique` ((LOWER(TRIM(`sku`)))),
  KEY `idx_inventory_products_brand` (`brand`),
  KEY `idx_inventory_products_category` (`category`),
  KEY `idx_inventory_products_name` (`name`),
  CONSTRAINT `inventory_products_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_products_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_products_attributes_check` CHECK (JSON_TYPE(`attributes`) = 'OBJECT'),
  CONSTRAINT `inventory_products_currency_check` CHECK (`currency` REGEXP '^[A-Z]{3}$'),
  CONSTRAINT `inventory_products_name_not_empty` CHECK (CHAR_LENGTH(TRIM(`name`)) > 0),
  CONSTRAINT `inventory_products_regular_price_check` CHECK (`regular_price` >= 0),
  CONSTRAINT `inventory_products_sku_not_empty` CHECK (CHAR_LENGTH(TRIM(`sku`)) > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `warehouse_racks` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `warehouse_id` BIGINT NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouse_racks_id_warehouse_unique` (`id`, `warehouse_id`),
  UNIQUE KEY `warehouse_racks_warehouse_code_unique` (`warehouse_id`, `code`),
  KEY `idx_warehouse_racks_warehouse` (`warehouse_id`),
  CONSTRAINT `warehouse_racks_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `warehouse_bins` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `rack_id` BIGINT NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(100) NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouse_bins_rack_code_unique` (`rack_id`, `code`),
  KEY `idx_warehouse_bins_rack` (`rack_id`),
  CONSTRAINT `warehouse_bins_rack_id_fkey` FOREIGN KEY (`rack_id`) REFERENCES `warehouse_racks` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `inventory_stock` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `product_id` BIGINT NOT NULL,
  `warehouse_id` BIGINT NOT NULL,
  `quantity_on_hand` DECIMAL(14,3) NOT NULL DEFAULT 0,
  `quantity_reserved` DECIMAL(14,3) NOT NULL DEFAULT 0,
  `quantity_available` DECIMAL(14,3) GENERATED ALWAYS AS (`quantity_on_hand` - `quantity_reserved`) STORED,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `inventory_stock_product_warehouse_unique` (`product_id`, `warehouse_id`),
  KEY `idx_inventory_stock_warehouse` (`warehouse_id`),
  CONSTRAINT `inventory_stock_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_quantity_on_hand_check` CHECK (`quantity_on_hand` >= 0),
  CONSTRAINT `inventory_stock_quantity_reserved_check` CHECK (`quantity_reserved` >= 0),
  CONSTRAINT `inventory_stock_reserved_check` CHECK (`quantity_reserved` <= `quantity_on_hand`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `inventory_stock_movements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `product_id` BIGINT NOT NULL,
  `warehouse_id` BIGINT NOT NULL,
  `movement_type` VARCHAR(30) NOT NULL,
  `quantity_change` DECIMAL(14,3) NOT NULL,
  `quantity_before` DECIMAL(14,3) NOT NULL,
  `quantity_after` DECIMAL(14,3) NOT NULL,
  `reference` VARCHAR(150) NULL,
  `transfer_reference` CHAR(36) NULL,
  `notes` TEXT NULL,
  `created_by` BIGINT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_inventory_movements_created_at` (`created_at`),
  KEY `idx_inventory_movements_product` (`product_id`, `created_at`),
  KEY `idx_inventory_movements_warehouse` (`warehouse_id`, `created_at`),
  CONSTRAINT `inventory_stock_movements_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_stock_movements_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_movements_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_movements_movement_type_check` CHECK (`movement_type` IN ('RECEIVE','ISSUE','ADJUSTMENT','TRANSFER_IN','TRANSFER_OUT')),
  CONSTRAINT `inventory_stock_movements_quantity_change_check` CHECK (`quantity_change` <> 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `inventory_product_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `product_id` BIGINT NULL,
  `sku` VARCHAR(80) NULL,
  `action` VARCHAR(30) NOT NULL,
  `before_data` JSON NULL,
  `after_data` JSON NULL,
  `import_batch_id` CHAR(36) NULL,
  `notes` TEXT NULL,
  `created_by` BIGINT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_inventory_product_history_action` (`action`),
  KEY `idx_inventory_product_history_created_at` (`created_at`),
  KEY `idx_inventory_product_history_product` (`product_id`, `created_at`),
  CONSTRAINT `inventory_product_history_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_product_history_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_product_history_action_check` CHECK (`action` IN ('CREATED','UPDATED','IMPORTED','ARCHIVED','RESTORED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(100) NULL,
  `entity_id` VARCHAR(100) NULL,
  `details` JSON NOT NULL DEFAULT (JSON_OBJECT()),
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `audit_logs_action_idx` (`action`),
  KEY `audit_logs_created_at_idx` (`created_at`),
  KEY `audit_logs_user_id_idx` (`user_id`),
  CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;
