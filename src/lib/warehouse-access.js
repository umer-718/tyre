
import pool from "@/lib/db";
import { NextResponse } from "next/server";

/* =====================================================
   ALL AUTHENTICATED USERS HAVE ACCESS TO ALL
   ACTIVE WAREHOUSES.
===================================================== */

export async function getAccessibleWarehouseIds(user) {
  if (!user?.id) {
    return [];
  }

  return null;
}

/* =====================================================
   WAREHOUSE ACCESS VALIDATION
===================================================== */

export async function requireWarehouseAccess(user, warehouseId) {
  const idText = String(warehouseId ?? "").trim();

  if (!/^\d+$/.test(idText)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid warehouse ID.",
      },
      { status: 400 }
    );
  }

  const id = Number(idText);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid warehouse ID.",
      },
      { status: 400 }
    );
  }

  if (!user?.id) {
    return NextResponse.json(
      {
        success: false,
        message: "Authentication required.",
      },
      { status: 401 }
    );
  }

  const result = await pool.query(
    `
      SELECT id
      FROM warehouses
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
    `,
    [id]
  );

  if (!result.rows.length) {
    return NextResponse.json(
      {
        success: false,
        message: "Warehouse not found or inactive.",
      },
      { status: 404 }
    );
  }

  return null;
}
