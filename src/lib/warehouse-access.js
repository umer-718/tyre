import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function getAccessibleWarehouseIds(user) {
  if (user.role === "ADMIN") return null;

  const result = await pool.query(
    `
      SELECT uwa.warehouse_id
      FROM user_warehouse_access uwa
      JOIN warehouses w ON w.id = uwa.warehouse_id
      WHERE uwa.user_id = $1
        AND w.is_active = TRUE
      ORDER BY uwa.warehouse_id
    `,
    [user.id]
  );

  return result.rows.map((row) => String(row.warehouse_id));
}

export async function requireWarehouseAccess(user, warehouseId) {
  if (!/^\d+$/.test(String(warehouseId))) {
    return NextResponse.json(
      { success: false, message: "Invalid warehouse ID." },
      { status: 400 }
    );
  }

  if (user.role === "ADMIN") return null;

  const result = await pool.query(
    `
      SELECT 1
      FROM user_warehouse_access uwa
      JOIN warehouses w ON w.id = uwa.warehouse_id
      WHERE uwa.user_id = $1
        AND uwa.warehouse_id = $2
        AND w.is_active = TRUE
      LIMIT 1
    `,
    [user.id, warehouseId]
  );

  if (result.rowCount === 0) {
    return NextResponse.json(
      { success: false, message: "You do not have access to this warehouse." },
      { status: 403 }
    );
  }

  return null;
}
