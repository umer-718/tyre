import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { authorizeWarehouseLocation } from "@/lib/warehouse-location-access";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const warehouseId = searchParams.get("warehouseId");

    if (!/^\d+$/.test(String(warehouseId || ""))) {
      return NextResponse.json(
        { success: false, message: "Select a valid warehouse." },
        { status: 400 }
      );
    }

    const access = await authorizeWarehouseLocation(warehouseId, "view");
    if (access.response) return access.response;

    const result = await pool.query(
      `SELECT
         r.id,
         r.warehouse_id,
         r.code,
         r.name,
         r.is_active,
         r.created_at,
         b.id AS bin_id,
         b.rack_id AS bin_rack_id,
         b.code AS bin_code,
         b.name AS bin_name,
         b.is_active AS bin_is_active,
         b.created_at AS bin_created_at
       FROM warehouse_racks r
       LEFT JOIN warehouse_bins b ON b.rack_id = r.id
       WHERE r.warehouse_id = $1
       ORDER BY r.code, b.code`,
      [warehouseId]
    );

    const rackMap = new Map();

    for (const row of result.rows) {
      const rackKey = String(row.id);

      if (!rackMap.has(rackKey)) {
        rackMap.set(rackKey, {
          id: row.id,
          warehouse_id: row.warehouse_id,
          code: row.code,
          name: row.name,
          is_active: row.is_active,
          created_at: row.created_at,
          bins: [],
        });
      }

      if (row.bin_id !== null && row.bin_id !== undefined) {
        rackMap.get(rackKey).bins.push({
          id: row.bin_id,
          rack_id: row.bin_rack_id,
          code: row.bin_code,
          name: row.bin_name,
          is_active: row.bin_is_active,
          created_at: row.bin_created_at,
        });
      }
    }

    return NextResponse.json({
      success: true,
      racks: Array.from(rackMap.values()),
    });
  } catch (error) {
    console.error("Warehouse locations GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load warehouse locations." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let client;

  try {
    const body = await request.json();
    const warehouseId = String(body.warehouseId || "");
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();

    if (!/^\d+$/.test(warehouseId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid warehouse." },
        { status: 400 }
      );
    }

    if (!/^[A-Z0-9_-]{1,30}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: "Rack code must contain 1-30 letters, numbers, hyphens or underscores." },
        { status: 400 }
      );
    }

    if (!name || name.length > 100) {
      return NextResponse.json(
        { success: false, message: "Rack name is required and must be at most 100 characters." },
        { status: 400 }
      );
    }

    const access = await authorizeWarehouseLocation(warehouseId, "create");
    if (access.response) return access.response;

    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO warehouse_racks (warehouse_id, code, name)
       VALUES ($1, $2, $3)`,
      [warehouseId, code, name]
    );

    const rackResult = await client.query(
      "SELECT * FROM warehouse_racks WHERE id = $1",
      [result.insertId]
    );

    const rack = rackResult.rows[0];

    if (!rack) {
      throw new Error("Created rack could not be retrieved.");
    }

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_RACK_CREATED', 'warehouse_rack', $2, $3)`,
      [
        access.user.id,
        rack.id,
        JSON.stringify({ warehouse_id: warehouseId, code, name }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      { success: true, message: "Rack created successfully.", rack },
      { status: 201 }
    );
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});

    if (error.pgCode === "23505") {
      return NextResponse.json(
        { success: false, message: "This rack code already exists in the selected warehouse." },
        { status: 409 }
      );
    }

    console.error("Warehouse rack POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create rack." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
