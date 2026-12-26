const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

async function main() {
  const { default: pool } = await import("./src/lib/db.js");

  const tables = [
    "inventory_vendors",
    "inventory_products",
    "inventory_purchases",
    "inventory_purchase_items",
    "inventory_purchase_payments",
    "warehouses",
    "warehouse_racks",
    "warehouse_bins"
  ];

  try {
    for (const table of tables) {
      console.log("\n========== " + table + " ==========");

      const result = await pool.query(
        `SELECT
           COLUMN_NAME,
           COLUMN_TYPE,
           IS_NULLABLE,
           COLUMN_DEFAULT
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
         ORDER BY ORDINAL_POSITION`,
        [table]
      );

      console.table(result.rows);
    }
  } catch (error) {
    console.error("Schema inspection failed:", error.message);
  } finally {
    await pool.end();
  }
}

main();
