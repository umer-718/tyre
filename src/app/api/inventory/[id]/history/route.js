
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

function validId(value) {
  return (
    /^\d+$/.test(String(value ?? "")) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

function parseJson(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export async function GET(request, context) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const { id } = await context.params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const productId = Number(id);

    // Get product information.
    const productResult = await pool.query(
      `SELECT id, sku, name
       FROM inventory_products
       WHERE id = ?
       LIMIT 1`,
      [productId]
    );

    if (!productResult.rows.length) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }


    // Role-based history visibility.
const currentRole = String(access.user?.role ?? "")
  .trim()
  .toUpperCase();

let roleCondition = "";

if (currentRole === "ADMIN") {
  // ADMIN sees all roles.
  roleCondition = "";
} else if (currentRole === "MANAGER") {
  // MANAGER sees everyone except ADMIN.
  roleCondition = `
    AND (
      r.name IS NULL
      OR UPPER(TRIM(r.name)) <> 'ADMIN'
    )
  `;
} else {
  // All other current and future roles see each other,
  // but cannot see ADMIN or MANAGER.
  roleCondition = `
    AND (
      r.name IS NULL
      OR UPPER(TRIM(r.name)) NOT IN ('ADMIN', 'MANAGER')
    )
  `;
}
    // ADMIN has no role restriction and can see all history.

    // Preserve warehouse-level stock history restrictions.
    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    let stockCondition = "";
    const stockValues = [productId];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        stockCondition = "AND 1 = 0";
      } else {
        stockCondition = `
          AND m.warehouse_id IN (${warehouseIds.map(() => "?").join(",")})
        `;

        stockValues.push(...warehouseIds);
      }
    }

    // Fetch all three history sources.
    const [
      productHistoryResult,
      movementResult,
      auditResult,
    ] = await Promise.all([
      // Product changes.
      pool.query(
        `SELECT
           h.id,
           h.product_id,
           h.sku,
           h.action,
           h.before_data,
           h.after_data,
           h.notes,
           h.created_by,
           h.created_at,
           u.full_name AS user_name
         FROM inventory_product_history h
         LEFT JOIN users u ON u.id = h.created_by
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE h.product_id = ?
           ${roleCondition}
         ORDER BY h.created_at DESC, h.id DESC
         LIMIT 200`,
        [productId]
      ),

      // Stock movements.
      pool.query(
        `SELECT
           m.id,
           m.product_id,
           m.warehouse_id,
           w.name AS warehouse_name,
           m.movement_type,
           m.quantity_change,
           m.quantity_before,
           m.quantity_after,
           m.reference,
           m.transfer_reference,
           m.notes,
           m.created_by,
           m.created_at,
           u.full_name AS user_name
         FROM inventory_stock_movements m
         LEFT JOIN warehouses w ON w.id = m.warehouse_id
         LEFT JOIN users u ON u.id = m.created_by
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE m.product_id = ?
           ${stockCondition}
           ${roleCondition}
         ORDER BY m.created_at DESC, m.id DESC
         LIMIT 200`,
        stockValues
      ),

      // Audit history.
      pool.query(
        `SELECT
           a.id,
           a.user_id,
           a.action,
           a.entity_type,
           a.entity_id,
           a.details,
           a.created_at,
           u.full_name AS user_name
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE a.entity_type = 'inventory_product'
           AND a.entity_id = ?
           ${roleCondition}
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT 200`,
        [String(productId)]
      ),
    ]);

    // Format product history.
    const productHistory = productHistoryResult.rows.map((row) => ({
      id: `product-${row.id}`,
      source: "product",
      action: row.action,
      description: row.notes || row.action,
      sku: row.sku,
      user_name: row.user_name || "System",
      created_at: row.created_at,
      before_data: parseJson(row.before_data),
      after_data: parseJson(row.after_data),
    }));

    // Format stock history.
    const stockHistory = movementResult.rows.map((row) => ({
      id: `stock-${row.id}`,
      source: "stock",
      action: row.movement_type,
      description: row.notes || row.movement_type,
      user_name: row.user_name || "System",
      created_at: row.created_at,
      warehouse_name: row.warehouse_name,
      quantity_change: row.quantity_change,
      quantity_before: row.quantity_before,
      quantity_after: row.quantity_after,
      reference: row.reference,
      transfer_reference: row.transfer_reference,
    }));

    // Format audit history.
    const auditHistory = auditResult.rows.map((row) => ({
      id: `audit-${row.id}`,
      source: "audit",
      action: row.action,
      description: row.action.replaceAll("_", " "),
      user_name: row.user_name || "System",
      created_at: row.created_at,
      details: parseJson(row.details, {}),
    }));

    // Combine and sort all history.
    const history = [
      ...productHistory,
      ...stockHistory,
      ...auditHistory,
    ].sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    );

    return NextResponse.json({
      success: true,
      product: productResult.rows[0],
      history,
      total: history.length,
    });
  } catch (error) {
    console.error("Inventory product history GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load product history.",
      },
      { status: 500 }
    );
  }
}
