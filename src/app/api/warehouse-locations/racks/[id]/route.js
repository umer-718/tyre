import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { authorizeWarehouseLocation } from "@/lib/warehouse-location-access";

export async function PATCH(request, { params }) {
  let client;

  try {
    const { id } = await params;

    if (!/^\d+$/.test(String(id))) {
      return NextResponse.json(
        { success: false, message: "Invalid rack ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    client = await pool.connect();
    await client.query("BEGIN");

    const existingResult = await client.query(
      "SELECT * FROM warehouse_racks WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (!existingResult.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Rack not found." },
        { status: 404 }
      );
    }

    const existing = existingResult.rows[0];
    const access = await authorizeWarehouseLocation(existing.warehouse_id, "update");

    if (access.response) {
      await client.query("ROLLBACK");
      return access.response;
    }

    const code = body.code !== undefined
      ? String(body.code).trim().toUpperCase()
      : existing.code;

    const name = body.name !== undefined
      ? String(body.name).trim()
      : existing.name;

    const isActive = body.is_active !== undefined
      ? body.is_active
      : Boolean(existing.is_active);

    if (
      !/^[A-Z0-9_-]{1,30}$/.test(code) ||
      !name ||
      name.length > 100 ||
      typeof isActive !== "boolean"
    ) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Enter a valid rack code, name and status." },
        { status: 400 }
      );
    }

    await client.query(
      `UPDATE warehouse_racks
       SET code = $1, name = $2, is_active = $3
       WHERE id = $4`,
      [code, name, isActive, id]
    );

    const result = await client.query(
      "SELECT * FROM warehouse_racks WHERE id = $1",
      [id]
    );

    const rack = result.rows[0];

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_RACK_UPDATED', 'warehouse_rack', $2, $3)`,
      [
        access.user.id,
        rack.id,
        JSON.stringify({ before: existing, after: rack }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Rack updated successfully.",
      rack,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});

    if (error.pgCode === "23505") {
      return NextResponse.json(
        { success: false, message: "This rack code already exists in the warehouse." },
        { status: 409 }
      );
    }

    console.error("Warehouse rack PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update rack." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
