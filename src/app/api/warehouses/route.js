
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

/* =====================================================
   GET: LIST ALL WAREHOUSES

   ALL AUTHENTICATED ROLES CAN VIEW ALL WAREHOUSES.

   Warehouse assignment does not hide warehouses
   from the listing.

   Stock operations still require warehouse access.
===================================================== */

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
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
        SELECT
          id,
          name,
          code,
          address,
          is_active,
          created_at
        FROM warehouses
        ORDER BY id DESC
      `
    );

    return NextResponse.json({
      success: true,
      warehouses: result.rows,
    });

  } catch (error) {
    console.error("Warehouses GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load warehouses.",
      },
      { status: 500 }
    );
  }
}

/* =====================================================
   POST: CREATE WAREHOUSE

   CREATE PERMISSION IS STILL REQUIRED.
===================================================== */

export async function POST(request) {
  try {
    const access = await requirePermission(
      "warehouses",
      "create"
    );

    if (access.response) return access.response;

    const body = await request.json();

    const name = String(
      body.name || ""
    ).trim();

    const code = String(
      body.code || ""
    ).trim().toUpperCase();

    const address = String(
      body.address || ""
    ).trim();

    /* VALIDATION */

    if (!name || name.length > 150) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Warehouse name is required and must be at most 150 characters.",
        },
        { status: 400 }
      );
    }

    if (!/^[A-Z0-9_-]{2,30}$/.test(code)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Code must contain 2–30 letters, numbers, hyphens or underscores.",
        },
        { status: 400 }
      );
    }

    if (address.length > 1000) {
      return NextResponse.json(
        {
          success: false,
          message: "Warehouse address is too long.",
        },
        { status: 400 }
      );
    }

    /* INSERT WAREHOUSE */

    const insertResult = await pool.query(
      `
        INSERT INTO warehouses (
          name,
          code,
          address
        )
        VALUES (?, ?, ?)
      `,
      [
        name,
        code,
        address || null,
      ]
    );

    const warehouseResult = await pool.query(
      `
        SELECT
          id,
          name,
          code,
          address,
          is_active,
          created_at
        FROM warehouses
        WHERE id = ?
        LIMIT 1
      `,
      [insertResult.insertId]
    );

    const warehouse = warehouseResult.rows[0];

    if (!warehouse) {
      throw new Error(
        "WAREHOUSE_FETCH_FAILED"
      );
    }

    /* AUDIT LOG */

    await pool.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (
          ?,
          'WAREHOUSE_CREATED',
          'warehouse',
          ?,
          ?
        )
      `,
      [
        access.user.id,
        warehouse.id,
        JSON.stringify({
          name,
          code,
        }),
      ]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Warehouse created successfully.",
        warehouse,
      },
      { status: 201 }
    );

  } catch (error) {
    if (
      error?.code === "ER_DUP_ENTRY" ||
      error?.pgCode === "23505"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A warehouse with this code already exists.",
        },
        { status: 409 }
      );
    }

    console.error(
      "Warehouses POST error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create warehouse.",
      },
      { status: 500 }
    );
  }
}
