import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);
    const manufacturerId = searchParams.get("manufacturerId");

    let sql = `
      SELECT m.*, b.name AS manufacturer_name,
        COUNT(DISTINCT v.id) AS variant_count
      FROM vehicle_models m
      JOIN vehicle_manufacturers b ON b.id = m.manufacturer_id
      LEFT JOIN vehicle_variants v ON v.model_id = m.id
    `;
    const params = [];

    if (manufacturerId) {
      sql += " WHERE m.manufacturer_id = ?";
      params.push(manufacturerId);
    }

    sql += " GROUP BY m.id ORDER BY b.name, m.name";

    const result = await pool.query(sql, params);

    return NextResponse.json({
      success: true,
      models: result.rows,
    });
  } catch (error) {
    console.error("Fitment models GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load vehicle models." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("fitment", "create");
    if (access.response) return access.response;

    const body = await request.json();
    const manufacturerId = Number(body.manufacturer_id);
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();

    if (!Number.isSafeInteger(manufacturerId) || manufacturerId <= 0 ||
        !name || name.length > 150 || description.length > 10000) {
      return NextResponse.json(
        { success: false, message: "Invalid vehicle model details." },
        { status: 400 }
      );
    }

    const manufacturer = await pool.query(
      "SELECT id FROM vehicle_manufacturers WHERE id = ? AND is_active = 1",
      [manufacturerId]
    );

    if (!manufacturer.rows.length) {
      return NextResponse.json(
        { success: false, message: "Active manufacturer not found." },
        { status: 404 }
      );
    }

    const result = await pool.query(`
      INSERT INTO vehicle_models (manufacturer_id, name, description)
      VALUES (?, ?, ?)
    `, [manufacturerId, name, description || null]);

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_MODEL_CREATED', 'vehicle_model', ?, ?)
    `, [
      access.user.id,
      result.insertId,
      JSON.stringify({ manufacturerId, name }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle model created successfully.",
      id: result.insertId,
    }, { status: 201 });
  } catch (error) {
    console.error("Fitment models POST error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.code === "ER_DUP_ENTRY"
          ? "This model already exists for the manufacturer."
          : "Unable to create vehicle model.",
      },
      { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
    );
  }
}