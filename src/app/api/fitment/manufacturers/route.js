import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

function errorResponse(error, message) {
  console.error("Fitment manufacturers error:", error);
  return NextResponse.json(
    { success: false, message },
    { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
  );
}

export async function GET() {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const result = await pool.query(`
      SELECT
        m.*,
        COUNT(DISTINCT v.id) AS model_count
      FROM vehicle_manufacturers m
      LEFT JOIN vehicle_models v ON v.manufacturer_id = m.id
      GROUP BY m.id
      ORDER BY m.name ASC
    `);

    return NextResponse.json({
      success: true,
      manufacturers: result.rows,
    });
  } catch (error) {
    return errorResponse(error, "Unable to load manufacturers.");
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("fitment", "create");
    if (access.response) return access.response;

    const body = await request.json();
    const name = String(body.name || "").trim();
    const country = String(body.country || "").trim();
    const description = String(body.description || "").trim();

    if (!name || name.length > 150) {
      return NextResponse.json(
        { success: false, message: "Manufacturer name is required (maximum 150 characters)." },
        { status: 400 }
      );
    }

    if (country.length > 100 || description.length > 10000) {
      return NextResponse.json(
        { success: false, message: "Country or description is too long." },
        { status: 400 }
      );
    }

    const result = await pool.query(`
      INSERT INTO vehicle_manufacturers
        (name, country, description)
      VALUES (?, ?, ?)
    `, [name, country || null, description || null]);

    const manufacturer = await pool.query(
      "SELECT * FROM vehicle_manufacturers WHERE id = ?",
      [result.insertId]
    );

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_MANUFACTURER_CREATED',
        'vehicle_manufacturer', ?, ?)
    `, [
      access.user.id,
      result.insertId,
      JSON.stringify({ name, country }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Manufacturer created successfully.",
      manufacturer: manufacturer.rows[0],
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Unable to create manufacturer.");
  }
}