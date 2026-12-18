import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { authorizeWarehouseLocation } from "@/lib/warehouse-location-access";

export async function POST(request) {
  let client;

  try {
    const body = await request.json();
    const rackId = String(body.rackId || "");
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();

    if (!/^\d+$/.test(rackId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid rack." },
        { status: 400 }
      );
    }

    if (!/^[A-Z0-9_-]{1,30}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: "Bin code must contain 1-30 letters, numbers, hyphens or underscores." },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { success: false, message: "Bin name must be at most 100 characters." },
        { status: 400 }
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const rackResult = await client.query(
      `SELECT id, warehouse_id, is_active
       FROM warehouse_racks
       WHERE id = $1
       FOR UPDATE`,
      [rackId]
    );

    if (!rackResult.rowCount || !rackResult.rows[0].is_active) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "The selected rack does not exist or is inactive." },
        { status: 404 }
      );
    }

    const rack = rackResult.rows[0];
    const access = await authorizeWarehouseLocation(rack.warehouse_id, "create");

    if (access.response) {
      await client.query("ROLLBACK");
      return access.response;
    }

    const result = await client.query(
      `INSERT INTO warehouse_bins (rack_id, code, name)
       VALUES ($1, $2, $3)`,
      [rackId, code, name || null]
    );

    const binResult = await client.query(
      "SELECT * FROM warehouse_bins WHERE id = $1",
      [result.insertId]
    );

    const bin = binResult.rows[0];

    if (!bin) {
      throw new Error("Created bin could not be retrieved.");
    }

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_BIN_CREATED', 'warehouse_bin', $2, $3)`,
      [
        access.user.id,
        bin.id,
        JSON.stringify({
          rack_id: rackId,
          warehouse_id: rack.warehouse_id,
          code,
          name: name || null,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      { success: true, message: "Bin created successfully.", bin },
      { status: 201 }
    );
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});

    if (error.pgCode === "23505") {
      return NextResponse.json(
        { success: false, message: "This bin code already exists in the selected rack." },
        { status: 409 }
      );
    }

    console.error("Warehouse bin POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create bin." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
