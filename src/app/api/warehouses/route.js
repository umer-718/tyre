import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

export async function GET() {
  try {
    const access = await requirePermission("warehouses", "view");
    if (access.response) return access.response;

    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    let result;

    if (warehouseIds === null) {
      result = await pool.query(
        `SELECT id, name, code, address, is_active, created_at
         FROM warehouses
         ORDER BY id DESC`
      );
    } else {
      result = await pool.query(
        `SELECT w.id, w.name, w.code, w.address, w.is_active, w.created_at
         FROM warehouses w
         JOIN user_warehouse_access uwa ON uwa.warehouse_id = w.id
         WHERE uwa.user_id = $1 AND w.is_active = TRUE
         ORDER BY w.name`,
        [access.user.id]
      );
    }

    return NextResponse.json({
      success: true,
      warehouses: result.rows,
    });
  } catch (error) {
    console.error("Warehouses GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load warehouses." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("warehouses", "create");
    if (access.response) return access.response;

    const body = await request.json();
    const name = String(body.name || "").trim();
    const code = String(body.code || "").trim().toUpperCase();
    const address = String(body.address || "").trim();

    if (!name || name.length > 150) {
      return NextResponse.json(
        { success: false, message: "Warehouse name is required and must be at most 150 characters." },
        { status: 400 }
      );
    }

    if (!/^[A-Z0-9_-]{2,30}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: "Code must contain 2–30 letters, numbers, hyphens or underscores." },
        { status: 400 }
      );
    }

    const insertResult = await pool.query(
      `INSERT INTO warehouses (name, code, address)
       VALUES ($1, $2, $3)`,
      [name, code, address || null]
    );

    const warehouseResult = await pool.query(
      `SELECT id, name, code, address, is_active, created_at
       FROM warehouses
       WHERE id = $1`,
      [insertResult.insertId]
    );

    const warehouse = warehouseResult.rows[0];

    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_CREATED', 'warehouse', $2, $3)`,
      [access.user.id, warehouse.id, JSON.stringify({ name, code })]
    );

    return NextResponse.json(
      { success: true, message: "Warehouse created successfully.", warehouse },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "A warehouse with this code already exists." },
        { status: 409 }
      );
    }

    console.error("Warehouses POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create warehouse." },
      { status: 500 }
    );
  }
}
