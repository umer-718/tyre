import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { authorizeWarehouseLocation } from "@/lib/warehouse-location-access";

export async function PATCH(request, { params }) {
  let client;

  try {
    const { id } = await params;

    if (!/^\d+$/.test(String(id))) {
      return NextResponse.json(
        { success: false, message: "Invalid bin ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    client = await pool.connect();
    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT b.*, r.warehouse_id
       FROM warehouse_bins b
       JOIN warehouse_racks r ON r.id = b.rack_id
       WHERE b.id = $1
       FOR UPDATE`,
      [id]
    );

    if (!existingResult.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Bin not found." },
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
      : existing.name || "";

    const isActive = body.is_active !== undefined
      ? body.is_active
      : Boolean(existing.is_active);

    if (
      !/^[A-Z0-9_-]{1,30}$/.test(code) ||
      name.length > 100 ||
      typeof isActive !== "boolean"
    ) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Enter a valid bin code, name and status." },
        { status: 400 }
      );
    }

    await client.query(
      `UPDATE warehouse_bins
       SET code = $1, name = $2, is_active = $3
       WHERE id = $4`,
      [code, name || null, isActive, id]
    );

    const result = await client.query(
      "SELECT * FROM warehouse_bins WHERE id = $1",
      [id]
    );

    const bin = result.rows[0];

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_BIN_UPDATED', 'warehouse_bin', $2, $3)`,
      [
        access.user.id,
        bin.id,
        JSON.stringify({
          warehouse_id: existing.warehouse_id,
          rack_id: existing.rack_id,
          before: {
            code: existing.code,
            name: existing.name,
            is_active: existing.is_active,
          },
          after: bin,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Bin updated successfully.",
      bin,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});

    if (error.pgCode === "23505") {
      return NextResponse.json(
        { success: false, message: "This bin code already exists in the selected rack." },
        { status: 409 }
      );
    }

    console.error("Warehouse bin PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update bin." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
