
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET() {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const result = await pool.query(
      `SELECT
         id,
         sku,
         name,
         regular_price,
         currency
       FROM inventory_products
       WHERE is_active = TRUE
       ORDER BY name ASC, id DESC`
    );

    return NextResponse.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Sales dashboard GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Sales dashboard products.",
      },
      { status: 500 }
    );
  }
}
